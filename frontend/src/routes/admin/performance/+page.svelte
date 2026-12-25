<script lang="ts">
	import { onMount } from 'svelte';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import {
		IconGauge,
		IconServer,
		IconDatabase,
		IconRefresh,
		IconActivity,
		IconBolt,
		IconCheck,
		IconAlertTriangle,
		IconX,
		IconChartBar,
		IconClock,
		IconFlame
	} from '#lib/icons/index.js';
	import {
		bingSeoApi,
		type PerformanceDashboard,
		type CoreWebVitals,
		type OptimizationRecommendation
	} from '#lib/api/bing-seo.js';

	type VitalRatingColor = 'emerald' | 'yellow' | 'red' | 'slate';
	type PriorityColor = 'red' | 'orange' | 'yellow' | 'slate';

	// State
	let loading = $state(true);
	let loadError = $state('');
	let urlFilter = $state('');
	let deviceFilter = $state('all');
	let daysFilter = $state(28);
	let requestSequence = 0;
	let dashboard = $state<PerformanceDashboard | null>(null);
	let coreWebVitals = $state<CoreWebVitals | null>(null);
	let recommendations = $state<OptimizationRecommendation[]>([]);
	let warmingCaches = $state(false);

	// FIX-2026-04-26 (audit 08-analytics §P1-1): use `onMount` instead of
	// `$effect` for one-shot init. Matches the migration done in commit
	// 34a0bd070 across the analytics tree.
	onMount(() => {
		void loadData();
	});

	async function loadData(): Promise<void> {
		const sequence = ++requestSequence;
		loading = true;
		loadError = '';
		try {
			const filters = {
				url: urlFilter.trim() || undefined,
				device: deviceFilter,
				days: daysFilter
			};
			const [dashboardData, recommendationsData] = await Promise.all([
				bingSeoApi.getPerformanceDashboard(filters),
				bingSeoApi.getRecommendations(filters)
			]);
			if (sequence !== requestSequence) return;
			dashboard = dashboardData;
			recommendations = recommendationsData.recommendations;
			coreWebVitals = dashboardData.core_web_vitals;
		} catch (cause) {
			if (sequence === requestSequence)
				loadError =
					cause instanceof Error ? cause.message : 'Unable to load performance measurements';
		} finally {
			if (sequence === requestSequence) loading = false;
		}
	}

	async function handleWarmCaches(): Promise<void> {
		warmingCaches = true;
		try {
			const result = await bingSeoApi.warmCaches();
			if (result.success)
				toastStore.success(
					`Warmed ${result.total} cached responses across ${result.rooms} rooms and ${result.plans} plan pages.`
				);
			else toastStore.error(`Warmed ${result.total} responses; ${result.errors.join('; ')}`);
			await loadData();
		} catch (err) {
			toastStore.error(err instanceof Error ? err.message : 'Failed to warm caches');
		} finally {
			warmingCaches = false;
		}
	}

	function getVitalRating(rating: string | null | undefined): {
		color: VitalRatingColor;
		icon: typeof IconCheck;
		label: string;
	} {
		switch (rating) {
			case 'good':
				return { color: 'emerald', icon: IconCheck, label: 'Good' };
			case 'needs_improvement':
				return { color: 'yellow', icon: IconAlertTriangle, label: 'Needs Work' };
			case 'poor':
				return { color: 'red', icon: IconX, label: 'Poor' };
			default:
				return { color: 'slate', icon: IconClock, label: 'N/A' };
		}
	}

	// FIX-2026-04-26 (audit 08-analytics §P1-6): pre-compute rating once per
	// vital instead of inline `{@const}` inside dead `{#if true}` wrappers.
	const lcpRating = $derived(getVitalRating(coreWebVitals?.lcp_rating));
	const fidRating = $derived(getVitalRating(coreWebVitals?.fid_rating));
	const clsRating = $derived(getVitalRating(coreWebVitals?.cls_rating));
	const inpRating = $derived(getVitalRating(coreWebVitals?.inp_rating));

	function getVitalRatingClasses(color: VitalRatingColor): string[] {
		return ['vital-rating', `vital-rating--${color}`];
	}

	function formatMs(ms: number | null | undefined): string {
		if (ms == null) return 'Unavailable';
		if (ms < 1000) return `${ms.toFixed(0)}ms`;
		return `${(ms / 1000).toFixed(2)}s`;
	}

	function formatPercent(value: number | null | undefined): string {
		if (value == null) return 'Unavailable';
		return `${value.toFixed(1)}%`;
	}

	function getPriorityColor(priority: string): PriorityColor {
		switch (priority) {
			case 'critical':
				return 'red';
			case 'high':
				return 'orange';
			case 'medium':
				return 'yellow';
			default:
				return 'slate';
		}
	}

	function getRecommendationPriorityClasses(priority: string): string[] {
		return ['rec-priority', `rec-priority--${getPriorityColor(priority)}`];
	}
</script>

<div class="admin-performance">
	<div class="admin-page-container">
		<!-- Header -->
		<div class="page-header">
			<div class="header-content">
				<div class="header-title">
					<div class="title-icon">
						<IconGauge size={28} />
					</div>
					<div>
						<h1>Performance Dashboard</h1>
						<p class="subtitle">Monitor and optimize your website performance</p>
					</div>
				</div>

				<div class="header-actions">
					<button class="btn-secondary" onclick={() => void loadData()}>
						<IconRefresh size={18} />
						Refresh
					</button>
					<button class="btn-primary" onclick={handleWarmCaches} disabled={warmingCaches}>
						{#if warmingCaches}
							Warming...
						{:else}
							<IconFlame size={18} />
							Warm Caches
						{/if}
					</button>
				</div>
			</div>
		</div>

		<form
			class="header-actions"
			onsubmit={(event) => {
				event.preventDefault();
				void loadData();
			}}
		>
			<label>
				Page URL <input type="url" bind:value={urlFilter} placeholder="All observed pages" />
			</label>
			<label>
				Device
				<select bind:value={deviceFilter}>
					<option value="all">All devices</option>
					<option value="desktop">Desktop</option>
					<option value="mobile">Mobile</option>
					<option value="unknown">Unknown</option>
				</select>
			</label>
			<label>
				Window
				<select bind:value={daysFilter}>
					<option value={7}>7 days</option>
					<option value={28}>28 days</option>
					<option value={90}>90 days</option>
				</select>
			</label>
			<button class="btn-secondary" type="submit" disabled={loading}>Apply filters</button>
		</form>
		{#if loading}
			<div class="loading-grid">
				{#each [1, 2, 3, 4] as _, i (i)}
					<div class="skeleton skeleton-metric"></div>
				{/each}
			</div>
		{:else if loadError}
			<p role="alert">{loadError}</p>
			<button class="btn-secondary" onclick={() => void loadData()}>Retry measurements</button>
		{:else}
			<!-- Core Web Vitals -->
			<div class="section">
				<h2 class="section-title">
					<IconBolt size={20} />
					Core Web Vitals
				</h2>
				<p class="section-description">
					First-party browser observations at the 75th percentile over the selected window. Missing
					measurements remain unavailable; these are not external field-data scores.
				</p>

				<!-- FIX-2026-04-26 (audit 08-analytics §P1-6): the four `{#if true}`
				     wrappers around `{@const}` declarations were dead syntax — left
				     over from a copy-paste pattern. Lifted into top-level `$derived`
				     above so each card reads its rating directly without the wrapper. -->
				<div class="vitals-grid">
					<div class="vital-card">
						<div class="vital-header">
							<span class="vital-name">LCP</span><span>
								{coreWebVitals?.sample_counts.LCP ?? 0} samples
							</span>
							<span class="vital-label">Largest Contentful Paint</span>
						</div>
						<div class="vital-value">{formatMs(coreWebVitals?.lcp)}</div>
						<div class={getVitalRatingClasses(lcpRating.color)}>
							<lcpRating.icon size={16} />
							{lcpRating.label}
						</div>
						<div class="vital-target">Target: &lt; 2.5s</div>
					</div>

					<div class="vital-card">
						<div class="vital-header">
							<span class="vital-name">FID</span><span>
								{coreWebVitals?.sample_counts.FID ?? 0} samples
							</span>
							<span class="vital-label">First Input Delay (legacy)</span>
						</div>
						<div class="vital-value">{formatMs(coreWebVitals?.fid)}</div>
						<div class={getVitalRatingClasses(fidRating.color)}>
							<fidRating.icon size={16} />
							{fidRating.label}
						</div>
						<div class="vital-target">Target: &lt; 100ms</div>
					</div>

					<div class="vital-card">
						<div class="vital-header">
							<span class="vital-name">CLS</span><span>
								{coreWebVitals?.sample_counts.CLS ?? 0} samples
							</span>
							<span class="vital-label">Cumulative Layout Shift</span>
						</div>
						<div class="vital-value">{coreWebVitals?.cls?.toFixed(3) ?? 'Unavailable'}</div>
						<div class={getVitalRatingClasses(clsRating.color)}>
							<clsRating.icon size={16} />
							{clsRating.label}
						</div>
						<div class="vital-target">Target: &lt; 0.1</div>
					</div>

					<div class="vital-card">
						<div class="vital-header">
							<span class="vital-name">INP</span><span>
								{coreWebVitals?.sample_counts.INP ?? 0} samples
							</span>
							<span class="vital-label">Interaction to Next Paint</span>
						</div>
						<div class="vital-value">{formatMs(coreWebVitals?.inp)}</div>
						<div class={getVitalRatingClasses(inpRating.color)}>
							<inpRating.icon size={16} />
							{inpRating.label}
						</div>
						<div class="vital-target">Target: &lt; 200ms</div>
					</div>
				</div>
			</div>

			<!-- Server Metrics -->
			<div class="metrics-grid">
				<div class="metric-card">
					<div class="metric-header">
						<div class="metric-icon server">
							<IconServer size={24} />
						</div>
						<h3>Server</h3>
						<p>Host sample: {dashboard?.server.status ?? 'Unavailable'}</p>
					</div>
					<div class="metric-content">
						<div class="metric-row">
							<span>CPU Usage</span>
							<div class="metric-bar-container">
								<div
									class={[
										'metric-bar',
										{
											warning: (dashboard?.server?.cpu_usage || 0) > 70,
											danger: (dashboard?.server?.cpu_usage || 0) > 90
										}
									]}
									style:width={`${dashboard?.server?.cpu_usage || 0}%`}
								></div>
							</div>
							<span class="metric-value">{formatPercent(dashboard?.server?.cpu_usage)}</span>
						</div>
						<div class="metric-row">
							<span>Memory</span>
							<div class="metric-bar-container">
								<div
									class={[
										'metric-bar',
										{
											warning: (dashboard?.server?.memory_usage || 0) > 70,
											danger: (dashboard?.server?.memory_usage || 0) > 90
										}
									]}
									style:width={`${dashboard?.server?.memory_usage || 0}%`}
								></div>
							</div>
							<span class="metric-value">{formatPercent(dashboard?.server?.memory_usage)}</span>
						</div>
						<div class="metric-row">
							<span>Disk</span>
							<div class="metric-bar-container">
								<div
									class={[
										'metric-bar',
										{
											warning: (dashboard?.server?.disk_usage || 0) > 70,
											danger: (dashboard?.server?.disk_usage || 0) > 90
										}
									]}
									style:width={`${dashboard?.server?.disk_usage || 0}%`}
								></div>
							</div>
							<span class="metric-value">{formatPercent(dashboard?.server?.disk_usage)}</span>
						</div>
						<div class="metric-row">
							<span>Uptime</span>
							<span class="metric-value">{dashboard?.server?.uptime || '-'}</span>
						</div>
					</div>
				</div>

				<div class="metric-card">
					<div class="metric-header">
						<div class="metric-icon database">
							<IconDatabase size={24} />
						</div>
						<h3>Database</h3>
					</div>
					<div class="metric-content">
						{#if dashboard?.database.query_statistics_requirement}
							<p>
								{dashboard.database.query_statistics_requirement}
							</p>
						{/if}
						<div class="metric-stat">
							<span class="stat-value">
								{dashboard?.database?.query_count?.toLocaleString() ?? 'Unavailable'}
							</span>
							<span class="stat-label">Recorded Statement Calls</span>
						</div>
						<div class="metric-stat">
							<span class="stat-value">{dashboard?.database?.slow_queries ?? 'Unavailable'}</span>
							<span class="stat-label">Calls in Statements Averaging ≥100ms</span>
						</div>
						<div class="metric-stat">
							<span class="stat-value">
								{dashboard?.database?.connection_pool ?? 'Unavailable'}
							</span>
							<span class="stat-label">Connection Pool</span>
						</div>
						<div class="metric-stat">
							<span class="stat-value">{formatMs(dashboard?.database?.avg_query_time)}</span>
							<span class="stat-label">Mean Statement Execution</span>
						</div>
					</div>
				</div>

				<div class="metric-card">
					<div class="metric-header">
						<div class="metric-icon cache">
							<IconActivity size={24} />
						</div>
						<h3>Cache</h3>
						<p>API process counters and live serialized data.</p>
					</div>
					<div class="metric-content">
						<div class="metric-row">
							<span>Hit Rate</span>
							<div class="metric-bar-container">
								<div
									class="metric-bar success"
									style:width={`${dashboard?.cache?.hit_rate || 0}%`}
								></div>
							</div>
							<span class="metric-value">{formatPercent(dashboard?.cache?.hit_rate)}</span>
						</div>
						<div class="metric-stat">
							<span class="stat-value">{dashboard?.cache?.memory_used || '-'}</span>
							<span class="stat-label">Serialized Cache Data</span>
						</div>
						<div class="metric-stat">
							<span class="stat-value">{dashboard?.cache?.keys_count?.toLocaleString() || 0}</span>
							<span class="stat-label">Live L1 Cached Keys</span>
						</div>
						<div class="metric-stat">
							<span class="stat-value">{dashboard?.cache?.evictions?.toLocaleString() || 0}</span>
							<span class="stat-label">Evictions</span>
						</div>
					</div>
				</div>
			</div>

			<!-- Recommendations -->
			<div class="section">
				<h2 class="section-title">
					<IconChartBar size={20} />
					Optimization Recommendations
				</h2>

				{#if recommendations.length === 0}
					<div class="empty-state">
						<IconCheck size={48} stroke={1} />
						<h3>No suggestions from recorded observations</h3>
						<p>Unmeasured metrics remain unavailable. Recommendations use only recorded samples.</p>
					</div>
				{:else}
					<div class="recommendations-list">
						{#each recommendations as rec (rec.title)}
							<div class="recommendation-card">
								<div class={getRecommendationPriorityClasses(rec.priority)}>
									{rec.priority}
								</div>
								<div class="rec-content">
									<div class="rec-header">
										<h4>{rec.title}</h4>
										<span class="rec-category">{rec.category}</span>
									</div>
									<p class="rec-description">{rec.description}</p>
									<div class="rec-details">
										<div class="rec-impact">
											<strong>Impact:</strong>
											{rec.impact}
										</div>
										{#if rec.implementation}
											<div class="rec-implementation">
												<strong>How to fix:</strong>
												{rec.implementation}
											</div>
										{/if}
									</div>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
	<!-- End admin-page-container -->
</div>

<style>
	.admin-performance {
		padding: 2rem;
		max-width: 1400px;
		margin: 0 auto;
	}

	.page-header {
		margin-bottom: 2rem;
	}

	.header-content {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.header-title {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.title-icon {
		width: 56px;
		height: 56px;
		background: var(--primary-500, #e6b800);
		border-radius: 16px;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--bg-base, #0d1117);
	}

	.header-title h1 {
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.subtitle {
		color: var(--text-tertiary, #6e7681);
		margin: 0.25rem 0 0;
	}

	.header-actions {
		display: flex;
		gap: 0.75rem;
	}

	/* Sections */
	.section {
		margin-bottom: 2rem;
	}

	.section-title {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.5rem;
	}

	.section-description {
		color: var(--text-tertiary, #6e7681);
		margin: 0 0 1.5rem;
	}

	/* Vitals Grid */
	.vitals-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1rem;
	}

	.vital-card {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 16px;
		padding: 1.5rem;
		text-align: center;
	}

	.vital-header {
		margin-bottom: 1rem;
	}

	.vital-name {
		display: block;
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
	}

	.vital-label {
		display: block;
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin-top: 0.25rem;
	}

	.vital-value {
		font-size: 2rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.75rem;
	}

	.vital-rating {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.375rem 0.75rem;
		border-radius: 9999px;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.vital-rating--emerald {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}

	.vital-rating--yellow {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}

	.vital-rating--red {
		background: rgba(248, 81, 73, 0.15);
		color: var(--error-emphasis, #f85149);
	}

	.vital-rating--slate {
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
	}

	.vital-target {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin-top: 0.75rem;
	}

	/* Metrics Grid */
	.metrics-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.5rem;
		margin-bottom: 2rem;
	}

	.metric-card {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 16px;
		padding: 1.5rem;
	}

	.metric-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 1.5rem;
	}

	.metric-icon {
		width: 44px;
		height: 44px;
		border-radius: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.metric-icon.server {
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-400);
	}
	.metric-icon.database {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}
	.metric-icon.cache {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}

	.metric-header h3 {
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.metric-content {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.metric-row {
		display: grid;
		grid-template-columns: 80px 1fr 60px;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.875rem;
		color: var(--text-secondary, #8b949e);
	}

	.metric-bar-container {
		height: 8px;
		background: var(--bg-hover, #252b33);
		border-radius: 4px;
		overflow: hidden;
	}

	.metric-bar {
		height: 100%;
		background: var(--primary-500);
		border-radius: 4px;
		transition: width 0.3s;
	}

	.metric-bar.success {
		background: var(--success-base, #2ea043);
	}

	.metric-bar.warning {
		background: var(--warning-emphasis, #d29922);
	}

	.metric-bar.danger {
		background: var(--error-base, #da3633);
	}

	.metric-value {
		text-align: right;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.metric-stat {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.metric-stat .stat-value {
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
	}

	.metric-stat .stat-label {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
	}

	/* Recommendations */
	.recommendations-list {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.recommendation-card {
		display: flex;
		gap: 1rem;
		padding: 1.5rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 16px;
	}

	.rec-priority {
		padding: 0.25rem 0.75rem;
		border-radius: 6px;
		font-size: 0.6875rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		height: fit-content;
	}

	.rec-priority--red {
		background: rgba(248, 81, 73, 0.15);
		color: var(--error-emphasis, #f85149);
	}

	.rec-priority--orange {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}

	.rec-priority--yellow {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}

	.rec-priority--slate {
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
	}

	.rec-content {
		flex: 1;
	}

	.rec-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.5rem;
	}

	.rec-header h4 {
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.rec-category {
		font-size: 0.6875rem;
		padding: 0.125rem 0.5rem;
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
		border-radius: 4px;
	}

	.rec-description {
		color: var(--text-secondary, #8b949e);
		font-size: 0.875rem;
		margin: 0 0 0.75rem;
	}

	.rec-details {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		font-size: 0.8125rem;
		color: var(--text-tertiary, #6e7681);
	}

	.rec-details strong {
		color: var(--text-secondary, #8b949e);
	}

	/* Empty State */
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		color: var(--text-tertiary, #6e7681);
		text-align: center;
		background: rgba(30, 41, 59, 0.3);
		border-radius: 16px;
		border: 2px dashed var(--border-default, #30363d);
	}

	.empty-state h3 {
		color: var(--text-primary, #f0f6fc);
		margin: 1rem 0 0.5rem;
	}

	.empty-state p {
		margin: 0;
	}

	/* Loading */
	.loading-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.skeleton {
		background: linear-gradient(
			90deg,
			var(--bg-surface, #1c2128) 25%,
			var(--bg-hover, #252b33) 50%,
			var(--bg-surface, #1c2128) 75%
		);
		background-size: 200% 100%;
		animation: shimmer 1.5s infinite;
		border-radius: 16px;
	}

	.skeleton-metric {
		height: 180px;
	}

	@keyframes shimmer {
		0% {
			background-position: 200% 0;
		}
		100% {
			background-position: -200% 0;
		}
	}

	/* Buttons */
	.btn-primary,
	.btn-secondary {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1.25rem;
		border-radius: 10px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
		border: none;
		font-size: 0.875rem;
	}

	.btn-primary {
		background: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
	}

	.btn-secondary {
		background: var(--bg-surface, #1c2128);
		color: var(--text-secondary, #8b949e);
		border: 1px solid var(--border-default, #30363d);
	}

	.btn-primary:disabled,
	.btn-secondary:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	@media (max-width: 1023.98px) {
		.vitals-grid {
			grid-template-columns: repeat(2, 1fr);
		}

		.metrics-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 767.98px) {
		.header-content {
			flex-direction: column;
			gap: 1rem;
			align-items: flex-start;
		}

		.loading-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
