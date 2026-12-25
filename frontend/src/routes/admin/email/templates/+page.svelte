<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	/**
	 * Email Templates - Apple ICT7 Principal Engineer Grade
	 *
	 * Svelte 5 runes implementation with:
	 * - $state for reactive state management
	 * - $effect for lifecycle and data loading
	 * - Proper TypeScript types
	 * - Enhanced error handling
	 *
	 */

	import { emailTemplatesApi, isEmailTemplate, type EmailTemplate } from '#lib/api/admin.js';
	import { goto } from '$app/navigation';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import { IconEdit, IconTrash, IconEye, IconPlus, IconRefresh } from '#lib/icons/index.js';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';

	// State - Svelte 5 Runes

	let templates = $state<EmailTemplate[]>([]);
	let loading = $state(true);
	let error = $state('');
	let searchQuery = $state('');
	let pageNumber = $state(1),
		total = $state(0);
	const perPage = 20;
	const pageCount = $derived(Math.max(1, Math.ceil(total / perPage)));
	let generation = 0;

	// Confirmation modal state (replaces native confirm())
	let showDeleteTemplateModal = $state(false);
	let pendingDeleteTemplateId = $state<number | null>(null);

	// Derived State

	let filteredTemplates = $derived(
		templates.filter((tmpl) => {
			if (!searchQuery) return true;
			const query = searchQuery.toLowerCase();
			return (
				tmpl.name?.toLowerCase().includes(query) ||
				tmpl.subject?.toLowerCase().includes(query) ||
				tmpl.slug?.toLowerCase().includes(query)
			);
		})
	);

	// Lifecycle - Svelte 5 $effect

	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	onMount(() => {
		void loadTemplates();
	});
	function search(value: string) {
		searchQuery = value;
		pageNumber = 1;
		generation++;
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => void loadTemplates(), 250);
	}
	async function changePage(next: number) {
		pageNumber = Math.max(1, Math.min(pageCount, next));
		await loadTemplates();
	}
	onDestroy(() => {
		clearTimeout(searchTimer);
		generation++;
	});

	// Data Loading

	async function loadTemplates(requestedPage = pageNumber, query = searchQuery) {
		const current = ++generation;
		loading = true;
		error = '';
		try {
			const response = await emailTemplatesApi.list({
				page: requestedPage,
				per_page: perPage,
				search: query
			});
			if (
				!Array.isArray(response.data) ||
				!response.data.every(isEmailTemplate) ||
				typeof response.meta?.total !== 'number' ||
				!Number.isSafeInteger(response.meta.total) ||
				response.meta.total < 0
			)
				throw new Error('Invalid email template list response');
			if (current !== generation) return;
			templates = response.data;
			total = response.meta.total;
			if (pageNumber > pageCount) {
				pageNumber = pageCount;
				await loadTemplates();
			}
		} catch (cause) {
			if (current === generation)
				error = cause instanceof Error ? cause.message : 'Unable to load templates';
		} finally {
			if (current === generation) loading = false;
		}
	}

	// Actions

	function deleteTemplate(id: number) {
		pendingDeleteTemplateId = id;
		showDeleteTemplateModal = true;
	}

	async function confirmDeleteTemplate() {
		const id = pendingDeleteTemplateId;
		if (id == null) return;
		showDeleteTemplateModal = false;
		pendingDeleteTemplateId = null;
		try {
			await emailTemplatesApi.delete(id);
			await loadTemplates();
			toastStore.success('Template deleted successfully');
		} catch (e) {
			toastStore.error('Failed to delete template');
			console.error(e);
		}
	}

	function cancelDeleteTemplate() {
		showDeleteTemplateModal = false;
		pendingDeleteTemplateId = null;
	}
</script>

<div class="templates-page">
	<div class="page-header">
		<div class="header-left">
			<h1>Email Templates</h1>
			<p class="subtitle">Manage your email templates for campaigns and automations</p>
		</div>
		<div class="header-actions">
			<div class="search-box">
				<input
					autocomplete="off"
					id="page-searchquery"
					name="page-searchquery"
					type="text"
					placeholder="Search templates..."
					value={searchQuery}
					oninput={(event) => search(event.currentTarget.value)}
					class="search-input"
				/>
			</div>
			<button class="btn-secondary" onclick={() => void loadTemplates()} disabled={loading}>
				<IconRefresh size={18} />
				Refresh
			</button>
			<button class="btn-primary" onclick={() => goto('/admin/email/templates/new')}>
				<IconPlus size={18} />
				New Template
			</button>
		</div>
	</div>

	{#if loading}
		<div class="loading-state">
			<div class="loader"></div>
			<p>Loading templates...</p>
		</div>
	{:else if error}
		<div class="alert alert-error" role="alert">
			<div class="error-content">
				<span>{error}</span>
				<button class="btn-retry" onclick={() => void loadTemplates()}>Retry</button>
			</div>
		</div>
	{:else if filteredTemplates.length === 0}
		<div class="empty-state">
			{#if searchQuery}
				<p>No templates match "{searchQuery}"</p>
				<button class="btn-secondary" onclick={() => (searchQuery = '')}>Clear Search</button>
			{:else}
				<p>No templates found. Create one to get started.</p>
				<button class="btn-primary" onclick={() => goto('/admin/email/templates/new')}>
					Create Template
				</button>
			{/if}
		</div>
	{:else}
		<div class="templates-count">
			Showing {filteredTemplates.length} of {total} templates · Page {pageNumber} of {pageCount}
		</div>
		<table class="templates-table">
			<thead>
				<tr>
					<th>Name</th>
					<th>Slug</th>
					<th>Subject</th>
					<th>Type</th>
					<th>Status</th>
					<th>Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each filteredTemplates as tmpl (tmpl.id)}
					<tr>
						<td class="name-cell">{tmpl.name}</td>
						<td class="slug-cell"><code>{tmpl.slug}</code></td>
						<td class="subject-cell">{tmpl.subject}</td>
						<td><span class="type-badge">{tmpl.email_type}</span></td>
						<td>
							<span class={['status-badge', { active: tmpl.is_active }]}>
								{tmpl.is_active ? 'Active' : 'Inactive'}
							</span>
						</td>
						<td class="actions">
							<button
								class="btn-icon"
								onclick={() => goto(`/admin/email/templates/preview/${tmpl.id}`)}
								title="Preview"
							>
								<IconEye size={18} />
							</button>
							<button
								class="btn-icon"
								onclick={() => goto(`/admin/email/templates/edit/${tmpl.id}`)}
								title="Edit"
							>
								<IconEdit size={18} />
							</button>
							<button
								class="btn-icon danger"
								onclick={() => deleteTemplate(tmpl.id)}
								title="Delete"
							>
								<IconTrash size={18} />
							</button>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
	{#if !error && total > 0}
		<nav aria-label="Email template pages">
			<button disabled={loading || pageNumber <= 1} onclick={() => void changePage(pageNumber - 1)}>
				Previous templates
			</button>
			<span>Page {pageNumber} of {pageCount}</span>
			<button
				disabled={loading || pageNumber >= pageCount}
				onclick={() => void changePage(pageNumber + 1)}
			>
				Next templates
			</button>
		</nav>
	{/if}
</div>

<ConfirmationModal
	isOpen={showDeleteTemplateModal}
	title="Delete template?"
	message="Are you sure you want to delete this template?"
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteTemplate}
	onCancel={cancelDeleteTemplate}
/>

<style>
	.templates-page {
		max-width: 1400px;
		margin: 0 auto;
		padding: 2rem;
	}
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 1.5rem;
		gap: 1rem;
	}
	.header-left h1 {
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}
	.subtitle {
		color: var(--text-tertiary, #6e7681);
		font-size: 0.875rem;
		margin: 0.25rem 0 0;
	}
	.header-actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.search-box {
		position: relative;
	}
	.search-input {
		width: 240px;
		padding: 0.625rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.875rem;
	}
	.search-input:focus {
		outline: none;
		border-color: rgba(230, 184, 0, 0.5);
	}
	.templates-count {
		font-size: 0.8125rem;
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 1rem;
	}
	.name-cell {
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}
	.slug-cell code {
		padding: 0.25rem 0.5rem;
		background: var(--bg-base, #0d1117);
		border-radius: 4px;
		font-size: 0.75rem;
		color: var(--primary-400, #ffd11a);
	}
	.type-badge {
		padding: 0.25rem 0.5rem;
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-400, #ffd11a);
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 500;
		text-transform: capitalize;
	}
	.status-badge {
		padding: 0.25rem 0.5rem;
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 500;
	}
	.status-badge.active {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}
	.btn-icon {
		width: 32px;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-surface, #1c2128);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
	}
	.btn-icon:hover {
		background: rgba(230, 184, 0, 0.15);
		border-color: rgba(230, 184, 0, 0.3);
		color: var(--primary-400, #ffd11a);
	}
	.btn-icon.danger:hover {
		background: rgba(248, 81, 73, 0.15);
		border-color: rgba(248, 81, 73, 0.3);
		color: var(--error-emphasis, #f85149);
	}
	.templates-table {
		width: 100%;
		border-collapse: collapse;
		background: var(--bg-elevated, #161b22);
		border-radius: 8px;
		overflow: hidden;
	}
	.templates-table th,
	.templates-table td {
		padding: 0.75rem 1rem;
		text-align: left;
		color: var(--text-primary, #f0f6fc);
	}
	.templates-table th {
		background: var(--bg-base, #0d1117);
		font-weight: 600;
	}
	.templates-table tr:nth-child(even) {
		background: rgba(15, 23, 42, 0.3);
	}
	.actions button {
		margin-right: 0.5rem;
	}
	.btn-primary {
		background: var(--primary-500);
		color: var(--bg-base);
		border: none;
		padding: 0.5rem 1rem;
		border-radius: 6px;
		cursor: pointer;
	}
	.btn-secondary {
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
		border: 1px solid var(--border-default, #30363d);
		padding: 0.4rem 0.6rem;
		border-radius: 4px;
		cursor: pointer;
	}
	.btn-primary:hover,
	.btn-secondary:hover {
		opacity: 0.9;
	}
	.alert-error {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		padding: 0.75rem 1rem;
		border-radius: 6px;
		margin-bottom: 1rem;
		border: 1px solid rgba(248, 81, 73, 0.3);
	}
	.error-content {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.btn-retry {
		background: rgba(248, 81, 73, 0.2);
		color: var(--error-emphasis, #f85149);
		border: 1px solid rgba(248, 81, 73, 0.3);
		padding: 0.4rem 1rem;
		border-radius: 6px;
		cursor: pointer;
		font-weight: 600;
		white-space: nowrap;
	}
	.btn-retry:hover {
		background: rgba(248, 81, 73, 0.3);
	}
	.loading-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		color: var(--text-secondary, #8b949e);
	}
	.loader {
		width: 40px;
		height: 40px;
		border: 3px solid rgba(230, 184, 0, 0.2);
		border-top-color: var(--primary-500);
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 1rem;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	.empty-state {
		text-align: center;
		padding: 4rem 2rem;
		background: var(--bg-elevated, #161b22);
		border-radius: 12px;
		border: 1px solid var(--border-muted, #21262d);
	}
	.empty-state p {
		color: var(--text-secondary, #8b949e);
		margin-bottom: 1.5rem;
	}
</style>
