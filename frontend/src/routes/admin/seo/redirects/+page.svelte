<script lang="ts">
	import {
		IconPlus,
		IconSearch,
		IconTrash,
		IconEdit,
		IconToggleLeft,
		IconToggleRight
	} from '#lib/icons/index.js';
	import RedirectEditor from '#lib/components/seo/RedirectEditor.svelte';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';
	import { logger } from '#lib/utils/logger.js';
	import {
		getRedirects,
		getRedirectStats,
		removeRedirect,
		toggleRedirectActive,
		bulkRemoveRedirects
	} from './redirects.remote';
	import type { Redirect } from './redirects.types';

	let searchQuery = $state('');
	let showEditor = $state(false);
	let editingRedirect: Redirect | null = $state(null);
	let selectedIds: number[] = $state([]);

	const filterTypes = ['all', '301', '302', '307', '308', '410'];
	let activeFilter = $state('all');

	// Confirmation modal state (replaces native confirm())
	let showDeleteRedirectModal = $state(false);
	let pendingDeleteRedirectId = $state<number | null>(null);
	let showBulkDeleteRedirectsModal = $state(false);

	// Reactive no-arg queries; the commands below single-flight-refresh both.
	const redirectsQuery = getRedirects();
	const statsQuery = getRedirectStats();
	const redirects = $derived(redirectsQuery.current ?? []);
	const stats = $derived(statsQuery.current ?? null);
	const loading = $derived(redirectsQuery.loading);

	function createRedirect() {
		editingRedirect = null;
		showEditor = true;
	}

	function editRedirect(redirect: Redirect) {
		editingRedirect = redirect;
		showEditor = true;
	}

	function deleteRedirect(id: number) {
		pendingDeleteRedirectId = id;
		showDeleteRedirectModal = true;
	}

	async function confirmDeleteRedirect() {
		const id = pendingDeleteRedirectId;
		if (id == null) return;
		showDeleteRedirectModal = false;
		pendingDeleteRedirectId = null;
		try {
			await removeRedirect(id); // single-flight refreshes list + stats
		} catch (error) {
			logger.error('Failed to delete redirect:', error);
		}
	}

	function cancelDeleteRedirect() {
		showDeleteRedirectModal = false;
		pendingDeleteRedirectId = null;
	}

	async function toggleRedirect(redirect: Redirect) {
		try {
			await toggleRedirectActive(redirect.id); // single-flight refreshes list + stats
		} catch (error) {
			logger.error('Failed to toggle redirect:', error);
		}
	}

	function toggleSelection(id: number) {
		if (selectedIds.includes(id)) {
			selectedIds = selectedIds.filter((i) => i !== id);
		} else {
			selectedIds = [...selectedIds, id];
		}
	}

	function bulkDelete() {
		if (selectedIds.length === 0) return;
		showBulkDeleteRedirectsModal = true;
	}

	async function confirmBulkDeleteRedirects() {
		showBulkDeleteRedirectsModal = false;
		try {
			await bulkRemoveRedirects(selectedIds);
			selectedIds = [];
		} catch (error) {
			logger.error('Failed to delete redirects:', error);
		}
	}

	function cancelBulkDeleteRedirects() {
		showBulkDeleteRedirectsModal = false;
	}

	function handleSaved() {
		showEditor = false;
		// Editor is a child modal (not one of our commands) — refresh imperatively.
		redirectsQuery.refresh();
		statsQuery.refresh();
	}

	let filteredRedirects = $derived(
		redirects.filter((redirect) => {
			const matchesSearch =
				redirect.source_url.toLowerCase().includes(searchQuery.toLowerCase()) ||
				redirect.destination_url.toLowerCase().includes(searchQuery.toLowerCase());

			const matchesFilter = activeFilter === 'all' || redirect.redirect_type === activeFilter;

			return matchesSearch && matchesFilter;
		})
	);

	function getFilterTabClass(type: string) {
		return ['filter-tab', activeFilter === type && 'active'];
	}

	function getRedirectTypeBadgeClass(type: Redirect['redirect_type']) {
		return ['type-badge', `type-${type}`];
	}

	function getStatusToggleClass(isActive: boolean | undefined) {
		return ['status-toggle', Boolean(isActive) && 'active'];
	}
</script>

<svelte:head>
	<title>Redirect Manager | SEO</title>
</svelte:head>

<div class="redirects-page">
	<header class="page-header">
		<div>
			<h1>Redirect Manager</h1>
			<p>Manage 301/302 redirects with regex support</p>
		</div>
		<button class="btn-primary" onclick={createRedirect}>
			<IconPlus size={18} />
			Add Redirect
		</button>
	</header>

	{#if stats}
		<div class="stats-grid">
			<div class="stat-card">
				<div class="stat-value">{stats.total}</div>
				<div class="stat-label">Total Redirects</div>
			</div>
			<div class="stat-card">
				<div class="stat-value">{stats.active}</div>
				<div class="stat-label">Active</div>
			</div>
			<div class="stat-card">
				<div class="stat-value">{stats.inactive}</div>
				<div class="stat-label">Inactive</div>
			</div>
			<div class="stat-card">
				<div class="stat-value">{stats.total_hits?.toLocaleString() || 0}</div>
				<div class="stat-label">Total Hits</div>
			</div>
		</div>
	{/if}

	<div class="controls-bar">
		<div class="search-box">
			<IconSearch size={20} />
			<label for="search-redirects" class="sr-only">Search redirects</label>
			<input
				autocomplete="off"
				type="text"
				id="search-redirects"
				name="search"
				bind:value={searchQuery}
				placeholder="Search redirects..."
			/>
		</div>

		<div class="filter-tabs">
			{#each filterTypes as type (type)}
				{const label = $derived(type === 'all' ? 'All' : type)}
				<button type="button" class={getFilterTabClass(type)} onclick={() => (activeFilter = type)}>
					{label}
				</button>
			{/each}
		</div>

		{#if selectedIds.length > 0}
			<button class="btn-danger" onclick={bulkDelete}>
				<IconTrash size={18} />
				Delete ({selectedIds.length})
			</button>
		{/if}
	</div>

	<div class="redirects-table">
		{#if loading}
			<div class="loading">Loading redirects...</div>
		{:else if filteredRedirects.length === 0}
			<div class="empty-state">
				<h3>No redirects found</h3>
				<p>Create your first redirect to get started</p>
				<button class="btn-primary" onclick={createRedirect}>
					<IconPlus size={18} />
					Add Redirect
				</button>
			</div>
		{:else}
			<table>
				<thead>
					<tr>
						<th class="select-column">
							<input id="select-all-redirects" name="select-all" type="checkbox" />
						</th>
						<th>Source URL</th>
						<th>Destination URL</th>
						<th>Type</th>
						<th>Hits</th>
						<th>Status</th>
						<th class="actions-column">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredRedirects as redirect (redirect.id)}
						<tr>
							<td>
								<input
									id="page-checkbox"
									name="page-checkbox"
									type="checkbox"
									checked={selectedIds.includes(redirect.id)}
									onchange={() => toggleSelection(redirect.id)}
								/>
							</td>
							<td>
								<div class="url-cell">
									{redirect.source_url}
									{#if redirect.is_regex}
										<span class="regex-badge">REGEX</span>
									{/if}
								</div>
							</td>
							<td class="destination-url">{redirect.destination_url}</td>
							<td>
								<span class={getRedirectTypeBadgeClass(redirect.redirect_type)}>
									{redirect.redirect_type}
								</span>
							</td>
							<td>{redirect.hits?.toLocaleString() || 0}</td>
							<td>
								<button
									type="button"
									class={getStatusToggleClass(redirect.is_active)}
									onclick={() => toggleRedirect(redirect)}
								>
									{#if redirect.is_active}
										<IconToggleRight size={24} />
										Active
									{:else}
										<IconToggleLeft size={24} />
										Inactive
									{/if}
								</button>
							</td>
							<td>
								<div class="actions">
									<button class="action-btn" onclick={() => editRedirect(redirect)} title="Edit">
										<IconEdit size={18} />
									</button>
									<button
										class="action-btn danger"
										onclick={() => deleteRedirect(redirect.id)}
										title="Delete"
									>
										<IconTrash size={18} />
									</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</div>

{#if showEditor}
	<RedirectEditor
		redirect={editingRedirect}
		onsaved={handleSaved}
		oncancel={() => (showEditor = false)}
	/>
{/if}

<ConfirmationModal
	isOpen={showDeleteRedirectModal}
	title="Delete redirect?"
	message="Are you sure you want to delete this redirect?"
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteRedirect}
	onCancel={cancelDeleteRedirect}
/>

<ConfirmationModal
	isOpen={showBulkDeleteRedirectsModal}
	title="Delete redirects?"
	message={`Delete ${selectedIds.length} redirects?`}
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmBulkDeleteRedirects}
	onCancel={cancelBulkDeleteRedirects}
/>

<style>
	.redirects-page {
		padding: 2rem;
		max-width: 1400px;
		margin: 0 auto;
	}

	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 2rem;
	}

	.page-header h1 {
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.5rem;
	}

	.page-header p {
		color: var(--text-secondary, #8b949e);
		font-size: 0.95rem;
	}

	.btn-primary,
	.btn-danger {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1.5rem;
		border-radius: 6px;
		font-weight: 500;
		border: none;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-primary {
		background: var(--primary-500);
		color: var(--bg-base);
	}

	.btn-primary:hover {
		background: var(--primary-400);
	}

	.btn-danger {
		background: var(--error-base, #da3633);
		color: #ffffff;
	}

	.btn-danger:hover {
		background: var(--error-base, #da3633);
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.stat-card {
		background: var(--bg-elevated, #161b22);
		padding: 1.5rem;
		border-radius: 8px;
		border: 1px solid var(--border-default, #30363d);
	}

	.stat-value {
		font-size: 2rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.5rem;
	}

	.stat-label {
		color: var(--text-secondary, #8b949e);
		font-size: 0.9rem;
	}

	.controls-bar {
		display: flex;
		gap: 1rem;
		margin-bottom: 1.5rem;
		align-items: center;
	}

	.search-box {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
	}

	.search-box input {
		flex: 1;
		border: none;
		outline: none;
		font-size: 0.95rem;
	}

	.filter-tabs {
		display: flex;
		gap: 0.5rem;
	}

	.filter-tab {
		padding: 0.625rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		color: var(--text-secondary, #8b949e);
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.filter-tab:hover {
		background: var(--bg-elevated, #161b22);
	}

	.filter-tab.active {
		background: var(--primary-500);
		color: var(--bg-base);
		border-color: var(--primary-500);
	}

	.redirects-table {
		background: var(--bg-elevated, #161b22);
		border-radius: 8px;
		border: 1px solid var(--border-default, #30363d);
		overflow: hidden;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th {
		text-align: left;
		padding: 1rem;
		background: var(--bg-elevated, #161b22);
		border-bottom: 1px solid var(--border-default, #30363d);
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
	}

	.select-column {
		width: 40px;
	}

	.actions-column {
		width: 120px;
	}

	td {
		padding: 1rem;
		border-bottom: 1px solid var(--border-default, #30363d);
		font-size: 0.95rem;
	}

	tbody tr:hover {
		background: var(--bg-elevated, #161b22);
	}

	.url-cell {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.regex-badge {
		display: inline-block;
		padding: 0.125rem 0.5rem;
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-500);
		border-radius: 4px;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.destination-url {
		color: var(--text-secondary, #8b949e);
		max-width: 300px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.type-badge {
		display: inline-block;
		padding: 0.375rem 0.75rem;
		border-radius: 4px;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.type-badge.type-301 {
		background: var(--success-soft, rgba(46, 160, 67, 0.15));
		color: var(--success-emphasis, #3fb950);
	}

	.type-badge.type-302 {
		background: var(--warning-soft, rgba(187, 128, 9, 0.15));
		color: var(--warning-emphasis, #d29922);
	}

	.type-badge.type-307 {
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
		color: var(--info-emphasis, #58a6ff);
	}

	.type-badge.type-308 {
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-500);
	}

	.type-badge.type-410 {
		background: var(--error-soft, rgba(218, 54, 51, 0.15));
		color: var(--error-emphasis, #f85149);
	}

	.status-toggle {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: none;
		border: none;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
		font-size: 0.9rem;
	}

	.status-toggle.active {
		color: var(--success-emphasis, #3fb950);
	}

	.actions {
		display: flex;
		gap: 0.5rem;
	}

	.action-btn {
		padding: 0.5rem;
		background: none;
		border: 1px solid var(--border-default, #30363d);
		border-radius: 4px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
	}

	.action-btn:hover {
		background: var(--bg-elevated, #161b22);
	}

	.action-btn.danger {
		color: var(--error-emphasis, #f85149);
		border-color: var(--border-default, #30363d);
	}

	.action-btn.danger:hover {
		background: var(--error-soft, rgba(218, 54, 51, 0.15));
	}

	.empty-state {
		text-align: center;
		padding: 4rem 2rem;
	}

	.empty-state h3 {
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.5rem;
	}

	.empty-state p {
		color: var(--text-secondary, #8b949e);
		margin-bottom: 1.5rem;
	}

	.loading {
		text-align: center;
		padding: 3rem;
		color: var(--text-tertiary, #6e7681);
	}
</style>
