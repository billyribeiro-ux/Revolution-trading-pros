<!--
	/admin/crm/lists - Contact List Management
	Apple Principal Engineer ICT 7 Grade - January 2026
	
	Features:
	- Contact list CRUD with public/private toggle
	- Contact count per list
	- Search filtering
	- Full Svelte 5 $state/$derived reactivity
-->

<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import {
		IconList,
		IconPlus,
		IconSearch,
		IconEdit,
		IconTrash,
		IconRefresh,
		IconUsers,
		IconWorld,
		IconLock
	} from '#lib/icons/index.js';
	import { crmAPI } from '#lib/api/crm.js';
	import { apiErrorMessage } from '#lib/utils/api-error-message.js';
	import type { ContactList } from '#lib/crm/types.js';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';

	let lists = $state<ContactList[]>([]);
	let currentPage = $state(1);
	let totalPages = $state(1);
	let generation = 0;
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let isLoading = $state(true);
	let error = $state('');
	let searchQuery = $state('');
	let filterPublic = $state<boolean | 'all'>('all');

	// Delete confirmation modal state
	let showDeleteModal = $state(false);
	let pendingDeleteId = $state<string | null>(null);

	let stats = $state({
		total: 0,
		public: 0,
		private: 0,
		totalContacts: 0
	});

	async function loadLists(nextSearchQuery = searchQuery, nextFilterPublic = filterPublic) {
		const requestGeneration = ++generation;
		isLoading = true;
		error = '';

		try {
			const response = await crmAPI.getContactLists({
				page: currentPage,
				search: nextSearchQuery || undefined,
				is_public: nextFilterPublic !== 'all' ? nextFilterPublic : undefined
			});
			if (requestGeneration !== generation) return;
			lists = response.data;
			totalPages = response.meta.total_pages ?? 1;

			stats = {
				total: lists.length,
				public: lists.filter((l) => l.is_public).length,
				private: lists.filter((l) => !l.is_public).length,
				totalContacts: lists.reduce((sum, l) => sum + l.contacts_count, 0)
			};
		} catch (err) {
			if (requestGeneration === generation) error = apiErrorMessage(err, 'Failed to load lists');
		} finally {
			if (requestGeneration === generation) isLoading = false;
		}
	}

	function handleSearchInput(event: Event) {
		const nextSearchQuery = (event.currentTarget as HTMLInputElement).value;
		searchQuery = nextSearchQuery;
		currentPage = 1;
		if (searchTimer) clearTimeout(searchTimer);
		searchTimer = setTimeout(() => void loadLists(searchQuery, filterPublic), 250);
	}

	function handlePublicFilterChange(event: Event) {
		const value = (event.currentTarget as HTMLSelectElement).value;
		filterPublic = value === 'true' ? true : value === 'false' ? false : 'all';
		currentPage = 1;
		if (searchTimer) clearTimeout(searchTimer);
		void loadLists(searchQuery, filterPublic);
	}

	function deleteList(id: string) {
		pendingDeleteId = id;
		showDeleteModal = true;
	}

	async function confirmDeleteList() {
		if (!pendingDeleteId) return;
		showDeleteModal = false;
		const id = pendingDeleteId;
		pendingDeleteId = null;

		try {
			await crmAPI.deleteContactList(id);
			await loadLists();
		} catch (err) {
			error = apiErrorMessage(err, 'Failed to delete list');
		}
	}

	function formatNumber(num: number): string {
		return num.toLocaleString();
	}

	function formatDate(dateString: string): string {
		return new Date(dateString).toLocaleDateString();
	}

	let filteredLists = $derived(
		lists.filter((list) => {
			const matchesSearch =
				!searchQuery || list.title.toLowerCase().includes(searchQuery.toLowerCase());
			const matchesPublic = filterPublic === 'all' || list.is_public === filterPublic;
			return matchesSearch && matchesPublic;
		})
	);

	onMount(() => {
		void loadLists();
	});
	onDestroy(() => {
		if (searchTimer) clearTimeout(searchTimer);
		generation++;
	});
</script>

<div class="lists-page">
	<!-- Header -->
	<div class="page-header">
		<div>
			<h1>Contact Lists</h1>
			<p class="page-description">Organize contacts into lists for targeted campaigns</p>
		</div>
		<div class="header-actions">
			<button class="btn-refresh" onclick={() => loadLists()} disabled={isLoading}>
				<IconRefresh size={18} class={isLoading ? 'spinning' : ''} />
			</button>
			<a href="/admin/crm/lists/new" class="btn-primary">
				<IconPlus size={18} />
				New List
			</a>
		</div>
	</div>

	<p class="subtitle">List metrics summarize the current page.</p>
	<!-- Stats Cards -->
	<div class="stats-grid">
		<div class="stat-card">
			<div class="stat-icon blue">
				<IconList size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.total)}</span>
				<span class="stat-label">Total Lists</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon green">
				<IconWorld size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.public)}</span>
				<span class="stat-label">Public Lists</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon purple">
				<IconLock size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.private)}</span>
				<span class="stat-label">Private Lists</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon amber">
				<IconUsers size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.totalContacts)}</span>
				<span class="stat-label">Total Contacts</span>
			</div>
		</div>
	</div>

	<!-- Search & Filters -->
	<div class="filters-bar">
		<div class="search-box">
			<IconSearch size={18} />
			<input
				autocomplete="off"
				type="text"
				id="search-lists"
				name="search"
				placeholder="Search lists..."
				value={searchQuery}
				oninput={handleSearchInput}
			/>
		</div>
		<select
			id="lists-string-filterpublic"
			name="lists_string_filterpublic"
			class="filter-select"
			value={String(filterPublic)}
			onchange={handlePublicFilterChange}
		>
			<option value="all">All Lists</option>
			<option value="true">Public</option>
			<option value="false">Private</option>
		</select>
	</div>

	<!-- Lists Table -->
	{#if isLoading}
		<div class="loading-state">
			<div class="spinner"></div>
			<p>Loading lists...</p>
		</div>
	{:else if error}
		<div class="error-state">
			<p>{error}</p>
			<button onclick={() => loadLists()}>Try Again</button>
		</div>
	{:else if filteredLists.length === 0}
		<div class="empty-state">
			<IconList size={48} />
			<h3>No lists found</h3>
			<p>Create your first list to organize your contacts</p>
			<a href="/admin/crm/lists/new" class="btn-primary">
				<IconPlus size={18} />
				Create List
			</a>
		</div>
	{:else}
		<div class="table-container">
			<table class="data-table">
				<thead>
					<tr>
						<th>List</th>
						<th>Visibility</th>
						<th>Contacts</th>
						<th>Created</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredLists as list (list.id)}
						<tr>
							<td>
								<div class="list-cell">
									<div class="list-icon">
										<IconList size={20} />
									</div>
									<div class="list-info">
										<span class="list-title">{list.title}</span>
										{#if list.description}
											<span class="list-meta">{list.description}</span>
										{/if}
									</div>
								</div>
							</td>
							<td>
								<span class={['visibility-badge', list.is_public ? 'public' : 'private']}>
									{#if list.is_public}
										<IconWorld size={14} />
										Public
									{:else}
										<IconLock size={14} />
										Private
									{/if}
								</span>
							</td>
							<td>{formatNumber(list.contacts_count)}</td>
							<td>{formatDate(list.created_at)}</td>
							<td>
								<div class="action-buttons">
									<a href="/admin/crm/lists/{list.id}" class="btn-icon" title="View Contacts">
										<IconUsers size={16} />
									</a>
									<a href="/admin/crm/lists/{list.id}/edit" class="btn-icon" title="Edit">
										<IconEdit size={16} />
									</a>
									<button
										class="btn-icon danger"
										title="Delete"
										onclick={() => deleteList(list.id)}
									>
										<IconTrash size={16} />
									</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	<nav aria-label="Contact list pagination">
		<button
			class="btn-secondary"
			disabled={isLoading || currentPage <= 1}
			onclick={() => {
				currentPage--;
				void loadLists();
			}}
		>
			Previous
		</button>
		<span>Page {currentPage} of {totalPages}</span>
		<button
			class="btn-secondary"
			disabled={isLoading || currentPage >= totalPages}
			onclick={() => {
				currentPage++;
				void loadLists();
			}}
		>
			Next
		</button>
	</nav>
</div>

<ConfirmationModal
	isOpen={showDeleteModal}
	title="Delete List"
	message="Are you sure you want to delete this list? Contacts will NOT be deleted."
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteList}
	onCancel={() => {
		showDeleteModal = false;
		pendingDeleteId = null;
	}}
/>

<style>
	.lists-page {
		max-width: 1600px;
	}

	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 2rem;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.page-header h1 {
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.25rem 0;
	}

	.page-description {
		color: var(--text-tertiary, #6e7681);
		margin: 0;
	}

	.header-actions {
		display: flex;
		gap: 0.75rem;
	}

	.btn-refresh {
		width: 42px;
		height: 42px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 10px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-refresh:hover {
		background: rgba(230, 184, 0, 0.2);
		color: var(--primary-400);
	}

	.btn-refresh :global(.spinning) {
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	.btn-primary {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1.25rem;
		background: var(--primary-500);
		color: var(--bg-base);
		border: none;
		border-radius: 10px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1rem;
		margin-bottom: 2rem;
	}

	@media (max-width: 1199.98px) {
		.stats-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 639.98px) {
		.stats-grid {
			grid-template-columns: 1fr;
		}
	}

	.stat-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 14px;
	}

	.stat-icon {
		width: 52px;
		height: 52px;
		border-radius: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.stat-icon.blue {
		background: rgba(88, 166, 255, 0.15);
		color: var(--info-emphasis, #58a6ff);
	}
	.stat-icon.green {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}
	.stat-icon.purple {
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-400);
	}
	.stat-icon.amber {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}

	.stat-content {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.stat-value {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
	}

	.stat-label {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
	}

	.filters-bar {
		display: flex;
		gap: 1rem;
		margin-bottom: 1.5rem;
		flex-wrap: wrap;
	}

	.search-box {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0 1rem;
		background: var(--bg-base, #0d1117);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 10px;
		flex: 1;
		max-width: 400px;
	}

	.search-box :global(svg) {
		color: var(--text-tertiary, #6e7681);
	}

	.search-box input {
		flex: 1;
		padding: 0.75rem 0;
		background: transparent;
		border: none;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		outline: none;
	}

	.search-box input::placeholder {
		color: var(--text-tertiary, #6e7681);
	}

	.filter-select {
		padding: 0.75rem 1rem;
		background: var(--bg-base, #0d1117);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		cursor: pointer;
	}

	.table-container {
		background: var(--bg-base, #0d1117);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 14px;
		overflow: hidden;
	}

	.data-table {
		width: 100%;
		border-collapse: collapse;
	}

	.data-table th {
		padding: 1rem;
		text-align: left;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		background: rgba(230, 184, 0, 0.05);
		border-bottom: 1px solid rgba(230, 184, 0, 0.1);
	}

	.data-table td {
		padding: 1rem;
		font-size: 0.9rem;
		color: var(--text-primary, #f0f6fc);
		border-bottom: 1px solid rgba(230, 184, 0, 0.05);
	}

	.data-table tbody tr:hover {
		background: rgba(230, 184, 0, 0.05);
	}

	.list-cell {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.list-icon {
		width: 40px;
		height: 40px;
		border-radius: 10px;
		background: var(--primary-500, #e6b800);
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--bg-base, #0d1117);
	}

	.list-info {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
	}

	.list-title {
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.list-meta {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
	}

	.visibility-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem 0.75rem;
		border-radius: 20px;
		font-size: 0.75rem;
		font-weight: 500;
	}

	.visibility-badge.public {
		background: rgba(63, 185, 80, 0.2);
		color: var(--success-emphasis, #3fb950);
	}

	.visibility-badge.private {
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
	}

	.action-buttons {
		display: flex;
		gap: 0.5rem;
	}

	.btn-icon {
		width: 32px;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	.btn-icon:hover {
		background: rgba(230, 184, 0, 0.1);
		color: var(--primary-400);
	}

	.btn-icon.danger:hover {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		border-color: rgba(248, 81, 73, 0.3);
	}

	.loading-state,
	.error-state,
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		text-align: center;
		color: var(--text-tertiary, #6e7681);
	}

	.empty-state :global(svg) {
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 1rem;
	}

	.empty-state h3 {
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.5rem 0;
	}

	.empty-state p {
		margin: 0 0 1.5rem 0;
	}

	.spinner {
		width: 40px;
		height: 40px;
		border: 3px solid rgba(230, 184, 0, 0.2);
		border-top-color: var(--primary-500);
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 1rem;
	}
</style>
