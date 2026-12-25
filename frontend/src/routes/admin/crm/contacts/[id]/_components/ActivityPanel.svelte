<script lang="ts">
	import IconActivity from '@tabler/icons-svelte-runes/icons/activity';
	import type { TimelineEvent } from './types';
	import { formatDateTime } from './helpers';

	interface Props {
		error: string;
		loading: boolean;
		meta: { current_page: number; total_pages: number; total: number } | null;
		onPage: (page: number) => void;
		onRefresh: () => void;
		timeline: TimelineEvent[];
	}

	let { timeline, error, loading, meta, onPage, onRefresh }: Props = $props();
</script>

<div class="activity-section">
	{#if loading}
		<p role="status">Loading activity…</p>
	{:else if error}
		<p role="alert">{error}</p>
		<button onclick={onRefresh}>Retry activity</button>
	{:else if timeline.length === 0}
		<div class="empty-state">
			<IconActivity size={48} />
			<h3>No recorded activity on this page</h3>
			<p>
				Coverage includes recorded contact links; unlinked address history and human email
				engagement are unavailable.
			</p>
		</div>
	{:else}
		<div class="timeline">
			{#each timeline as event (event.id)}
				<div class="timeline-item">
					<div class="timeline-dot"></div>
					<div class="timeline-content">
						<div class="timeline-header">
							<span class="timeline-title">{event.title}</span>
							<span class="timeline-time">{formatDateTime(event.occurred_at)}</span>
						</div>
						{#if event.description}
							<p class="timeline-description">{event.description}</p>
						{/if}
						{#if event.created_by}
							<span class="timeline-author">by {event.created_by.name}</span>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
	{#if meta && !error}
		<nav aria-label="activity pages">
			<button
				disabled={loading || meta.current_page <= 1}
				onclick={() => onPage(meta.current_page - 1)}
			>
				Previous
			</button><span>
				Page {meta.current_page} of {meta.total_pages}; {meta.total} records
			</span><button
				disabled={loading || meta.current_page >= meta.total_pages}
				onclick={() => onPage(meta.current_page + 1)}
			>
				Next
			</button>
		</nav>
	{/if}
</div>

<style>
	nav {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 1rem;
	}
	[role='alert'] {
		color: #fca5a5;
	}
	.activity-section {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 14px;
		padding: 20px;
	}

	.timeline {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.timeline-item {
		display: flex;
		gap: 16px;
		padding: 16px 0;
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.timeline-item:last-child {
		border-bottom: none;
	}

	.timeline-dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--primary-500);
		flex-shrink: 0;
		margin-top: 4px;
	}

	.timeline-content {
		flex: 1;
	}

	.timeline-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 12px;
		margin-bottom: 4px;
	}

	.timeline-title {
		font-weight: 600;
		color: #ffffff;
		font-size: 0.9rem;
	}

	.timeline-time {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		white-space: nowrap;
	}

	.timeline-description {
		margin: 0 0 4px;
		font-size: 0.85rem;
		color: var(--text-secondary, #8b949e);
	}

	.timeline-author {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 60px 20px;
		text-align: center;
	}

	.empty-state :global(svg) {
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 16px;
	}

	.empty-state h3 {
		margin: 0 0 8px;
		color: #ffffff;
		font-size: 1.1rem;
	}

	.empty-state p {
		margin: 0;
		color: var(--text-tertiary, #6e7681);
		font-size: 0.9rem;
	}
</style>
