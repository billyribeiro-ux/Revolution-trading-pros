<!--
	/admin/crm/deals - Deal Pipeline & Management
	Apple Principal Engineer ICT 7 Grade - January 2026

	Features:
	- Pipeline/Kanban view with drag-and-drop
	- Deal listing with filters
	- Stage progression tracking
	- Win/Loss management
	- Revenue forecasting
	- Full Svelte 5 $state/$derived/$effect reactivity
-->

<script lang="ts">
	import { useCrmAccess } from '#lib/crm/access.svelte.js';
	const access = useCrmAccess();
	/**
	 * CRM Deals - FluentCRM Pro Pipeline Management
	 *
	 * Full deal pipeline with:
	 * - Kanban board view
	 * - List view toggle
	 * - Drag and drop stage changes
	 * - Win/Loss actions
	 * - Revenue forecasting
	 *
	 */

	import { onMount } from 'svelte';
	// Svelte 5 individual icon imports (Dec 2025 pattern)
	import IconBriefcase from '@tabler/icons-svelte-runes/icons/briefcase';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import IconLayoutKanban from '@tabler/icons-svelte-runes/icons/layout-kanban';
	import IconList from '@tabler/icons-svelte-runes/icons/list';
	import IconCurrencyDollar from '@tabler/icons-svelte-runes/icons/currency-dollar';
	import IconTrendingUp from '@tabler/icons-svelte-runes/icons/trending-up';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import IconChartBar from '@tabler/icons-svelte-runes/icons/chart-bar';
	import IconEdit from '@tabler/icons-svelte-runes/icons/edit';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import IconGripVertical from '@tabler/icons-svelte-runes/icons/grip-vertical';
	import IconUser from '@tabler/icons-svelte-runes/icons/user';
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import { crmAPI } from '#lib/api/crm.js';
	import type { Deal, Pipeline, Stage } from '#lib/crm/types.js';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';

	// STATE (Svelte 5 Runes)

	let deals = $state<Deal[]>([]);
	let pipelines = $state<Pipeline[]>([]);
	let selectedPipeline = $state<Pipeline | null>(null);
	let isLoading = $state(true);
	let error = $state('');
	let searchQuery = $state('');
	let currency = $state('USD');
	let currentPage = $state(1);
	let totalPages = $state(1);
	let totalDeals = $state(0);
	let filteredValue = $state(0);
	let filteredWeightedValue = $state(0);
	let requestGeneration = 0;
	let outcomeStageId = $state<string | undefined>(undefined);
	let viewMode = $state<'kanban' | 'list'>('kanban');
	let selectedStatus = $state<'open' | 'won' | 'lost' | 'all'>('open');

	// Stats
	let stats = $state({
		totalDeals: 0,
		openDeals: 0,
		wonDeals: 0,
		lostDeals: 0,
		totalValue: 0,
		weightedValue: 0,
		avgDealSize: 0,
		winRate: 0
	});

	// Modal states
	let showWinModal = $state(false);
	let showLoseModal = $state(false);
	let selectedDeal = $state<Deal | null>(null);
	let winDetails = $state('');
	let lostReason = $state('');
	let processingAction = $state(false);

	// Drag and drop state
	let draggingDeal = $state<Deal | null>(null);
	let dragOverStage = $state<string | null>(null);

	// Delete confirmation modal state
	let showDeleteModal = $state(false);
	let pendingDeleteDeal = $state<Deal | null>(null);

	// DERIVED STATE (Svelte 5 $derived)

	let stages = $derived(selectedPipeline?.stages || []);

	let filteredDeals = $derived(deals);

	let dealsByStage = $derived(
		stages.reduce(
			(acc, stage) => {
				acc[stage.id] = filteredDeals.filter((deal) => deal.stage_id === stage.id);
				return acc;
			},
			{} as Record<string, Deal[]>
		)
	);

	let pipelineStats = $derived({
		totalValue: filteredValue,
		weightedValue: filteredWeightedValue,
		dealsCount: totalDeals
	});
	async function loadData() {
		const generation = ++requestGeneration;
		isLoading = true;
		error = '';
		try {
			if (!/^[A-Z]{3}$/.test(currency))
				throw new Error('Currency must be a three-letter uppercase code.');
			const available = access.can('GET', '/pipelines') ? await crmAPI.getPipelines() : [];
			if (!access.can('GET', '/pipelines')) viewMode = 'list';
			if (generation !== requestGeneration) return;
			pipelines = available;
			selectedPipeline =
				available.find((p) => p.id === selectedPipeline?.id) ??
				available.find((p) => p.is_default) ??
				available[0] ??
				null;
			const response = await crmAPI.getDeals({
				page: currentPage,
				per_page: 25,
				search: searchQuery,
				pipeline_id: selectedPipeline?.id,
				currency,
				status: selectedStatus === 'all' ? undefined : selectedStatus
			});
			if (generation !== requestGeneration) return;
			totalPages = Math.max(1, response.meta.total_pages ?? 1);
			totalDeals = response.meta.total;
			if (currentPage > totalPages) {
				currentPage = totalPages;
				await loadData();
				return;
			}
			deals = response.data;
			const summary = response.summaries.find((row) => row.currency === currency);
			const open = summary?.open_deals ?? 0,
				won = summary?.won_deals ?? 0,
				lost = summary?.lost_deals ?? 0;
			filteredValue = summary?.filtered_value ?? 0;
			filteredWeightedValue = summary?.filtered_weighted_value ?? 0;
			stats = {
				totalDeals: summary?.total_deals ?? 0,
				openDeals: open,
				wonDeals: won,
				lostDeals: lost,
				totalValue: summary?.open_value ?? 0,
				weightedValue: summary?.weighted_value ?? 0,
				avgDealSize: open ? (summary?.open_value ?? 0) / open : 0,
				winRate: won + lost ? (won / (won + lost)) * 100 : 0
			};
		} catch (cause) {
			if (generation === requestGeneration)
				error = cause instanceof Error ? cause.message : 'Failed to load deals';
		} finally {
			if (generation === requestGeneration) isLoading = false;
		}
	}
	function applyFilters() {
		currentPage = 1;
		void loadData();
	}
	async function changePage(next: number) {
		currentPage = next;
		await loadData();
	}

	async function updateDealStage(dealId: string, stageId: string) {
		try {
			await crmAPI.updateDealStage(dealId, stageId);
			await loadData();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to update deal stage';
		}
	}

	async function winDeal() {
		if (!selectedDeal) return;
		processingAction = true;

		try {
			await crmAPI.winDeal(selectedDeal.id, winDetails || undefined, undefined, outcomeStageId);
			showWinModal = false;
			selectedDeal = null;
			winDetails = '';
			await loadData();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to mark deal as won';
		} finally {
			processingAction = false;
		}
	}

	async function loseDeal() {
		if (!selectedDeal || !lostReason.trim()) return;
		processingAction = true;

		try {
			await crmAPI.loseDeal(selectedDeal.id, lostReason, outcomeStageId);
			showLoseModal = false;
			selectedDeal = null;
			lostReason = '';
			await loadData();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to mark deal as lost';
		} finally {
			processingAction = false;
		}
	}

	function deleteDeal(deal: Deal) {
		pendingDeleteDeal = deal;
		showDeleteModal = true;
	}

	async function confirmDeleteDeal() {
		if (!pendingDeleteDeal) return;
		showDeleteModal = false;
		const deal = pendingDeleteDeal;
		pendingDeleteDeal = null;

		try {
			await crmAPI.deleteDeal(deal.id);
			await loadData();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to delete deal';
		}
	}

	// DRAG AND DROP HANDLERS

	function handleDragStart(event: DragEvent, deal: Deal) {
		draggingDeal = deal;
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData('text/plain', deal.id);
		}
	}

	function handleDragOver(event: DragEvent, stageId: string) {
		event.preventDefault();
		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}
		dragOverStage = stageId;
	}

	function handleDragLeave() {
		dragOverStage = null;
	}

	async function handleDrop(event: DragEvent, stageId: string) {
		event.preventDefault();
		dragOverStage = null;

		if (draggingDeal && draggingDeal.stage_id !== stageId) {
			const target = stages.find((s) => s.id === stageId);
			if (target?.is_closed_won) {
				openWinModal(draggingDeal);
				outcomeStageId = stageId;
			} else if (target?.is_closed_lost) {
				openLoseModal(draggingDeal);
				outcomeStageId = stageId;
			} else await updateDealStage(draggingDeal.id, stageId);
		}
		draggingDeal = null;
	}

	function handleDragEnd() {
		draggingDeal = null;
		dragOverStage = null;
	}

	// HELPERS

	function formatCurrency(amount: number, code = currency): string {
		return new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency: code,
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		}).format(amount);
	}

	function formatDate(dateString: string | undefined): string {
		if (!dateString) return 'N/A';
		return new Date(
			/^\d{4}-\d{2}-\d{2}$/.test(dateString) ? `${dateString}T00:00:00` : dateString
		).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric'
		});
	}

	function getStageColor(stage: Stage): string {
		if (stage.is_closed_won) return '#22c55e';
		if (stage.is_closed_lost) return '#ef4444';
		return stage.color || '#6366f1';
	}

	function getPriorityColor(priority: string): string {
		const colors: Record<string, string> = {
			low: '#64748b',
			medium: '#3b82f6',
			high: '#f59e0b',
			urgent: '#ef4444'
		};
		return colors[priority] || colors.medium;
	}

	function getBadgeBackground(color: string): string {
		return `${color}15`;
	}

	function getPriorityBackground(priority: string): string {
		return getBadgeBackground(getPriorityColor(priority));
	}

	function getDealStage(deal: Deal): Stage {
		return deal.stage || stages.find((stage) => stage.id === deal.stage_id) || ({} as Stage);
	}

	function getDealStageColor(deal: Deal): string {
		return getStageColor(getDealStage(deal));
	}

	function getDealStageBackground(deal: Deal): string {
		return getBadgeBackground(getDealStageColor(deal));
	}

	function getDaysColor(days: number): string {
		if (days <= 7) return '#22c55e';
		if (days <= 30) return '#f59e0b';
		return '#ef4444';
	}

	function getProbabilityWidth(probability: number): string {
		if (!Number.isFinite(probability)) return '0%';
		return `${Math.min(100, Math.max(0, probability))}%`;
	}

	async function handleStatusChange(event: Event) {
		selectedStatus = (event.currentTarget as HTMLSelectElement).value as typeof selectedStatus;
		currentPage = 1;
		await loadData();
	}

	function openWinModal(deal: Deal) {
		outcomeStageId = undefined;
		selectedDeal = deal;
		winDetails = '';
		showWinModal = true;
	}

	function openLoseModal(deal: Deal) {
		outcomeStageId = undefined;
		selectedDeal = deal;
		lostReason = '';
		showLoseModal = true;
	}

	// LIFECYCLE

	onMount(() => {
		void loadData();
	});
</script>

<div class="admin-crm-deals">
	<div class="admin-page-container">
		<!-- Header -->
		<header class="page-header">
			<h1>
				<IconBriefcase size={28} />
				Deal Pipeline
			</h1>
			<p class="subtitle">Manage your sales pipeline and track deal progress</p>
			<div class="header-actions">
				<div class="view-toggle">
					<button
						class={['toggle-btn', { active: viewMode === 'kanban' }]}
						disabled={!access.can('GET', '/pipelines')}
						onclick={() => (viewMode = 'kanban')}
					>
						<IconLayoutKanban size={18} />
					</button>
					<button
						class={['toggle-btn', { active: viewMode === 'list' }]}
						onclick={() => (viewMode = 'list')}
					>
						<IconList size={18} />
					</button>
				</div>
				<button class="btn-secondary" onclick={() => loadData()} disabled={isLoading}>
					<IconRefresh size={18} class={isLoading ? 'spinning' : ''} />
				</button>
				<a href="/admin/crm/deals/new" class="btn-primary">
					<IconPlus size={18} />
					New Deal
				</a>
			</div>
		</header>

		<!-- Stats Cards -->
		<section class="stats-grid">
			<div class="stat-card">
				<div class="stat-icon blue">
					<IconBriefcase size={24} />
				</div>
				<div class="stat-content">
					<span class="stat-value">{stats.openDeals}</span>
					<span class="stat-label">Open Deals</span>
				</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon purple">
					<IconCurrencyDollar size={24} />
				</div>
				<div class="stat-content">
					<span class="stat-value">{formatCurrency(stats.totalValue)}</span>
					<span class="stat-label">Pipeline Value</span>
				</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon cyan">
					<IconTarget size={24} />
				</div>
				<div class="stat-content">
					<span class="stat-value">{formatCurrency(stats.weightedValue)}</span>
					<span class="stat-label">Weighted Value</span>
				</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon green">
					<IconTrendingUp size={24} />
				</div>
				<div class="stat-content">
					<span class="stat-value">{stats.winRate.toFixed(1)}%</span>
					<span class="stat-label">Win Rate</span>
				</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon amber">
					<IconChartBar size={24} />
				</div>
				<div class="stat-content">
					<span class="stat-value">{formatCurrency(stats.avgDealSize)}</span>
					<span class="stat-label">Avg Deal Size</span>
				</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon emerald">
					<IconTrophy size={24} />
				</div>
				<div class="stat-content">
					<span class="stat-value">{stats.wonDeals}</span>
					<span class="stat-label">Won This Period</span>
				</div>
			</div>
		</section>

		<!-- Filters Bar -->
		<div class="filters-bar">
			<div class="search-box">
				<IconSearch size={18} />
				<input
					autocomplete="off"
					type="text"
					id="search-deals"
					name="search"
					placeholder="Search deals..."
					bind:value={searchQuery}
					onkeydown={(event) => {
						if (event.key === 'Enter') applyFilters();
					}}
				/>
			</div>

			<button class="btn-secondary" onclick={applyFilters}>Search</button>
			<label>
				Currency
				<input
					aria-label="Currency filter"
					bind:value={currency}
					maxlength={3}
					size={3}
					onchange={applyFilters}
				/>
			</label>
			{#if pipelines.length > 0}
				<select
					id="deals-selectedpipeline"
					name="deals_selectedpipeline"
					class="filter-select"
					bind:value={selectedPipeline}
					onchange={applyFilters}
				>
					{#each pipelines as pipeline (pipeline.id)}
						<option value={pipeline}>{pipeline.name}</option>
					{/each}
				</select>
			{/if}

			<select
				id="deals-selectedstatus"
				name="deals_selectedstatus"
				class="filter-select"
				value={selectedStatus}
				onchange={handleStatusChange}
			>
				<option value="all">All Status</option>
				<option value="open">Open</option>
				<option value="won">Won</option>
				<option value="lost">Lost</option>
			</select>

			<div class="pipeline-stats">
				<span class="stat-item">
					<IconBriefcase size={14} />
					{pipelineStats.dealsCount} deals
				</span>
				<span class="stat-item">
					<IconCurrencyDollar size={14} />
					{formatCurrency(pipelineStats.totalValue)}
				</span>
			</div>
		</div>

		<!-- Main Content -->
		{#if isLoading}
			<div class="loading-state">
				<div class="spinner"></div>
				<p>Loading deals...</p>
			</div>
		{:else if error}
			<div class="error-state">
				<IconAlertTriangle size={48} />
				<p>{error}</p>
				<button class="btn-primary" onclick={() => loadData()}>Try Again</button>
			</div>
		{:else if viewMode === 'kanban'}
			<!-- Kanban Board -->
			<div class="kanban-board">
				{#each stages as stage (stage.id)}
					{const stageDeals = $derived(dealsByStage[stage.id] || [])}
					{const stageValue = $derived(stageDeals.reduce((sum, d) => sum + d.amount, 0))}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						class={['kanban-column', { 'drag-over': dragOverStage === stage.id }]}
						ondragover={(e) => handleDragOver(e, stage.id)}
						ondragleave={handleDragLeave}
						ondrop={(e) => handleDrop(e, stage.id)}
					>
						<div class="column-header" style:border-color={getStageColor(stage)}>
							<div class="column-title">
								<span class="stage-name">{stage.name}</span>
								<span class="stage-count">{stageDeals.length} on this page</span>
							</div>
							<div class="column-value">{formatCurrency(stageValue)} on this page</div>
							{#if stage.probability > 0}
								<div class="column-probability">{stage.probability}% probability</div>
							{/if}
						</div>

						<div class="column-cards">
							{#each stageDeals as deal (deal.id)}
								<div
									class={['deal-card', { dragging: draggingDeal?.id === deal.id }]}
									draggable="true"
									ondragstart={(e) => handleDragStart(e, deal)}
									ondragend={handleDragEnd}
									role="listitem"
								>
									<div class="card-grip">
										<IconGripVertical size={14} />
									</div>

									<div class="card-content">
										<a href="/admin/crm/deals/{deal.id}" class="deal-name">
											{deal.name}
										</a>

										<div class="deal-amount">
											{formatCurrency(deal.amount, deal.currency)}
										</div>

										{#if deal.contact}
											<div class="deal-contact">
												<IconUser size={12} />
												<span>{deal.contact.full_name}</span>
											</div>
										{/if}

										<div class="deal-meta">
											<span class="meta-item" style:color={getDaysColor(deal.days_in_stage)}>
												<IconClock size={12} />
												{deal.days_in_stage}d in stage
											</span>
											{#if deal.expected_close_date}
												<span class="meta-item">
													<IconCalendar size={12} />
													{formatDate(deal.expected_close_date)}
												</span>
											{/if}
										</div>

										{#if deal.priority && deal.priority !== 'medium'}
											<span
												class="priority-badge"
												style:background={getPriorityBackground(deal.priority)}
												style:color={getPriorityColor(deal.priority)}
											>
												{deal.priority}
											</span>
										{/if}
									</div>

									<div class="card-actions">
										{#if deal.status === 'open'}
											<button
												class="action-btn success"
												title="Mark as Won"
												onclick={() => openWinModal(deal)}
											>
												<IconCheck size={14} />
											</button>
											<button
												class="action-btn danger"
												title="Mark as Lost"
												onclick={() => openLoseModal(deal)}
											>
												<IconX size={14} />
											</button>
										{/if}
										<a href="/admin/crm/deals/{deal.id}/edit" class="action-btn" title="Edit">
											<IconEdit size={14} />
										</a>
									</div>
								</div>
							{/each}

							{#if stageDeals.length === 0}
								<div class="empty-column">
									<p>No deals</p>
								</div>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{:else}
			<!-- List View -->
			<div class="table-container">
				{#if filteredDeals.length === 0}
					<div class="empty-state">
						<IconBriefcase size={48} />
						<h3>No deals found</h3>
						<p>Create your first deal to start tracking your sales pipeline</p>
						<a href="/admin/crm/deals/new" class="btn-primary">
							<IconPlus size={18} />
							Create Deal
						</a>
					</div>
				{:else}
					<table class="data-table">
						<thead>
							<tr>
								<th>Deal</th>
								<th>Contact</th>
								<th>Stage</th>
								<th>Amount</th>
								<th>Probability</th>
								<th>Close Date</th>
								<th>Days in Stage</th>
								<th>Actions</th>
							</tr>
						</thead>
						<tbody>
							{#each filteredDeals as deal (deal.id)}
								<tr>
									<td>
										<a href="/admin/crm/deals/{deal.id}" class="deal-link">
											<span class="deal-title">{deal.name}</span>
											{#if deal.priority && deal.priority !== 'medium'}
												<span
													class="priority-badge small"
													style:background={getPriorityBackground(deal.priority)}
													style:color={getPriorityColor(deal.priority)}
												>
													{deal.priority}
												</span>
											{/if}
										</a>
									</td>
									<td>
										{#if deal.contact}
											<a href="/admin/crm/contacts/{deal.contact_id}" class="contact-link">
												{deal.contact.full_name}
											</a>
										{:else}
											<span class="text-muted">-</span>
										{/if}
									</td>
									<td>
										<span
											class="stage-badge"
											style:background={getDealStageBackground(deal)}
											style:color={getDealStageColor(deal)}
										>
											{deal.stage?.name ||
												stages.find((s) => s.id === deal.stage_id)?.name ||
												'Unknown'}
										</span>
									</td>
									<td class="amount-cell">
										{formatCurrency(deal.amount, deal.currency)}
									</td>
									<td>
										<div class="probability-bar">
											<div
												class="bar-fill"
												style:width={getProbabilityWidth(deal.probability)}
											></div>
											<span class="bar-text">{deal.probability}%</span>
										</div>
									</td>
									<td>
										{formatDate(deal.expected_close_date)}
									</td>
									<td>
										<span style:color={getDaysColor(deal.days_in_stage)}>
											{deal.days_in_stage} days
										</span>
									</td>
									<td>
										<div class="action-buttons">
											{#if deal.status === 'open'}
												<button
													class="btn-icon success"
													title="Mark as Won"
													onclick={() => openWinModal(deal)}
												>
													<IconCheck size={16} />
												</button>
												<button
													class="btn-icon danger"
													title="Mark as Lost"
													onclick={() => openLoseModal(deal)}
												>
													<IconX size={16} />
												</button>
											{/if}
											<a href="/admin/crm/deals/{deal.id}" class="btn-icon" title="View">
												<IconEye size={16} />
											</a>
											<a href="/admin/crm/deals/{deal.id}/edit" class="btn-icon" title="Edit">
												<IconEdit size={16} />
											</a>

											<button
												class="btn-icon danger"
												title="Delete"
												onclick={() => deleteDeal(deal)}
											>
												<IconTrash size={16} />
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>

					<div class="table-footer">
						<span class="results-count">
							Showing {filteredDeals.length} of {totalDeals} matching deals
						</span>
					</div>
				{/if}
			</div>
		{/if}
		<nav aria-label="Deal pages" class="table-footer">
			<button
				class="btn-secondary"
				disabled={currentPage <= 1 || isLoading}
				onclick={() => void changePage(currentPage - 1)}
			>
				Previous
			</button><span>Page {currentPage} of {totalPages} · {totalDeals} matching deals</span><button
				class="btn-secondary"
				disabled={currentPage >= totalPages || isLoading}
				onclick={() => void changePage(currentPage + 1)}
			>
				Next
			</button>
		</nav>
	</div>
	<!-- End admin-page-container -->
</div>

<!-- Win Deal Modal -->
{#if showWinModal && selectedDeal}
	<div
		class="modal-overlay"
		onclick={(e) => {
			if (e.target !== e.currentTarget) return;
			showWinModal = false;
			selectedDeal = null;
		}}
		onkeydown={(e) => e.key === 'Escape' && (showWinModal = false)}
		role="dialog"
		aria-modal="true"
		tabindex="-1"
	>
		<div class="modal" role="document">
			<div class="modal-header success">
				<IconTrophy size={24} />
				<h3>Mark Deal as Won</h3>
				<button
					class="modal-close"
					onclick={() => {
						showWinModal = false;
						selectedDeal = null;
					}}
				>
					<IconX size={20} />
				</button>
			</div>
			<div class="modal-body">
				<div class="deal-summary">
					<p class="deal-name">{selectedDeal.name}</p>
					<p class="deal-value">{formatCurrency(selectedDeal.amount, selectedDeal.currency)}</p>
				</div>
				<div class="form-group">
					<label for="win-details">Win Details (optional)</label>
					<textarea
						id="win-details"
						bind:value={winDetails}
						placeholder="Add notes about how this deal was won..."
						rows="4"
					></textarea>
				</div>
			</div>
			<div class="modal-footer">
				<button
					class="btn-secondary"
					onclick={() => {
						showWinModal = false;
						selectedDeal = null;
					}}
					disabled={processingAction}
				>
					Cancel
				</button>
				<button class="btn-success" onclick={winDeal} disabled={processingAction}>
					{#if processingAction}
						<div class="btn-spinner"></div>
					{:else}
						<IconCheck size={18} />
					{/if}
					Mark as Won
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Lose Deal Modal -->
{#if showLoseModal && selectedDeal}
	<div
		class="modal-overlay"
		onclick={(e) => {
			if (e.target !== e.currentTarget) return;
			showLoseModal = false;
			selectedDeal = null;
		}}
		onkeydown={(e) => e.key === 'Escape' && (showLoseModal = false)}
		role="dialog"
		aria-modal="true"
		tabindex="-1"
	>
		<div class="modal" role="document">
			<div class="modal-header danger">
				<IconX size={24} />
				<h3>Mark Deal as Lost</h3>
				<button
					class="modal-close"
					onclick={() => {
						showLoseModal = false;
						selectedDeal = null;
					}}
				>
					<IconX size={20} />
				</button>
			</div>
			<div class="modal-body">
				<div class="deal-summary">
					<p class="deal-name">{selectedDeal.name}</p>
					<p class="deal-value">{formatCurrency(selectedDeal.amount, selectedDeal.currency)}</p>
				</div>
				<div class="form-group">
					<label for="lost-reason">Lost Reason <span class="required">*</span></label>
					<textarea
						id="lost-reason"
						bind:value={lostReason}
						placeholder="Why was this deal lost? (required)"
						rows="4"
						required
					></textarea>
				</div>
			</div>
			<div class="modal-footer">
				<button
					class="btn-secondary"
					onclick={() => {
						showLoseModal = false;
						selectedDeal = null;
					}}
					disabled={processingAction}
				>
					Cancel
				</button>
				<button
					class="btn-danger"
					onclick={loseDeal}
					disabled={processingAction || !lostReason.trim()}
				>
					{#if processingAction}
						<div class="btn-spinner"></div>
					{:else}
						<IconX size={18} />
					{/if}
					Mark as Lost
				</button>
			</div>
		</div>
	</div>
{/if}

<ConfirmationModal
	isOpen={showDeleteModal}
	title="Delete Deal"
	message={
		pendingDeleteDeal
			? `Delete "${pendingDeleteDeal.name}" and its recorded notes and stage history? This cannot be undone.`
			: ''
	}
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteDeal}
	onCancel={() => {
		showDeleteModal = false;
		pendingDeleteDeal = null;
	}}
/>

<style>
	.admin-crm-deals {
		max-width: 1400px;
		margin: 0 auto;
		padding: 2rem;
	}

	/* Header - CENTERED */
	.page-header {
		text-align: center;
		margin-bottom: 2rem;
	}

	.page-header h1 {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		margin: 0 0 0.5rem;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
	}

	.page-header h1 :global(svg) {
		color: var(--primary-500);
	}

	.subtitle {
		margin: 0 0 1.5rem;
		color: var(--text-tertiary, #6e7681);
		font-size: 0.875rem;
	}

	.header-actions {
		display: flex;
		justify-content: center;
		gap: 0.75rem;
		align-items: center;
	}

	.view-toggle {
		display: flex;
		background: var(--bg-elevated, #161b22);
		border-radius: 8px;
		padding: 4px;
	}

	.toggle-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		background: transparent;
		border: none;
		border-radius: 6px;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
		transition: all 0.2s;
	}

	.toggle-btn:hover {
		color: var(--text-primary, #f0f6fc);
	}

	.toggle-btn.active {
		background: var(--primary-500);
		color: var(--bg-base, #0d1117);
	}

	.btn-secondary {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 0.75rem 1rem;
		background: var(--bg-hover, #252b33);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		font-weight: 500;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-secondary:hover:not(:disabled) {
		background: var(--bg-hover, #252b33);
		border-color: var(--border-default, #30363d);
	}

	.btn-secondary:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-secondary :global(.spinning) {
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
		gap: 8px;
		padding: 0.75rem 1.25rem;
		background: var(--primary-500);
		color: var(--bg-base, #0d1117);
		border: none;
		border-radius: 8px;
		font-weight: 600;
		font-size: 0.875rem;
		text-decoration: none;
		cursor: pointer;
		transition: all 0.2s;
	}

	/* Stats Grid */
	.stats-grid {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 16px;
		margin-bottom: 24px;
	}

	@media (max-width: 1400px) {
		.stats-grid {
			grid-template-columns: repeat(3, 1fr);
		}
	}

	@media (max-width: 900px) {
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
		gap: 16px;
		padding: 20px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
	}

	.stat-icon {
		width: 48px;
		height: 48px;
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
		color: var(--primary-400, #ffd11a);
	}
	.stat-icon.cyan {
		background: rgba(88, 166, 255, 0.15);
		color: var(--info-emphasis, #58a6ff);
	}
	.stat-icon.amber {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}
	.stat-icon.emerald {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}

	.stat-content {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.stat-value {
		font-size: 1.5rem;
		font-weight: 700;
		color: #ffffff;
	}

	.stat-label {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
	}

	/* Filters Bar */
	.filters-bar {
		display: flex;
		gap: 12px;
		margin-bottom: 24px;
		flex-wrap: wrap;
		align-items: center;
	}

	.search-box {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 16px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		flex: 1;
		max-width: 320px;
	}

	.search-box :global(svg) {
		color: var(--text-tertiary, #6e7681);
	}

	.search-box input {
		flex: 1;
		padding: 12px 0;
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
		padding: 12px 16px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.875rem;
		cursor: pointer;
	}

	.filter-select:focus {
		outline: none;
		border-color: var(--primary-500);
	}

	.pipeline-stats {
		display: flex;
		gap: 16px;
		margin-left: auto;
	}

	.pipeline-stats .stat-item {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.85rem;
		color: var(--text-secondary, #8b949e);
	}

	/* Kanban Board */
	.kanban-board {
		display: flex;
		gap: 16px;
		overflow-x: auto;
		padding-bottom: 16px;
		min-height: 600px;
	}

	.kanban-column {
		flex: 0 0 300px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		display: flex;
		flex-direction: column;
		max-height: calc(100vh - 350px);
		transition: all 0.2s;
	}

	.kanban-column.drag-over {
		background: rgba(230, 184, 0, 0.1);
		border-color: rgba(230, 184, 0, 0.5);
	}

	.column-header {
		padding: 16px;
		border-bottom: 1px solid var(--border-default, #30363d);
		border-left: 3px solid;
	}

	.column-title {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 4px;
	}

	.stage-name {
		font-weight: 600;
		color: #ffffff;
		font-size: 0.9rem;
	}

	.stage-count {
		padding: 2px 8px;
		background: rgba(230, 184, 0, 0.15);
		border-radius: 12px;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--primary-400, #ffd11a);
	}

	.column-value {
		font-size: 1.1rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
	}

	.column-probability {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin-top: 4px;
	}

	.column-cards {
		flex: 1;
		overflow-y: auto;
		padding: 12px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.deal-card {
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		padding: 12px;
		cursor: grab;
		transition: all 0.2s;
		display: grid;
		grid-template-columns: 16px 1fr;
		gap: 8px;
	}

	.deal-card:hover {
		border-color: rgba(230, 184, 0, 0.5);
	}

	.deal-card.dragging {
		opacity: 0.5;
		cursor: grabbing;
	}

	.card-grip {
		color: var(--text-tertiary, #6e7681);
		cursor: grab;
	}

	.card-content {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.deal-name {
		font-weight: 600;
		color: #ffffff;
		font-size: 0.85rem;
		text-decoration: none;
	}

	.deal-name:hover {
		color: var(--primary-400, #ffd11a);
	}

	.deal-amount {
		font-size: 1rem;
		font-weight: 700;
		color: var(--success-emphasis, #3fb950);
	}

	.deal-contact {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.75rem;
		color: var(--text-secondary, #8b949e);
	}

	.deal-meta {
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
	}

	.meta-item {
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: 0.7rem;
		color: var(--text-tertiary, #6e7681);
	}

	.priority-badge {
		display: inline-block;
		padding: 2px 8px;
		border-radius: 4px;
		font-size: 0.65rem;
		font-weight: 600;
		text-transform: uppercase;
		width: fit-content;
	}

	.priority-badge.small {
		padding: 1px 6px;
		font-size: 0.6rem;
		margin-left: 8px;
	}

	.card-actions {
		grid-column: span 2;
		display: flex;
		gap: 4px;
		margin-top: 8px;
		padding-top: 8px;
		border-top: 1px solid var(--border-default, #30363d);
	}

	.action-btn {
		width: 28px;
		height: 28px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	.action-btn:hover {
		background: rgba(230, 184, 0, 0.1);
		color: var(--primary-400, #ffd11a);
		border-color: rgba(230, 184, 0, 0.3);
	}

	.action-btn.success:hover {
		background: rgba(63, 185, 80, 0.1);
		color: var(--success-emphasis, #3fb950);
		border-color: rgba(63, 185, 80, 0.3);
	}

	.action-btn.danger:hover {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		border-color: rgba(248, 81, 73, 0.3);
	}

	.empty-column {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 40px 20px;
		color: var(--text-tertiary, #6e7681);
		font-size: 0.85rem;
	}

	/* Table View */
	.table-container {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		overflow: hidden;
	}

	.data-table {
		width: 100%;
		border-collapse: collapse;
	}

	.data-table th {
		padding: 14px 16px;
		text-align: left;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		background: var(--bg-base, #0d1117);
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.data-table td {
		padding: 14px 16px;
		font-size: 0.875rem;
		color: var(--text-primary, #f0f6fc);
		border-bottom: 1px solid var(--border-muted, #21262d);
	}

	.data-table tbody tr:hover {
		background: rgba(230, 184, 0, 0.05);
	}

	.deal-link {
		display: flex;
		align-items: center;
		text-decoration: none;
	}

	.deal-title {
		font-weight: 600;
		color: #ffffff;
	}

	.deal-link:hover .deal-title {
		color: var(--primary-400, #ffd11a);
	}

	.contact-link {
		color: var(--info-emphasis, #58a6ff);
		text-decoration: none;
	}

	.contact-link:hover {
		text-decoration: underline;
	}

	.stage-badge {
		display: inline-block;
		padding: 4px 10px;
		border-radius: 20px;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.amount-cell {
		font-weight: 600;
		color: var(--success-emphasis, #3fb950);
	}

	.probability-bar {
		position: relative;
		width: 80px;
		height: 20px;
		background: var(--bg-base, #0d1117);
		border-radius: 10px;
		overflow: hidden;
	}

	.bar-fill {
		position: absolute;
		left: 0;
		top: 0;
		height: 100%;
		background: var(--primary-500);
		transition: width 0.3s;
	}

	.bar-text {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		font-size: 0.7rem;
		font-weight: 600;
		color: #ffffff;
	}

	.text-muted {
		color: var(--text-tertiary, #6e7681);
	}

	.action-buttons {
		display: flex;
		gap: 4px;
	}

	.btn-icon {
		width: 32px;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	.btn-icon:hover {
		background: rgba(230, 184, 0, 0.1);
		color: var(--primary-400, #ffd11a);
		border-color: rgba(230, 184, 0, 0.3);
	}

	.btn-icon.success:hover {
		background: rgba(63, 185, 80, 0.1);
		color: var(--success-emphasis, #3fb950);
		border-color: rgba(63, 185, 80, 0.3);
	}

	.btn-icon.danger:hover {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		border-color: rgba(248, 81, 73, 0.3);
	}

	.table-footer {
		padding: 16px;
		border-top: 1px solid var(--border-default, #30363d);
	}

	.results-count {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
	}

	/* States */
	.loading-state,
	.error-state,
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 60px 20px;
		text-align: center;
		color: var(--text-tertiary, #6e7681);
	}

	.empty-state :global(svg) {
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 16px;
	}

	.empty-state h3 {
		color: #ffffff;
		margin: 0 0 8px;
	}

	.empty-state p {
		margin: 0 0 20px;
	}

	.error-state :global(svg) {
		color: var(--error-emphasis, #f85149);
		margin-bottom: 16px;
	}

	.spinner {
		width: 40px;
		height: 40px;
		border: 3px solid rgba(230, 184, 0, 0.2);
		border-top-color: var(--primary-500);
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 16px;
	}

	/* Modal */
	.modal-overlay {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.7);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
		padding: 20px;
	}

	.modal {
		width: 100%;
		max-width: 480px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 16px;
		overflow: hidden;
	}

	.modal-header {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 20px;
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.modal-header.success {
		background: rgba(63, 185, 80, 0.1);
	}

	.modal-header.success :global(svg) {
		color: var(--success-emphasis, #3fb950);
	}

	.modal-header.danger {
		background: rgba(248, 81, 73, 0.1);
	}

	.modal-header.danger :global(svg) {
		color: var(--error-emphasis, #f85149);
	}

	.modal-header h3 {
		flex: 1;
		margin: 0;
		font-size: 1.1rem;
		color: #ffffff;
	}

	.modal-close {
		display: flex;
		padding: 8px;
		background: transparent;
		border: none;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
	}

	.modal-close:hover {
		color: #ffffff;
	}

	.modal-body {
		padding: 20px;
	}

	.deal-summary {
		padding: 16px;
		background: var(--bg-base, #0d1117);
		border-radius: 10px;
		margin-bottom: 20px;
	}

	.deal-summary .deal-name {
		margin: 0 0 4px;
		font-weight: 600;
		color: #ffffff;
	}

	.deal-summary .deal-value {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--success-emphasis, #3fb950);
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.form-group label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.form-group .required {
		color: var(--error-emphasis, #f85149);
	}

	.form-group textarea {
		padding: 12px;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		font-family: inherit;
		resize: vertical;
	}

	.form-group textarea:focus {
		outline: none;
		border-color: var(--primary-500);
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		padding: 20px;
		border-top: 1px solid var(--border-default, #30363d);
	}

	.modal .btn-secondary {
		padding: 10px 20px;
	}

	.btn-success {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 20px;
		background: var(--success-base, #2ea043);
		color: #ffffff;
		border: none;
		border-radius: 10px;
		font-weight: 600;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-success:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-danger {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 20px;
		background: var(--error-base, #da3633);
		color: #ffffff;
		border: none;
		border-radius: 10px;
		font-weight: 600;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-danger:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-spinner {
		width: 18px;
		height: 18px;
		border: 2px solid rgba(255, 255, 255, 0.3);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	/* Responsive */
	@media (max-width: 767.98px) {
		.admin-crm-deals {
			padding: 1rem;
		}

		.page-header h1 {
			font-size: 1.5rem;
		}

		.header-actions {
			flex-wrap: wrap;
		}

		.filters-bar {
			flex-direction: column;
		}

		.search-box {
			max-width: none;
		}

		.pipeline-stats {
			margin-left: 0;
			justify-content: center;
		}

		.kanban-board {
			min-height: 400px;
		}

		.kanban-column {
			flex: 0 0 280px;
		}
	}
</style>
