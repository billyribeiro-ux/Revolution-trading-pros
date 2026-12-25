<script lang="ts">
	import {
		IconSearch,
		IconArrowForward,
		IconTrash,
		IconEyeOff,
		IconAlertTriangle
	} from '#lib/icons/index.js';
	import CreateRedirectModal from '#lib/components/seo/CreateRedirectModal.svelte';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';
	import { logger } from '#lib/utils/logger.js';
	import { getLogs, getStats, ignoreLog, bulkDeleteLogs } from './monitor.remote';
	import type { Seo404Log, Seo404Sort } from './monitor.types';

	let searchQuery = $state('');
	let selectedIds: number[] = $state([]);
	let showCreateRedirect = $state(false);
	let selected404: Seo404Log | null = $state(null);

	// Delete confirmation modal state
	let showDeleteModal = $state(false);
	let pendingDeleteIds = $state<number[]>([]);

	const sortOptions = [
		{ value: 'hits', label: 'Most Hits' },
		{ value: 'latest', label: 'Latest' },
		{ value: 'oldest', label: 'Oldest' }
	];
	let sortBy = $state<Seo404Sort>('hits');

	// Reactive queries: `getLogs` re-runs when the sort changes; `getStats` is a
	// single no-arg instance. Mutations below single-flight-refresh both.
	const logsQuery = $derived(getLogs(sortBy));
	const statsQuery = getStats();
	const logs = $derived(logsQuery.current ?? []);
	const stats = $derived(statsQuery.current ?? null);
	const loading = $derived(logsQuery.loading);

	function createRedirect(log: Seo404Log) {
		selected404 = log;
		showCreateRedirect = true;
	}

	async function ignore(id: number) {
		try {
			// Single-flight: the command refreshes getLogs(sortBy) + getStats() on
			// the server, so the list/stats update on this response.
			await ignoreLog({ id, sort: sortBy });
		} catch (error) {
			logger.error('Failed to ignore log:', error);
		}
	}

	function deleteLogs(ids: number[]) {
		pendingDeleteIds = ids;
		showDeleteModal = true;
	}

	async function confirmDeleteLogs() {
		if (!pendingDeleteIds.length) return;
		showDeleteModal = false;
		const ids = pendingDeleteIds;
		pendingDeleteIds = [];

		try {
			await bulkDeleteLogs({ ids, sort: sortBy });
			selectedIds = [];
		} catch (error) {
			logger.error('Failed to delete logs:', error);
		}
	}

	function toggleSelection(id: number) {
		if (selectedIds.includes(id)) {
			selectedIds = selectedIds.filter((i) => i !== id);
		} else {
			selectedIds = [...selectedIds, id];
		}
	}

	function handleRedirectCreated() {
		showCreateRedirect = false;
		selected404 = null;
		// The redirect was created by the modal (not one of our commands), so
		// refresh the list + stats imperatively.
		logsQuery.refresh();
		statsQuery.refresh();
	}

	let filteredLogs = $derived(
		logs.filter(
			(log) =>
				log.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
				log.referer?.toLowerCase().includes(searchQuery.toLowerCase())
		)
	);
</script>

<svelte:head>
	<title>404 Monitor | SEO</title>
</svelte:head>

<div class="monitor-page">
	<header class="page-header">
		<div>
			<h1>404 Error Monitor</h1>
			<p>Track 404 errors and convert them to redirects</p>
		</div>
	</header>

	{#if stats}
		<div class="stats-grid">
			<div class="stat-card warning">
				<IconAlertTriangle size={32} />
				<div class="stat-value">{stats.total}</div>
				<div class="stat-label">Total 404s</div>
			</div>
			<div class="stat-card">
				<div class="stat-value">{stats.unresolved}</div>
				<div class="stat-label">Unresolved</div>
			</div>
			<div class="stat-card success">
				<div class="stat-value">{stats.resolved}</div>
				<div class="stat-label">Resolved</div>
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
			<label for="search-urls" class="sr-only">Search URLs</label>
			<input
				autocomplete="off"
				type="text"
				id="search-urls"
				name="search"
				bind:value={searchQuery}
				placeholder="Search URLs..."
			/>
		</div>

		<select
			id="404-monitor-sortby"
			name="404_monitor_sortby"
			class="sort-select"
			bind:value={sortBy}
		>
			{#each sortOptions as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>

		{#if selectedIds.length > 0}
			<button class="btn-danger" onclick={() => deleteLogs(selectedIds)}>
				<IconTrash size={18} />
				Delete ({selectedIds.length})
			</button>
		{/if}
	</div>

	<div class="logs-table">
		{#if loading}
			<div class="loading">Loading 404 logs...</div>
		{:else if filteredLogs.length === 0}
			<div class="empty-state">
				<h3>No 404 errors found</h3>
				<p>{searchQuery ? 'Try a different search' : 'Great! No 404 errors detected'}</p>
			</div>
		{:else}
			<table>
				<thead>
					<tr>
						<th style="width: 40px">
							<input id="select-all-404" name="select-all" type="checkbox" />
						</th>
						<th>URL</th>
						<th>Hits</th>
						<th>Last Hit</th>
						<th>Referer</th>
						<th>Status</th>
						<th style="width: 160px">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredLogs as log (log.id)}
						<tr>
							<td>
								<input
									id="page-checkbox"
									name="page-checkbox"
									type="checkbox"
									checked={selectedIds.includes(log.id)}
									onchange={() => toggleSelection(log.id)}
								/>
							</td>
							<td>
								<div class="url-cell">
									{log.url}
								</div>
							</td>
							<td>
								<span class={['hits-badge', { high: log.hits > 10 }]}>
									{log.hits}
								</span>
							</td>
							<td class="date-cell">
								{new Date(log.last_hit_at).toLocaleDateString()}
							</td>
							<td class="referer-cell">
								{log.referer || '—'}
							</td>
							<td>
								{#if log.is_resolved}
									<span class="status-badge resolved">Resolved</span>
								{:else if log.is_ignored}
									<span class="status-badge ignored">Ignored</span>
								{:else}
									<span class="status-badge pending">Pending</span>
								{/if}
							</td>
							<td>
								<div class="actions">
									{#if !log.is_resolved && !log.is_ignored}
										<button
											class="action-btn primary"
											onclick={() => createRedirect(log)}
											title="Create Redirect"
										>
											<IconArrowForward size={18} />
										</button>
										<button class="action-btn" onclick={() => ignore(log.id)} title="Ignore">
											<IconEyeOff size={18} />
										</button>
									{/if}
									<button
										class="action-btn danger"
										onclick={() => deleteLogs([log.id])}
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

{#if showCreateRedirect && selected404}
	<CreateRedirectModal
		url404={selected404.url}
		oncreated={handleRedirectCreated}
		oncancel={() => {
			showCreateRedirect = false;
			selected404 = null;
		}}
	/>
{/if}

<ConfirmationModal
	isOpen={showDeleteModal}
	title="Delete 404 Logs"
	message={`Delete ${pendingDeleteIds.length} log(s)?`}
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteLogs}
	onCancel={() => {
		showDeleteModal = false;
		pendingDeleteIds = [];
	}}
/>

<style>
	.monitor-page {
		padding: 2rem;
		max-width: 1400px;
		margin: 0 auto;
	}

	.page-header {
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
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.stat-card.warning {
		background: var(--warning-soft, rgba(187, 128, 9, 0.15));
		border-color: #fde047;
	}

	.stat-card.success {
		background: var(--success-soft, rgba(46, 160, 67, 0.15));
		border-color: var(--border-default, #30363d);
	}

	.stat-value {
		font-size: 2rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0.5rem 0;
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

	.sort-select {
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		font-size: 0.95rem;
		cursor: pointer;
	}

	.btn-danger {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1.5rem;
		border-radius: 6px;
		font-weight: 500;
		border: none;
		cursor: pointer;
		background: var(--error-base, #da3633);
		color: #ffffff;
	}

	.btn-danger:hover {
		background: var(--error-base, #da3633);
	}

	.logs-table {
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

	td {
		padding: 1rem;
		border-bottom: 1px solid var(--border-default, #30363d);
		font-size: 0.95rem;
	}

	tbody tr:hover {
		background: var(--bg-elevated, #161b22);
	}

	.url-cell {
		color: var(--error-emphasis, #f85149);
		font-family: monospace;
		font-size: 0.9rem;
	}

	.hits-badge {
		display: inline-block;
		padding: 0.25rem 0.625rem;
		background: var(--bg-surface, #1c2128);
		color: var(--text-secondary, #8b949e);
		border-radius: 12px;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.hits-badge.high {
		background: var(--error-soft, rgba(218, 54, 51, 0.15));
		color: var(--error-emphasis, #f85149);
	}

	.date-cell {
		color: var(--text-secondary, #8b949e);
		font-size: 0.9rem;
	}

	.referer-cell {
		color: var(--text-tertiary, #6e7681);
		font-size: 0.85rem;
		max-width: 200px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.status-badge {
		display: inline-block;
		padding: 0.375rem 0.75rem;
		border-radius: 4px;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.status-badge.pending {
		background: var(--warning-soft, rgba(187, 128, 9, 0.15));
		color: var(--warning-emphasis, #d29922);
	}

	.status-badge.resolved {
		background: var(--success-soft, rgba(46, 160, 67, 0.15));
		color: var(--success-emphasis, #3fb950);
	}

	.status-badge.ignored {
		background: var(--bg-surface, #1c2128);
		color: var(--text-tertiary, #6e7681);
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

	.action-btn.primary {
		color: var(--info-emphasis, #58a6ff);
		border-color: var(--border-default, #30363d);
	}

	.action-btn.primary:hover {
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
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
	}

	.loading {
		text-align: center;
		padding: 3rem;
		color: var(--text-tertiary, #6e7681);
	}
</style>
