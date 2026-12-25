<!--
	/admin/crm/segments - Dynamic Contact Segments
	Apple Principal Engineer ICT 7 Grade - January 2026
	
	Features:
	- Condition-based dynamic segmentation
	- Auto-sync contact matching
	- Duplicate and refresh functionality
	- Match type (all/any conditions)
	- Full Svelte 5 $state/$derived reactivity
-->

<script lang="ts">
	/**
	 * Dynamic Segments - FluentCRM Pro Style
	 *
	 * Create dynamic contact segments based on conditions.
	 * Contacts are automatically added/removed based on matching criteria.
	 *
	 */

	import { onDestroy, onMount } from 'svelte';
	import {
		IconFilter,
		IconPlus,
		IconSearch,
		IconEdit,
		IconTrash,
		IconEye,
		IconRefresh,
		IconUsers,
		IconChartBar,
		IconCopy,
		IconPlayerPlay,
		IconReload
	} from '#lib/icons/index.js';
	import { api } from '#lib/api/config.js';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';

	// TYPES

	interface DynamicSegment {
		id: string;
		title: string;
		description?: string;
		conditions: SegmentCondition[];
		match_type: 'all' | 'any';
		contacts_count: number | null;
		validation_error?: string;
		is_active: boolean;
		last_synced_at?: string;
		created_at: string;
		updated_at: string;
	}

	interface SegmentCondition {
		field: string;
		operator: string;
		value: unknown;
	}

	// STATE

	let segments = $state<DynamicSegment[]>([]);
	let isLoading = $state(true);
	let error = $state('');
	let searchQuery = $state('');
	let currentPage = $state(1);
	let totalPages = $state(1);
	let generation = 0;
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	function searchChanged() {
		currentPage = 1;
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => {
			void loadSegments();
		}, 300);
	}
	onDestroy(() => clearTimeout(searchTimer));
	let filterActive = $state<boolean | 'all'>('all');

	// Delete confirmation modal state
	let showDeleteModal = $state(false);
	let pendingDeleteId = $state<string | null>(null);

	let stats = $state({
		total: 0,
		active: 0,
		totalContacts: 0
	});

	// API FUNCTIONS

	async function loadSegments() {
		const request = ++generation;
		isLoading = true;
		error = '';

		try {
			type SegmentsRes = {
				data: DynamicSegment[];
				meta: { total: number; total_pages: number; active_total: number };
			};
			const response = await api.get<SegmentsRes>('/api/admin/crm/segments', {
				page: currentPage,
				per_page: 25,
				search: searchQuery || undefined,
				is_active: filterActive === 'all' ? undefined : filterActive
			});
			if (request !== generation) return;
			segments = response.data;
			totalPages = response.meta.total_pages;
			stats = {
				total: response.meta.total,
				active: response.meta.active_total,
				totalContacts: segments.reduce((sum, segment) => sum + (segment.contacts_count ?? 0), 0)
			};
		} catch (err) {
			if (request === generation)
				error = err instanceof Error ? err.message : 'Failed to load segments';
		} finally {
			if (request === generation) isLoading = false;
		}
	}

	async function duplicateSegment(id: string) {
		try {
			await api.post(`/api/admin/crm/segments/${id}/duplicate`);
			toastStore.success('Segment duplicated successfully');
			await loadSegments();
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to duplicate segment';
			error = message;
			toastStore.error(message);
		}
	}

	function deleteSegment(id: string) {
		pendingDeleteId = id;
		showDeleteModal = true;
	}

	async function confirmDeleteSegment() {
		if (!pendingDeleteId) return;
		showDeleteModal = false;
		const id = pendingDeleteId;
		pendingDeleteId = null;

		try {
			await api.delete(`/api/admin/crm/segments/${id}`);
			toastStore.success('Segment deleted successfully');
			await loadSegments();
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to delete segment';
			error = message;
			toastStore.error(message);
		}
	}

	async function syncSegment(id: string) {
		try {
			await api.post(`/api/admin/crm/segments/${id}/sync`);
			toastStore.success('Segment synced successfully');
			await loadSegments();
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to sync segment';
			error = message;
			toastStore.error(message);
		}
	}

	// HELPERS

	function formatNumber(num: number | null): string {
		return num === null ? '—' : num.toLocaleString();
	}

	function segmentStatusClass(segment: DynamicSegment) {
		return {
			'segment-status': true,
			active: segment.is_active
		};
	}

	function formatDate(dateString: string | undefined): string {
		if (!dateString) return 'Never';
		return new Date(dateString).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function getConditionSummary(conditions: SegmentCondition[], matchType: string): string {
		if (!conditions || conditions.length === 0) return 'No conditions';
		const count = conditions.length;
		return `${count} condition${count > 1 ? 's' : ''} (${matchType === 'all' ? 'AND' : 'OR'})`;
	}

	// DERIVED STATE

	let filteredSegments = $derived(
		segments.filter((segment) => {
			const matchesSearch =
				!searchQuery ||
				segment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
				segment.description?.toLowerCase().includes(searchQuery.toLowerCase());
			const matchesActive = filterActive === 'all' || segment.is_active === filterActive;
			return matchesSearch && matchesActive;
		})
	);

	// LIFECYCLE

	onMount(() => {
		void loadSegments();
	});
</script>

<div class="segments-page">
	<!-- Header -->
	<div class="page-header">
		<div>
			<h1>
				<IconFilter size={28} class="header-icon" />
				Dynamic Segments
			</h1>
			<p class="page-description">
				Create smart segments that auto-update based on contact conditions
			</p>
		</div>
		<div class="header-actions">
			<button class="btn-refresh" onclick={() => loadSegments()} disabled={isLoading}>
				<IconRefresh size={18} class={isLoading ? 'spinning' : ''} />
			</button>
			<a href="/admin/crm/segments/new" class="btn-primary">
				<IconPlus size={18} />
				New Segment
			</a>
		</div>
	</div>

	<!-- Stats Cards -->
	<div class="stats-grid">
		<div class="stat-card">
			<div class="stat-icon blue">
				<IconFilter size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.total)}</span>
				<span class="stat-label">Matching Segments</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon green">
				<IconPlayerPlay size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.active)}</span>
				<span class="stat-label">Active Segments</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon purple">
				<IconUsers size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.totalContacts)}</span>
				<span class="stat-label">Known Memberships (Page)</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon amber">
				<IconChartBar size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">
					{segments.some((segment) => segment.validation_error)
						? '—'
						: segments.length > 0
							? Math.round(stats.totalContacts / segments.length)
							: 0}
				</span>
				<span class="stat-label">Avg per Visible Segment</span>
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
				id="search-segments"
				name="search"
				placeholder="Search segments..."
				bind:value={searchQuery}
				oninput={searchChanged}
			/>
		</div>
		<select
			id="segments-filteractive"
			name="segments_filteractive"
			class="filter-select"
			bind:value={filterActive}
			onchange={() => {
				currentPage = 1;
				clearTimeout(searchTimer);
				void loadSegments();
			}}
		>
			<option value="all">All Segments</option>
			<option value={true}>Active</option>
			<option value={false}>Inactive</option>
		</select>
	</div>

	<!-- Segments Grid/Table -->
	{#if isLoading}
		<div class="loading-state">
			<div class="spinner"></div>
			<p>Loading segments...</p>
		</div>
	{:else if error}
		<div class="error-state">
			<p>{error}</p>
			<button onclick={() => loadSegments()}>Try Again</button>
		</div>
	{:else if filteredSegments.length === 0}
		<div class="empty-state">
			<IconFilter size={48} />
			<h3>No segments found</h3>
			<p>Create dynamic segments to automatically group contacts based on conditions</p>
			<a href="/admin/crm/segments/new" class="btn-primary">
				<IconPlus size={18} />
				Create Segment
			</a>
		</div>
	{:else}
		<div class="segments-grid">
			{#each filteredSegments as segment (segment.id)}
				<div class="segment-card">
					<div class="segment-header">
						<div class="segment-icon">
							<IconFilter size={24} />
						</div>
						<div class="segment-title-section">
							<h3>{segment.title}</h3>
							<span class={segmentStatusClass(segment)}>
								{segment.is_active ? 'Active' : 'Inactive'}
							</span>
						</div>
					</div>

					{#if segment.description}
						<p class="segment-description">{segment.description}</p>
					{/if}

					<div class="segment-stats">
						<div class="stat">
							<IconUsers size={16} />
							<span>
								{segment.validation_error
									? 'Rules need attention'
									: `${formatNumber(segment.contacts_count)} contacts`}
							</span>
						</div>
						<div class="stat">
							<IconFilter size={16} />
							<span>{getConditionSummary(segment.conditions, segment.match_type)}</span>
						</div>
					</div>

					{#if segment.validation_error}<p role="alert">{segment.validation_error}</p>{/if}
					<div class="segment-meta">
						<span>Last synced: {formatDate(segment.last_synced_at)}</span>
					</div>

					<div class="segment-actions">
						<a href="/admin/crm/segments/{segment.id}" class="btn-action" title="View Contacts">
							<IconEye size={16} />
						</a>
						<a href="/admin/crm/segments/{segment.id}/edit" class="btn-action" title="Edit">
							<IconEdit size={16} />
						</a>
						<button class="btn-action" title="Sync Now" onclick={() => syncSegment(segment.id)}>
							<IconReload size={16} />
						</button>
						<button
							class="btn-action"
							title="Duplicate"
							onclick={() => duplicateSegment(segment.id)}
						>
							<IconCopy size={16} />
						</button>
						<button
							class="btn-action danger"
							title="Delete"
							onclick={() => deleteSegment(segment.id)}
						>
							<IconTrash size={16} />
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
	<nav aria-label="Segment pagination">
		<button
			disabled={isLoading || currentPage <= 1}
			onclick={() => {
				currentPage--;
				void loadSegments();
			}}
		>
			Previous
		</button><span>Page {currentPage} of {totalPages}</span><button
			disabled={isLoading || currentPage >= totalPages}
			onclick={() => {
				currentPage++;
				void loadSegments();
			}}
		>
			Next
		</button>
	</nav>
</div>

<ConfirmationModal
	isOpen={showDeleteModal}
	title="Delete Segment"
	message="Are you sure you want to delete this segment?"
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteSegment}
	onCancel={() => {
		showDeleteModal = false;
		pendingDeleteId = null;
	}}
/>

<style>
	.segments-page {
		max-width: 1600px;
		padding: 24px;
	}

	/* Header */
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 2rem;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.page-header h1 {
		display: flex;
		align-items: center;
		gap: 12px;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.25rem 0;
	}

	.page-header h1 :global(.header-icon) {
		color: var(--warning-emphasis, #d29922);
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
		border: 1px solid rgba(210, 153, 34, 0.2);
		border-radius: 10px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-refresh:hover {
		background: rgba(210, 153, 34, 0.2);
		color: var(--warning-emphasis, #d29922);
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
		background: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
		border: none;
		border-radius: 10px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	/* Stats Grid */
	.stats-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.stat-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(210, 153, 34, 0.1);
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
		color: var(--primary-500);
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

	/* Filters */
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
		border: 1px solid rgba(210, 153, 34, 0.1);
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
		border: 1px solid rgba(210, 153, 34, 0.1);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		cursor: pointer;
	}

	/* Segments Grid */
	.segments-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 1.5rem;
	}

	.segment-card {
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(210, 153, 34, 0.1);
		border-radius: 16px;
		padding: 1.5rem;
		transition: all 0.2s;
	}

	.segment-card:hover {
		border-color: rgba(210, 153, 34, 0.3);
		box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
	}

	.segment-header {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		margin-bottom: 1rem;
	}

	.segment-icon {
		width: 48px;
		height: 48px;
		border-radius: 12px;
		background: var(--primary-500, #e6b800);
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--bg-base, #0d1117);
		flex-shrink: 0;
	}

	.segment-title-section {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.segment-title-section h3 {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.segment-status {
		display: inline-flex;
		padding: 2px 8px;
		border-radius: 10px;
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		width: fit-content;
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
	}

	.segment-status.active {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}

	.segment-description {
		margin: 0 0 1rem;
		font-size: 0.85rem;
		color: var(--text-secondary, #8b949e);
		line-height: 1.5;
	}

	.segment-stats {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 1rem;
		padding: 12px;
		background: var(--bg-base, #0d1117);
		border-radius: 10px;
	}

	.segment-stats .stat {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.85rem;
		color: var(--text-primary, #f0f6fc);
	}

	.segment-stats .stat :global(svg) {
		color: var(--text-tertiary, #6e7681);
	}

	.segment-meta {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 1rem;
	}

	.segment-actions {
		display: flex;
		gap: 8px;
		padding-top: 1rem;
		border-top: 1px solid rgba(210, 153, 34, 0.1);
	}

	.btn-action {
		width: 36px;
		height: 36px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		border: 1px solid rgba(210, 153, 34, 0.2);
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	.btn-action:hover {
		background: rgba(210, 153, 34, 0.1);
		color: var(--warning-emphasis, #d29922);
		border-color: rgba(210, 153, 34, 0.3);
	}

	.btn-action.danger:hover {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		border-color: rgba(248, 81, 73, 0.3);
	}

	/* States */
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
		border: 3px solid rgba(210, 153, 34, 0.2);
		border-top-color: var(--primary-500, #e6b800);
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 1rem;
	}

	/* Responsive */
	@media (max-width: 1199.98px) {
		.stats-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 639.98px) {
		.segments-page {
			padding: 16px;
		}

		.stats-grid {
			grid-template-columns: 1fr;
		}

		.segments-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
