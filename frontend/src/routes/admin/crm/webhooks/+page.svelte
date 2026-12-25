<!--
	/admin/crm/webhooks - Webhook Management
	Apple Principal Engineer ICT 7 Grade - January 2026

	Features:
	- Webhook CRUD with event subscriptions
	- Test webhook functionality
	- Toggle webhook status inline
	- Trigger/failure count tracking
	- Event badges display
	- Toast notifications for all actions
	- Status filter (all/active/inactive)
	- Full Svelte 5 rune-based reactivity
	- WCAG 2.1 AA accessibility compliance
-->

<script lang="ts">
	import { onMount } from 'svelte';
	import IconWebhook from '@tabler/icons-svelte-runes/icons/webhook';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconEdit from '@tabler/icons-svelte-runes/icons/edit';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import IconPlayerPlay from '@tabler/icons-svelte-runes/icons/player-play';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import IconActivity from '@tabler/icons-svelte-runes/icons/activity';
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconToggleLeft from '@tabler/icons-svelte-runes/icons/toggle-left';
	import IconToggleRight from '@tabler/icons-svelte-runes/icons/toggle-right';
	import { crmAPI } from '#lib/api/crm.js';
	import type { Webhook } from '#lib/crm/types.js';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';

	// STATE MANAGEMENT - Svelte 5 Runes

	let webhooks = $state<Webhook[]>([]);
	let isLoading = $state(true);
	let error = $state('');
	let searchQuery = $state('');
	let statusFilter = $state<'all' | 'active' | 'inactive'>('all');
	let testingWebhook = $state<string | null>(null);
	let togglingWebhook = $state<string | null>(null);

	// Delete confirmation modal state
	let showDeleteModal = $state(false);
	let pendingDeleteWebhook = $state<{ id: string; name: string } | null>(null);

	// Toast notifications state
	let toasts = $state<Array<{ id: string; type: 'success' | 'error' | 'info'; message: string }>>(
		[]
	);

	// DERIVED STATE

	let stats = $state({ total: 0, active: 0, totalTriggers: 0, totalFailures: 0 });
	let currentPage = $state(1);
	let totalPages = $state(1);
	let requestSequence = 0;
	let filteredWebhooks = $derived(webhooks);
	function filterChanged() {
		currentPage = 1;
		void loadWebhooks();
	}

	// API FUNCTIONS

	async function loadWebhooks() {
		const sequence = ++requestSequence;
		isLoading = true;
		error = '';

		try {
			const response = await crmAPI.getWebhooks({
				page: currentPage,
				per_page: 25,
				search: searchQuery || undefined,
				status: statusFilter
			});
			if (sequence !== requestSequence) return;
			stats = response.stats;
			totalPages = response.meta?.total_pages ?? 1;
			webhooks = response.data || [];
		} catch (err) {
			if (sequence !== requestSequence) return;
			error = err instanceof Error ? err.message : 'Failed to load webhooks';
			showToast('error', error);
		} finally {
			if (sequence === requestSequence) isLoading = false;
		}
	}

	function deleteWebhook(id: string, name: string) {
		pendingDeleteWebhook = { id, name };
		showDeleteModal = true;
	}

	async function confirmDeleteWebhook() {
		if (!pendingDeleteWebhook) return;
		showDeleteModal = false;
		const { id, name } = pendingDeleteWebhook;
		pendingDeleteWebhook = null;

		try {
			await crmAPI.deleteWebhook(id);
			showToast('success', `Webhook "${name}" deleted successfully`);
			await loadWebhooks();
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to delete webhook';
			showToast('error', message);
		}
	}

	async function toggleWebhookStatus(webhook: Webhook) {
		togglingWebhook = webhook.id;
		try {
			await crmAPI.updateWebhook(webhook.id, {
				is_active: !webhook.is_active
			});
			const action = webhook.is_active ? 'deactivated' : 'activated';
			showToast('success', `Webhook "${webhook.name}" ${action}`);
			await loadWebhooks();
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to update webhook';
			showToast('error', message);
		} finally {
			togglingWebhook = null;
		}
	}

	async function testWebhook(webhook: Webhook) {
		testingWebhook = webhook.id;
		try {
			const result = await crmAPI.testWebhook(webhook.id);
			showToast(
				'info',
				`Test queued. View delivery history for its actual response (${result.delivery_id}).`
			);
			// Refresh to update trigger count
			await loadWebhooks();
		} catch (err) {
			showToast('error', err instanceof Error ? err.message : 'Failed to test webhook');
		} finally {
			testingWebhook = null;
		}
	}

	// TOAST NOTIFICATIONS

	function showToast(type: 'success' | 'error' | 'info', message: string) {
		const id = crypto.randomUUID();
		toasts = [...toasts, { id, type, message }];
		setTimeout(() => {
			toasts = toasts.filter((t) => t.id !== id);
		}, 5000);
	}

	function dismissToast(id: string) {
		toasts = toasts.filter((t) => t.id !== id);
	}

	// UTILITY FUNCTIONS

	function formatDate(dateString: string): string {
		return new Date(dateString).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatNumber(num: number): string {
		return num.toLocaleString();
	}

	function getWebhookEvents(webhook: Webhook): Webhook['events'] {
		return Array.isArray(webhook.events) ? webhook.events : [];
	}

	// LIFECYCLE

	onMount(() => {
		void loadWebhooks();
	});
</script>

<div class="admin-crm-webhooks">
	<div class="admin-page-container">
		<!-- Header -->
		<header class="page-header">
			<h1>Webhooks</h1>
			<p class="subtitle">Send real-time notifications to external services</p>
			<div class="header-actions">
				<button class="btn-refresh" onclick={() => void loadWebhooks()} disabled={isLoading}>
					<IconRefresh size={18} class={isLoading ? 'spinning' : ''} />
				</button>
				<a href="/admin/crm/webhooks/new" class="btn-primary">
					<IconPlus size={18} />
					New Webhook
				</a>
			</div>
		</header>
	</div>

	<!-- Stats Cards -->
	<div class="stats-grid">
		<div class="stat-card">
			<div class="stat-icon blue">
				<IconWebhook size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{stats.total}</span>
				<span class="stat-label">Total Webhooks</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon green">
				<IconCheck size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{stats.active}</span>
				<span class="stat-label">Active</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon gold">
				<IconActivity size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.totalTriggers)}</span>
				<span class="stat-label">Total Triggers</span>
			</div>
		</div>
		<div class="stat-card">
			<div class="stat-icon red">
				<IconAlertTriangle size={24} />
			</div>
			<div class="stat-content">
				<span class="stat-value">{formatNumber(stats.totalFailures)}</span>
				<span class="stat-label">Failures</span>
			</div>
		</div>
	</div>

	<!-- Filters Bar -->
	<div class="filters-bar">
		<div class="search-box">
			<IconSearch size={18} />
			<input
				autocomplete="off"
				id="page-searchquery"
				name="page-searchquery"
				type="text"
				placeholder="Search webhooks..."
				bind:value={searchQuery}
				onchange={filterChanged}
				aria-label="Search webhooks"
			/>
			{#if searchQuery}
				<button
					class="search-clear"
					onclick={() => {
						searchQuery = '';
						filterChanged();
					}}
					aria-label="Clear search"
				>
					<IconX size={16} />
				</button>
			{/if}
		</div>
		<div class="status-filter">
			<button
				class={['filter-btn', { active: statusFilter === 'all' }]}
				onclick={() => {
					statusFilter = 'all';
					filterChanged();
				}}
			>
				All ({stats.total})
			</button>
			<button
				class={['filter-btn', { active: statusFilter === 'active' }]}
				onclick={() => {
					statusFilter = 'active';
					filterChanged();
				}}
			>
				<IconCheck size={14} />
				Active ({stats.active})
			</button>
			<button
				class={['filter-btn', { active: statusFilter === 'inactive' }]}
				onclick={() => {
					statusFilter = 'inactive';
					filterChanged();
				}}
			>
				<IconX size={14} />
				Inactive ({stats.total - stats.active})
			</button>
		</div>
	</div>

	<!-- Webhooks List -->
	{#if isLoading}
		<div class="loading-state">
			<div class="spinner"></div>
			<p>Loading webhooks...</p>
		</div>
	{:else if error}
		<div class="error-state">
			<p>{error}</p>
			<button onclick={() => void loadWebhooks()}>Try Again</button>
		</div>
	{:else if filteredWebhooks.length === 0}
		<div class="empty-state">
			<IconWebhook size={48} />
			<h3>No webhooks configured</h3>
			<p>Create webhooks to send real-time notifications to external services</p>
			<a href="/admin/crm/webhooks/new" class="btn-primary">
				<IconPlus size={18} />
				Create Webhook
			</a>
		</div>
	{:else}
		<div class="webhooks-list" role="list" aria-label="Webhooks">
			{#each filteredWebhooks as webhook (webhook.id)}
				<article class="webhook-card" role="listitem" data-webhook-id={webhook.id}>
					<div class="webhook-header">
						<button
							class={['webhook-toggle', { active: webhook.is_active }]}
							onclick={() => toggleWebhookStatus(webhook)}
							disabled={togglingWebhook === webhook.id}
							aria-label={
								webhook.is_active ? `Deactivate ${webhook.name}` : `Activate ${webhook.name}`
							}
							title={webhook.is_active ? 'Click to deactivate' : 'Click to activate'}
						>
							{#if togglingWebhook === webhook.id}
								<IconRefresh size={16} class="spinning" />
							{:else if webhook.is_active}
								<IconToggleRight size={20} />
							{:else}
								<IconToggleLeft size={20} />
							{/if}
							<span>{webhook.is_active ? 'Active' : 'Inactive'}</span>
						</button>
						<div class="webhook-info">
							<h3 class="webhook-name">{webhook.name}</h3>
							<p class="webhook-url">{webhook.url}</p>
						</div>
					</div>
					<div class="webhook-events">
						{const webhookEvents = $derived(getWebhookEvents(webhook))}
						<span class="events-label">Events:</span>
						<div class="events-list">
							{#each webhookEvents.slice(0, 3) as event (event)}
								<span class="event-badge">{event.replace(/_/g, ' ')}</span>
							{/each}
							{#if webhookEvents.length > 3}
								<span class="event-more">+{webhookEvents.length - 3} more</span>
							{/if}
						</div>
					</div>
					<div class="webhook-stats">
						<div class="stat-item">
							<span class="stat-number">{formatNumber(webhook.trigger_count)}</span>
							<span class="stat-text">triggers</span>
						</div>
						<div class="stat-item">
							<span class="stat-number failure">{formatNumber(webhook.failure_count)}</span>
							<span class="stat-text">failures</span>
						</div>
						{#if webhook.last_triggered_at}
							<div class="stat-item">
								<span class="stat-text">
									Last triggered: {formatDate(webhook.last_triggered_at)}
								</span>
							</div>
						{/if}
					</div>
					<div class="webhook-actions">
						<button
							class="btn-icon"
							title="Test Webhook"
							onclick={() => testWebhook(webhook)}
							disabled={testingWebhook === webhook.id || !webhook.is_active}
							aria-label={`Test ${webhook.name}`}
						>
							{#if testingWebhook === webhook.id}
								<IconRefresh size={16} class="spinning" />
							{:else}
								<IconPlayerPlay size={16} />
							{/if}
						</button>
						<a
							href="/admin/crm/webhooks/{webhook.id}/logs"
							class="btn-icon"
							title="View Logs"
							aria-label={`View logs for ${webhook.name}`}
						>
							<IconActivity size={16} />
						</a>
						<a
							href="/admin/crm/webhooks/{webhook.id}/edit"
							class="btn-icon"
							title="Edit"
							aria-label={`Edit ${webhook.name}`}
						>
							<IconEdit size={16} />
						</a>
						<button
							class="btn-icon danger"
							title="Delete"
							onclick={() => deleteWebhook(webhook.id, webhook.name)}
							aria-label={`Delete ${webhook.name}`}
						>
							<IconTrash size={16} />
						</button>
					</div>
				</article>
			{/each}
		</div>
	{/if}
	<nav aria-label="Webhook pages" class="webhook-actions">
		<button
			class="btn-primary"
			disabled={isLoading || currentPage <= 1}
			onclick={() => {
				currentPage--;
				void loadWebhooks();
			}}
		>
			Previous
		</button>
		<span>Page {currentPage} of {totalPages}</span>
		<button
			class="btn-primary"
			disabled={isLoading || currentPage >= totalPages}
			onclick={() => {
				currentPage++;
				void loadWebhooks();
			}}
		>
			Next
		</button>
	</nav>
</div>

<!-- Toast Notifications -->
{#if toasts.length > 0}
	<div class="toast-container" role="region" aria-label="Notifications">
		{#each toasts as toast (toast.id)}
			<div class={['toast', `toast-${toast.type}`]} role="alert" aria-live="polite">
				<div class="toast-icon">
					{#if toast.type === 'success'}
						<IconCheck size={18} />
					{:else if toast.type === 'error'}
						<IconAlertCircle size={18} />
					{:else}
						<IconWebhook size={18} />
					{/if}
				</div>
				<span class="toast-message">{toast.message}</span>
				<button
					class="toast-dismiss"
					onclick={() => dismissToast(toast.id)}
					aria-label="Dismiss notification"
				>
					<IconX size={16} />
				</button>
			</div>
		{/each}
	</div>
{/if}

<ConfirmationModal
	isOpen={showDeleteModal}
	title="Delete Webhook"
	message={
		pendingDeleteWebhook
			? `Are you sure you want to delete the webhook "${pendingDeleteWebhook.name}"? This action cannot be undone.`
			: ''
	}
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteWebhook}
	onCancel={() => {
		showDeleteModal = false;
		pendingDeleteWebhook = null;
	}}
/>

<style>
	.page {
		max-width: 1400px;
		margin: 0 auto;
		padding: 2rem;
	}

	/* Header - Centered */
	.page-header {
		text-align: center;
		margin-bottom: 2rem;
	}

	.page-header h1 {
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.5rem 0;
	}

	.subtitle {
		color: var(--text-tertiary, #6e7681);
		font-size: 0.875rem;
		margin: 0 0 1rem 0;
	}

	.header-actions {
		display: flex;
		justify-content: center;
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
		color: var(--primary-500);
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

	@media (max-width: 1023.98px) {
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
	.stat-icon.gold {
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-500);
	}
	.stat-icon.red {
		background: rgba(248, 81, 73, 0.15);
		color: var(--error-emphasis, #f85149);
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
		align-items: center;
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
		transition: all 0.2s;
	}

	.search-box:focus-within {
		border-color: rgba(230, 184, 0, 0.4);
		box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
	}

	.search-box :global(svg) {
		color: var(--text-tertiary, #6e7681);
		flex-shrink: 0;
	}

	.search-box input {
		flex: 1;
		padding: 0.75rem 0;
		background: transparent;
		border: none;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		outline: none;
		min-width: 0;
	}

	.search-box input::placeholder {
		color: var(--text-tertiary, #6e7681);
	}

	.search-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		padding: 4px;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
		border-radius: 4px;
		transition: all 0.2s;
	}

	.search-clear:hover {
		color: var(--error-emphasis, #f85149);
		background: rgba(248, 113, 113, 0.1);
	}

	.status-filter {
		display: flex;
		gap: 0.5rem;
	}

	.filter-btn {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.5rem 0.875rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		font-size: 0.85rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.filter-btn:hover {
		background: rgba(230, 184, 0, 0.1);
		color: var(--primary-400, #ffd11a);
	}

	.filter-btn.active {
		background: rgba(230, 184, 0, 0.2);
		border-color: rgba(230, 184, 0, 0.4);
		color: var(--primary-400, #ffd11a);
	}

	.webhooks-list {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.webhook-card {
		background: var(--bg-base, #0d1117);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 14px;
		padding: 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.webhook-header {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
	}

	.webhook-toggle {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.35rem 0.75rem;
		border-radius: 9999px;
		font-size: 0.75rem;
		font-weight: 600;
		background: var(--bg-hover, #252b33);
		border: 1px solid transparent;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
	}

	.webhook-toggle:hover:not(:disabled) {
		background: var(--bg-hover, #252b33);
		border-color: var(--border-default, #30363d);
	}

	.webhook-toggle.active {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}

	.webhook-toggle.active:hover:not(:disabled) {
		background: rgba(248, 81, 73, 0.15);
		color: var(--error-emphasis, #f85149);
		border-color: rgba(248, 81, 73, 0.3);
	}

	.webhook-toggle:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.webhook-toggle :global(.spinning) {
		animation: spin 1s linear infinite;
	}

	.webhook-info {
		flex: 1;
	}

	.webhook-name {
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.25rem 0;
	}

	.webhook-url {
		font-size: 0.85rem;
		color: var(--text-tertiary, #6e7681);
		margin: 0;
		font-family: monospace;
		word-break: break-all;
	}

	.webhook-events {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.events-label {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
	}

	.events-list {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.event-badge {
		padding: 0.25rem 0.5rem;
		background: rgba(230, 184, 0, 0.1);
		border-radius: 4px;
		font-size: 0.7rem;
		color: var(--primary-500);
		text-transform: capitalize;
	}

	.event-more {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
	}

	.webhook-stats {
		display: flex;
		gap: 2rem;
		padding-top: 0.75rem;
		border-top: 1px solid rgba(230, 184, 0, 0.1);
	}

	.stat-item {
		display: flex;
		align-items: baseline;
		gap: 0.25rem;
	}

	.stat-number {
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.stat-number.failure {
		color: var(--error-emphasis, #f85149);
	}

	.stat-text {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
	}

	.webhook-actions {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
	}

	.btn-icon {
		width: 36px;
		height: 36px;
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
		color: var(--primary-500);
	}

	.btn-icon:disabled {
		opacity: 0.5;
		cursor: not-allowed;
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

	/* =====================================================
	   Toast Notifications
	   ===================================================== */
	.toast-container {
		position: fixed;
		bottom: 1.5rem;
		right: 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		z-index: 1100;
		max-width: 400px;
	}

	.toast {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 10px;
		box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
		animation: slideIn 0.3s ease-out;
	}

	@keyframes slideIn {
		from {
			transform: translateX(100%);
			opacity: 0;
		}
		to {
			transform: translateX(0);
			opacity: 1;
		}
	}

	.toast-success {
		border-color: rgba(63, 185, 80, 0.3);
	}

	.toast-success .toast-icon {
		color: var(--success-emphasis, #3fb950);
	}

	.toast-error {
		border-color: rgba(248, 81, 73, 0.3);
	}

	.toast-error .toast-icon {
		color: var(--error-emphasis, #f85149);
	}

	.toast-info .toast-icon {
		color: var(--info-emphasis, #58a6ff);
	}

	.toast-icon {
		flex-shrink: 0;
	}

	.toast-message {
		flex: 1;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
	}

	.toast-dismiss {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		background: transparent;
		border: none;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
		border-radius: 4px;
		transition: all 0.2s;
	}

	.toast-dismiss:hover {
		color: var(--error-emphasis, #f85149);
		background: rgba(248, 113, 113, 0.1);
	}

	/* =====================================================
	   Responsive
	   ===================================================== */
	@media (max-width: 767.98px) {
		.filters-bar {
			flex-direction: column;
			align-items: stretch;
		}

		.search-box {
			max-width: none;
		}

		.status-filter {
			flex-wrap: wrap;
		}

		.webhook-header {
			flex-direction: column;
			gap: 0.75rem;
		}

		.webhook-stats {
			flex-wrap: wrap;
			gap: 1rem;
		}

		.toast-container {
			left: 1rem;
			right: 1rem;
			max-width: none;
		}
	}
</style>
