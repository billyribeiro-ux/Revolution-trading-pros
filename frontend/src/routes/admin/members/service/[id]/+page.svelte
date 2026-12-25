<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto, afterNavigate } from '$app/navigation';
	import { serviceMembersStore, emailStore } from '#lib/stores/members.svelte.js';
	import {
		SERVICE_STATUSES,
		type ServiceStatus,
		type ServiceMemberRecord,
		type ServiceMemberFilters
	} from '#lib/api/member-statistics.js';
	// FIX-2026-04-26: replaced native alert() with toastStore.
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import {
		IconArrowLeft,
		IconUsers,
		IconUserCheck,
		IconAlertTriangle,
		IconCurrencyDollar,
		IconSearch,
		IconMail,
		IconChevronLeft,
		IconChevronRight,
		IconExternalLink,
		IconFilter,
		IconX,
		IconSend,
		IconCrown,
		IconChartBar
	} from '#lib/icons/index.js';

	let serviceId = $derived(Number(page.params.id));

	// Store state (local derived from getters)
	let service = $derived(serviceMembersStore.service);
	let stats = $derived(serviceMembersStore.stats);
	let members = $derived(serviceMembersStore.members);
	let pagination = $derived(serviceMembersStore.pagination);
	let loading = $derived(serviceMembersStore.loading);
	let emailPresetTemplates = $derived(emailStore.presetTemplates);

	// Local state
	let searchQuery = $state('');
	let statusFilter = $state<ServiceStatus | ''>('');
	let routeError = $state<string | null>(null);
	let selectedMembers = new SvelteSet<number>();
	let showEmailModal = $state(false);
	let emailSubject = $state('');
	let emailBody = $state('');

	onMount(() => {
		void emailStore.loadTemplates();
	});
	afterNavigate(() => {
		void loadFromUrl();
	});
	async function loadFromUrl() {
		routeError = null;
		selectedMembers.clear();
		try {
			if (!Number.isSafeInteger(serviceId) || serviceId <= 0)
				throw new Error('Invalid membership plan identifier');
			const query = page.url.searchParams;
			const status = query.get('status') || '';
			if (status && !SERVICE_STATUSES.some((value) => value === status))
				throw new Error('Invalid plan membership status');
			const currentPage = Number(query.get('page') || 1),
				perPage = Number(query.get('per_page') || 25);
			if (
				!Number.isSafeInteger(currentPage) ||
				currentPage < 1 ||
				currentPage > 10000 ||
				!Number.isSafeInteger(perPage) ||
				perPage < 1 ||
				perPage > 100
			)
				throw new Error('Invalid service member pagination');
			searchQuery = query.get('search') || '';
			statusFilter = SERVICE_STATUSES.find((value) => value === status) || '';
			await serviceMembersStore.loadServiceMembers(serviceId, {
				search: searchQuery,
				status: statusFilter,
				page: currentPage,
				per_page: perPage
			});
		} catch (error) {
			serviceMembersStore.reset();
			routeError = error instanceof Error ? error.message : 'Unable to load service members';
		}
	}
	async function navigateFilters(filters: ServiceMemberFilters) {
		const url = new URL(page.url.href);
		for (const [key, value] of Object.entries(filters))
			if (value === undefined || value === '') url.searchParams.delete(key);
			else url.searchParams.set(key, String(value));
		await goto(url, { reset: false });
	}
	async function handleSearch() {
		await navigateFilters({ search: searchQuery, status: statusFilter, page: 1 });
	}
	async function handleStatusFilter(status: ServiceStatus | '') {
		await navigateFilters({ search: searchQuery, status, page: 1 });
	}

	function toggleMemberSelection(id: number) {
		if (selectedMembers.has(id)) {
			selectedMembers.delete(id);
		} else {
			selectedMembers.add(id);
		}
	}

	function selectAllMembers() {
		if (selectedMembers.size === members.length) {
			selectedMembers.clear();
		} else {
			members.forEach((m) => selectedMembers.add(m.id));
		}
	}

	async function handleBulkEmail() {
		if (selectedMembers.size === 0) return;

		try {
			const result = await emailStore.sendBulkEmail({
				member_ids: Array.from(selectedMembers),
				subject: emailSubject,
				body: emailBody,
				personalize: true
			});
			// FIX-2026-04-26: replaced native alert() with toastStore.success.
			toastStore.success(result.message);
			showEmailModal = false;
			selectedMembers.clear();
		} catch (error) {
			toastStore.error(error instanceof Error ? error.message : 'Failed to send emails');
		}
	}

	function applyTemplate(template: { subject: string; body?: string }) {
		emailSubject = template.subject;
		emailBody = template.body || '';
	}

	function getStatusClass(status: string): string {
		switch (status) {
			case 'active':
				return 'status-active';
			case 'trial':
				return 'status-trial';
			case 'churned':
				return 'status-churned';
			case 'cancelled':
				return 'status-cancelled';
			case 'expired':
				return 'status-expired';
			default:
				return 'status-default';
		}
	}

	function formatCurrency(amount: number | null | undefined): string {
		if (typeof amount !== 'number' || !Number.isFinite(amount)) return 'Unavailable';
		return new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency: 'USD',
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		}).format(amount);
	}

	function formatDate(dateString: string | null): string {
		if (dateString === null) return 'Date unavailable';
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	function getMemberInitials(member: ServiceMemberRecord): string {
		if (member.first_name && member.last_name) {
			return `${member.first_name[0]}${member.last_name[0]}`.toUpperCase();
		}
		return member.name?.slice(0, 2).toUpperCase() || 'U';
	}
</script>

<div class="service-members-page">
	<!-- Header -->
	<div class="page-header">
		<button class="back-btn" onclick={() => void goto('/admin/members')}>
			<IconArrowLeft size={20} />
			Back to Members
		</button>

		<div class="header-content">
			<div class="header-title">
				<div class="title-icon">
					<IconChartBar size={28} />
				</div>
				<div>
					<h1>{service?.name || (loading ? 'Loading…' : 'Membership plan')}</h1>
					<p class="service-type">{service ? 'Membership plan · plan-local cohorts' : ''}</p>
				</div>
			</div>
			{#if selectedMembers.size > 0}
				<button class="btn-email" onclick={() => (showEmailModal = true)}>
					<IconMail size={18} />
					Email ({selectedMembers.size})
				</button>
			{/if}
		</div>
	</div>

	<!-- Stats -->
	{#if stats}
		<div class="stats-grid">
			<div class="stat-card">
				<div class="stat-icon purple"><IconUsers size={24} /></div>
				<div class="stat-value">{stats.total_members}</div>
				<div class="stat-label">Total Members</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon emerald"><IconUserCheck size={24} /></div>
				<div class="stat-value">{stats.active_members}</div>
				<div class="stat-label">Active</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon blue"><IconCrown size={24} /></div>
				<div class="stat-value">{stats.trial_members}</div>
				<div class="stat-label">Trial</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon red"><IconAlertTriangle size={24} /></div>
				<div class="stat-value">{stats.cancelled_members + stats.expired_members}</div>
				<div class="stat-label">Cancelled or expired in this plan</div>
			</div>
			<div class="stat-card">
				<div class="stat-icon gold"><IconCurrencyDollar size={24} /></div>
				<div class="stat-value">
					{formatCurrency(stats.whole_member_recorded_net_usd_order_value.net_cents / 100)}
				</div>
				<div class="stat-label">Whole-member net USD order value</div>
			</div>
		</div>
		<p>
			{stats.other_members} members have scheduled, pending, past-due, paused or other local
			membership status. Counts and order value use the current search/status audience.
		</p>
		<p>
			Order value is each selected member's qualifying recorded orders across all products; it is
			not revenue allocated to this service.
			{stats.whole_member_recorded_net_usd_order_value.limitations}
			{stats.whole_member_recorded_net_usd_order_value.excluded_non_usd_orders} non-USD and
			{stats.whole_member_recorded_net_usd_order_value.excluded_unknown_currency_orders}
			unknown-currency orders excluded.
		</p>
	{/if}
	{#if routeError || serviceMembersStore.state.error}
		<div role="alert">
			<p>{routeError || serviceMembersStore.state.error}</p>
			<button onclick={() => void loadFromUrl()}>Retry service members</button>
		</div>
	{/if}

	<!-- Toolbar -->
	<div class="toolbar">
		<div class="search-box">
			<IconSearch size={18} />
			<input
				autocomplete="off"
				id="page-searchquery"
				name="page-searchquery"
				type="text"
				placeholder="Search members..."
				bind:value={searchQuery}
				onkeydown={(e: KeyboardEvent) => {
					if (e.key === 'Enter') void handleSearch();
				}}
			/>
		</div>

		<div class="filter-group">
			<IconFilter size={16} />
			<select
				id="id-statusfilter"
				name="id_statusfilter"
				bind:value={statusFilter}
				onchange={() => void handleStatusFilter(statusFilter)}
			>
				<option value="">All plan statuses</option>
				<option value="active">Active</option>
				<option value="trial">Trial</option>
				<option value="cancelled">Cancelled</option>
				<option value="expired">Expired</option>
				<option value="scheduled">Scheduled</option>
				<option value="pending">Pending</option>
				<option value="past_due">Past due</option>
				<option value="paused">Paused</option>
				<option value="other">Other</option>
			</select>
		</div>
		<label>
			Members per page
			<select
				aria-label="Members per page"
				value={serviceMembersStore.state.filters.per_page || 25}
				onchange={(event) =>
					void navigateFilters({ per_page: Number(event.currentTarget.value), page: 1 })
				}
			>
				{#each [1, 10, 25, 50, 100] as size (size)}<option value={size}>{size}</option>{/each}
			</select>
		</label>
		<button onclick={() => void loadFromUrl()} disabled={loading}>Refresh service members</button>
	</div>

	<!-- Members Table -->
	<div class="members-table-container">
		{#if loading}
			<div class="loading-state">
				<div class="loader"></div>
				<p>Loading members...</p>
			</div>
		{:else if routeError || serviceMembersStore.state.error}
			<p>Member rows are unavailable until the request succeeds.</p>
		{:else if members.length === 0}
			<div class="empty-state">
				<IconUsers size={64} stroke={1} />
				<h3>No members found</h3>
				<p>No members match this plan and the current filters</p>
			</div>
		{:else}
			<table class="members-table">
				<thead>
					<tr>
						<th class="checkbox-col">
							<input
								id="page-checkbox"
								name="page-checkbox"
								type="checkbox"
								checked={selectedMembers.size === members.length && members.length > 0}
								onchange={selectAllMembers}
							/>
						</th>
						<th>Member</th>
						<th>Plan status / global membership</th>
						<th>Plan</th>
						<th>Whole-member net USD orders</th>
						<th>Member joined (recorded)</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each members as member (member.id)}
						<tr class={{ selected: selectedMembers.has(member.id) }}>
							<td class="checkbox-col">
								<input
									id="page-checkbox"
									name="page-checkbox"
									type="checkbox"
									checked={selectedMembers.has(member.id)}
									onchange={() => toggleMemberSelection(member.id)}
								/>
							</td>
							<td>
								<div class="member-info">
									<div class="member-avatar">
										{getMemberInitials(member)}
									</div>
									<div class="member-details">
										<div class="member-name">{member.name || member.email}</div>
										<div class="member-email">{member.email || ''}</div>
									</div>
								</div>
							</td>
							<td>
								<span class={['status-badge', getStatusClass(member.service_status)]}>
									{member.service_status} (plan)<br />{member.status_label} (global)
								</span>
							</td>
							<td>
								<span class="plan-name">{service?.name}</span>
							</td>
							<td>
								<span class="revenue">{formatCurrency(member.total_spent)}</span>
							</td>
							<td>
								<span class="date">{formatDate(member.joined_at)}</span>
							</td>
							<td>
								<div class="actions">
									<button
										class="action-btn"
										title="View Details"
										onclick={() => void goto(`/admin/members/${member.id}`)}
									>
										<IconExternalLink size={16} />
									</button>
									<button
										class="action-btn"
										title="Send Email"
										onclick={() => {
											selectedMembers.clear();
											selectedMembers.add(member.id);
											showEmailModal = true;
										}}
									>
										<IconMail size={16} />
									</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>

			<!-- Pagination -->
			{#if pagination}
				<div class="pagination">
					<div class="pagination-info">
						Showing {(pagination.current_page - 1) * pagination.per_page + 1} to
						{Math.min(pagination.current_page * pagination.per_page, pagination.total)} of
						{pagination.total}
					</div>
					<div class="pagination-controls">
						<button
							class="page-btn"
							disabled={pagination.current_page === 1}
							onclick={() =>
								void navigateFilters({
									page: pagination.current_page - 1
								})
							}
						>
							<IconChevronLeft size={18} />
						</button>
						<span class="page-indicator">
							Page {pagination.current_page} of {pagination.last_page}
						</span>
						<button
							class="page-btn"
							disabled={pagination.current_page >= pagination.last_page}
							onclick={() =>
								void navigateFilters({
									page: pagination.current_page + 1
								})
							}
						>
							<IconChevronRight size={18} />
						</button>
					</div>
				</div>
			{/if}
		{/if}
	</div>
</div>

<!-- Email Modal -->
{#if showEmailModal}
	<div
		class="modal-overlay"
		onclick={(e: MouseEvent) => {
			if (e.target === e.currentTarget) showEmailModal = false;
		}}
		onkeydown={(e: KeyboardEvent) => e.key === 'Escape' && (showEmailModal = false)}
		role="dialog"
		tabindex="-1"
		aria-modal="true"
	>
		<div class="modal-content" role="document">
			<div class="modal-header">
				<h2>Send Email to {selectedMembers.size} Member{selectedMembers.size > 1 ? 's' : ''}</h2>
				<button class="close-btn" onclick={() => (showEmailModal = false)}>
					<IconX size={20} />
				</button>
			</div>

			<div class="modal-body">
				<div class="template-selector">
					<span class="selector-label">Quick Templates</span>
					<div class="template-buttons">
						{#each emailPresetTemplates as template (template.name)}
							<button class="template-btn" onclick={() => applyTemplate(template)}>
								{template.name}
							</button>
						{/each}
					</div>
				</div>

				<div class="form-group">
					<label for="email-subject">Subject</label>
					<input
						autocomplete="email"
						id="email-subject"
						name="email-subject"
						type="text"
						bind:value={emailSubject}
						placeholder="Email subject..."
					/>
				</div>

				<div class="form-group">
					<label for="email-body">Body</label>
					<textarea
						id="email-body"
						bind:value={emailBody}
						rows="10"
						placeholder="Email body..."
					></textarea>
				</div>
			</div>

			<div class="modal-footer">
				<button class="btn-secondary" onclick={() => (showEmailModal = false)}>Cancel</button>
				<button
					class="btn-primary"
					onclick={() => void handleBulkEmail()}
					disabled={!emailSubject || !emailBody}
				>
					<IconSend size={18} />
					Send Email
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.service-members-page {
		padding: 2rem;
		max-width: 1400px;
		margin: 0 auto;
	}

	.back-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0;
		color: var(--text-secondary, #8b949e);
		background: none;
		border: none;
		cursor: pointer;
		font-size: 0.875rem;
		margin-bottom: 1rem;
		transition: color 0.2s;
	}

	.back-btn:hover {
		color: var(--primary-500);
	}

	.header-content {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 2rem;
	}

	.header-title {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.title-icon {
		width: 56px;
		height: 56px;
		background: var(--primary-500);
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

	.service-type {
		color: var(--text-tertiary, #6e7681);
		text-transform: capitalize;
		margin-top: 0.25rem;
	}

	/* Stats Grid */
	.stats-grid {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.stat-card {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 16px;
		padding: 1.25rem;
		text-align: center;
	}

	.stat-icon {
		width: 48px;
		height: 48px;
		border-radius: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 0 auto 0.75rem;
	}

	.stat-icon.purple {
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-500);
	}
	.stat-icon.emerald {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}
	.stat-icon.blue {
		background: rgba(88, 166, 255, 0.15);
		color: var(--info-emphasis, #58a6ff);
	}
	.stat-icon.red {
		background: rgba(248, 81, 73, 0.15);
		color: var(--error-emphasis, #f85149);
	}
	.stat-icon.gold {
		background: rgba(210, 153, 34, 0.15);
		color: var(--warning-emphasis, #d29922);
	}

	.stat-value {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
	}

	.stat-label {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-top: 0.25rem;
	}

	/* Toolbar */
	.toolbar {
		display: flex;
		gap: 1rem;
		margin-bottom: 1rem;
	}

	.search-box {
		flex: 1;
		max-width: 400px;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 12px;
		color: var(--text-secondary, #8b949e);
	}

	.search-box input {
		flex: 1;
		background: none;
		border: none;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9375rem;
		outline: none;
	}

	.filter-group {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 12px;
		color: var(--text-secondary, #8b949e);
	}

	.filter-group select {
		background: none;
		border: none;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.875rem;
		padding: 0.75rem 0;
		cursor: pointer;
	}

	/* Table */
	.members-table-container {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-muted, #21262d);
		border-radius: 16px;
		overflow: hidden;
	}

	.loading-state,
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		color: var(--text-tertiary, #6e7681);
	}

	.loader {
		width: 48px;
		height: 48px;
		border: 4px solid rgba(230, 184, 0, 0.2);
		border-top-color: var(--primary-500);
		border-radius: 50%;
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.empty-state h3 {
		color: var(--text-primary, #f0f6fc);
		margin: 1rem 0 0.5rem;
	}

	.members-table {
		width: 100%;
		border-collapse: collapse;
	}

	.members-table thead {
		background: var(--bg-base, #0d1117);
	}

	.members-table th {
		padding: 1rem 1.5rem;
		text-align: left;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-secondary, #8b949e);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.members-table tbody tr {
		border-top: 1px solid var(--border-muted, #21262d);
		transition: background 0.2s;
	}

	.members-table tbody tr:hover {
		background: rgba(230, 184, 0, 0.05);
	}

	.members-table tbody tr.selected {
		background: rgba(230, 184, 0, 0.1);
	}

	.members-table td {
		padding: 1rem 1.5rem;
		color: var(--text-secondary, #8b949e);
	}

	.checkbox-col {
		width: 48px;
	}

	.checkbox-col input {
		width: 18px;
		height: 18px;
		cursor: pointer;
	}

	.member-info {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.member-avatar {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: var(--primary-500);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 0.875rem;
		color: var(--bg-base, #0d1117);
	}

	.member-name {
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.member-email {
		font-size: 0.8125rem;
		color: var(--text-tertiary, #6e7681);
	}

	.status-badge {
		display: inline-flex;
		padding: 0.25rem 0.75rem;
		border-radius: 9999px;
		font-size: 0.75rem;
		font-weight: 600;
		border: 1px solid;
	}

	.status-badge.status-active {
		background: rgba(63, 185, 80, 0.2);
		color: var(--success-emphasis, #3fb950);
		border-color: rgba(63, 185, 80, 0.3);
	}

	.status-badge.status-trial {
		background: rgba(88, 166, 255, 0.2);
		color: var(--info-emphasis, #58a6ff);
		border-color: rgba(88, 166, 255, 0.3);
	}

	.status-badge.status-churned,
	.status-badge.status-cancelled,
	.status-badge.status-expired {
		background: rgba(248, 81, 73, 0.2);
		color: var(--error-emphasis, #f85149);
		border-color: rgba(248, 81, 73, 0.3);
	}

	.status-badge.status-default {
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
		border-color: var(--border-default, #30363d);
	}

	.plan-name {
		color: var(--primary-500);
	}

	.revenue {
		font-weight: 600;
		color: var(--success-emphasis, #3fb950);
	}

	.date {
		font-size: 0.875rem;
		color: var(--text-secondary, #8b949e);
	}

	.actions {
		display: flex;
		gap: 0.5rem;
	}

	.action-btn {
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

	.action-btn:hover {
		background: rgba(230, 184, 0, 0.15);
		border-color: rgba(230, 184, 0, 0.3);
		color: var(--primary-500);
	}

	/* Pagination */
	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem 1.5rem;
		border-top: 1px solid var(--border-muted, #21262d);
	}

	.pagination-info {
		font-size: 0.875rem;
		color: var(--text-tertiary, #6e7681);
	}

	.pagination-controls {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.page-btn {
		width: 36px;
		height: 36px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-surface, #1c2128);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
		transition: all 0.2s;
	}

	.page-btn:hover:not(:disabled) {
		background: rgba(230, 184, 0, 0.15);
		border-color: rgba(230, 184, 0, 0.3);
		color: var(--primary-500);
	}

	.page-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.page-indicator {
		font-size: 0.875rem;
		color: var(--text-secondary, #8b949e);
	}

	/* Modal styles */
	.modal-overlay {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.8);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 50;
		padding: 2rem;
	}

	.modal-content {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 20px;
		width: 100%;
		max-width: 600px;
		max-height: 90vh;
		overflow-y: auto;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1.5rem;
		border-bottom: 1px solid var(--border-muted, #21262d);
	}

	.modal-header h2 {
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.close-btn {
		width: 36px;
		height: 36px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-surface, #1c2128);
		border: none;
		border-radius: 8px;
		color: var(--text-secondary, #8b949e);
		cursor: pointer;
	}

	.modal-body {
		padding: 1.5rem;
	}

	.template-selector {
		margin-bottom: 1.5rem;
	}

	.selector-label {
		display: block;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-secondary, #8b949e);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-bottom: 0.75rem;
	}

	.template-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.template-btn {
		padding: 0.5rem 1rem;
		background: rgba(230, 184, 0, 0.1);
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 8px;
		color: var(--primary-500);
		font-size: 0.8125rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.template-btn:hover {
		background: rgba(230, 184, 0, 0.2);
	}

	.form-group {
		margin-bottom: 1rem;
	}

	.form-group label {
		display: block;
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--text-secondary, #8b949e);
		margin-bottom: 0.5rem;
	}

	.form-group input,
	.form-group textarea {
		width: 100%;
		padding: 0.75rem 1rem;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9375rem;
		font-family: inherit;
		resize: vertical;
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		padding: 1.5rem;
		border-top: 1px solid var(--border-muted, #21262d);
	}

	.btn-secondary,
	.btn-primary,
	.btn-email {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1.5rem;
		border-radius: 10px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
		border: none;
	}

	.btn-secondary {
		background: var(--bg-surface, #1c2128);
		color: var(--text-secondary, #8b949e);
		border: 1px solid var(--border-default, #30363d);
	}

	.btn-primary {
		background: var(--primary-500);
		color: var(--bg-base);
	}

	.btn-primary:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.btn-email {
		background: rgba(63, 185, 80, 0.15);
		border: 1px solid rgba(63, 185, 80, 0.3);
		color: var(--success-emphasis, #3fb950);
	}

	@media (max-width: 1023.98px) {
		.stats-grid {
			grid-template-columns: repeat(3, 1fr);
		}
	}

	@media (max-width: 767.98px) {
		.stats-grid {
			grid-template-columns: repeat(2, 1fr);
		}

		.toolbar {
			flex-direction: column;
		}

		.search-box {
			max-width: 100%;
		}
	}
</style>
