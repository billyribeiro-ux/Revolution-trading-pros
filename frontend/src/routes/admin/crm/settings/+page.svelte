<!--
	/admin/crm/settings - CRM Settings Configuration
	Apple Principal Engineer ICT 7 Grade - January 2026
	
	Features:
	- Double opt-in configuration
	- Email preferences page settings
	- Toggle switches for features
	- Form validation and save feedback
	- Full Svelte 5 $state/$derived reactivity
-->

<script lang="ts">
	import { onMount } from 'svelte';
	import { useCrmAccess } from '#lib/crm/access.svelte.js';
	const access = useCrmAccess();
	import IconMail from '@tabler/icons-svelte-runes/icons/mail';
	import IconMailCheck from '@tabler/icons-svelte-runes/icons/mail-check';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import IconShoppingCart from '@tabler/icons-svelte-runes/icons/shopping-cart';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import { crmAPI } from '#lib/api/crm.js';
	import type { DoubleOptInSettings, EmailPreferencePage } from '#lib/crm/types.js';

	let activeTab = $state('double-optin');
	let isLoading = $state(true);
	let isSaving = $state(false);
	let error = $state('');
	let successMessage = $state('');

	// Double Opt-In Settings
	let doubleOptIn = $state<DoubleOptInSettings>({
		enabled: false,
		email_subject: 'Please confirm your subscription',
		email_body:
			'<p>Hi {{first_name}},</p><p>Please click the button below to confirm your email address.</p><p><a href="{{confirmation_link}}">Confirm Email</a></p>',
		confirmation_page_url: '',
		redirect_url: '',
		after_confirmation_status: 'subscribed',
		apply_tags_on_confirm: [],
		add_to_lists_on_confirm: []
	});

	// Email Preferences Settings
	let emailPreferences = $state<EmailPreferencePage>({
		enabled: false,
		title: 'Email Preferences',
		intro_text: 'Manage your email subscription preferences below.',
		show_lists: true,
		show_tags: false,
		show_communication_types: true,
		show_unsubscribe_all: true,
		custom_css: '',
		redirect_after_update: ''
	});

	async function loadSettings() {
		isLoading = true;
		error = '';

		try {
			const [doiResponse, epResponse] = await Promise.all([
				crmAPI.getDoubleOptInSettings(),
				crmAPI.getEmailPreferenceSettings()
			]);

			doubleOptIn = doiResponse;
			emailPreferences = epResponse;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to load settings';
		} finally {
			isLoading = false;
		}
	}

	async function saveDoubleOptIn() {
		if (!access.can('POST', '/settings/double-optin')) {
			error = 'Your role cannot update double opt-in settings.';
			return;
		}
		isSaving = true;
		error = '';
		successMessage = '';

		try {
			await crmAPI.saveDoubleOptInSettings(doubleOptIn);
			successMessage = 'Double opt-in settings saved successfully';
			setTimeout(() => (successMessage = ''), 3000);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to save settings';
		} finally {
			isSaving = false;
		}
	}

	async function saveEmailPreferences() {
		if (!access.can('POST', '/settings/email-preferences')) {
			error = 'Your role cannot update email preference settings.';
			return;
		}
		isSaving = true;
		error = '';
		successMessage = '';

		try {
			await crmAPI.saveEmailPreferenceSettings(emailPreferences);
			successMessage = 'Email preferences settings saved successfully';
			setTimeout(() => (successMessage = ''), 3000);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to save settings';
		} finally {
			isSaving = false;
		}
	}

	const allTabs = [
		{ id: 'double-optin', name: 'Double Opt-In', icon: IconMailCheck },
		{ id: 'email-preferences', name: 'Email Preferences', icon: IconMail },
		{ id: 'managers', name: 'Managers', icon: IconUsers, href: '/admin/crm/managers' },
		{
			id: 'abandoned-cart',
			name: 'Abandoned Cart',
			icon: IconShoppingCart,
			href: '/admin/crm/abandoned-carts/settings'
		}
	];

	const tabs = $derived(allTabs.filter((tab) => !tab.href || access.page(tab.href)));
	onMount(() => {
		loadSettings();
	});
</script>

<div class="settings-page">
	<!-- Header -->
	<div class="page-header">
		<div>
			<h1>CRM Settings</h1>
			<p class="page-description">Configure your CRM preferences and options</p>
		</div>
	</div>

	<!-- Success/Error Messages -->
	{#if successMessage}
		<div class="success-message">
			<IconCheck size={18} />
			<span>{successMessage}</span>
		</div>
	{/if}

	{#if error}
		<div class="error-message">
			<span>{error}</span>
		</div>
	{/if}

	<div class="settings-layout">
		<!-- Tabs -->
		<div class="settings-tabs">
			{#each tabs as tab (tab.id)}
				{const TabIcon = $derived(tab.icon)}
				{#if tab.href}
					<a href={tab.href} class="tab">
						<TabIcon size={18} />
						<span>{tab.name}</span>
					</a>
				{:else}
					<button
						class={{ tab: true, active: activeTab === tab.id }}
						onclick={() => (activeTab = tab.id)}
					>
						<TabIcon size={18} />
						<span>{tab.name}</span>
					</button>
				{/if}
			{/each}
		</div>

		<!-- Content -->
		<div class="settings-content">
			{#if isLoading}
				<div class="loading-state">
					<div class="spinner"></div>
					<p>Loading settings...</p>
				</div>
			{:else if activeTab === 'double-optin'}
				<!-- Double Opt-In Settings -->
				<div class="settings-section">
					<div class="section-header">
						<h2>Double Opt-In</h2>
						<p>Require contacts to confirm their email before subscribing</p>
					</div>

					<div class="form-group">
						<label class="toggle-label">
							<input
								id="page-doubleoptin-enabled"
								name="page-doubleoptin-enabled"
								type="checkbox"
								bind:checked={doubleOptIn.enabled}
							/>
							<span class="toggle-switch"></span>
							<span>Enable Double Opt-In</span>
						</label>
						<p class="form-help">
							When enabled, new subscribers will receive a confirmation email before being added to
							your list.
						</p>
					</div>

					{#if doubleOptIn.enabled}
						<div class="form-group">
							<label for="doi-subject">Confirmation Email Subject</label>
							<input
								autocomplete="off"
								type="text"
								id="doi-subject"
								name="doi-subject"
								bind:value={doubleOptIn.email_subject}
								placeholder="Please confirm your subscription"
							/>
						</div>

						<div class="form-group">
							<label for="doi-body">Confirmation Email Body</label>
							<textarea
								id="doi-body"
								bind:value={doubleOptIn.email_body}
								rows={8}
								placeholder="HTML email content..."
							></textarea>
							<p class="form-help">
								Available smart tags: {'{{first_name}}'}, {'{{last_name}}'}, {'{{email}}'},
								{'{{confirmation_link}}'}
							</p>
						</div>

						<div class="form-group">
							<label for="doi-redirect">Redirect URL After Confirmation</label>
							<input
								autocomplete="off"
								type="text"
								id="doi-redirect"
								name="doi-redirect"
								bind:value={doubleOptIn.redirect_url}
								placeholder="https://example.com/thank-you"
							/>
						</div>

						<div class="form-group">
							<label for="doi-status">Contact Status After Confirmation</label>
							<select id="doi-status" bind:value={doubleOptIn.after_confirmation_status}>
								<option value="subscribed">Subscribed</option>
								<option value="pending">Pending</option>
							</select>
						</div>
					{/if}

					<div class="form-actions">
						<button
							class="btn-primary"
							onclick={saveDoubleOptIn}
							disabled={isSaving || !access.can('POST', '/settings/double-optin')}
						>
							{#if isSaving}
								<IconRefresh size={18} class="spinning" />
							{:else}
								<IconCheck size={18} />
							{/if}
							Save Settings
						</button>
					</div>
				</div>
			{:else if activeTab === 'email-preferences'}
				<!-- Email Preferences Page Settings -->
				<div class="settings-section">
					<div class="section-header">
						<h2>Email Preferences Page</h2>
						<p>Configure the public email preferences page for subscribers</p>
					</div>

					<div class="form-group">
						<label class="toggle-label">
							<input
								id="page-emailpreferences-enabled"
								name="page-emailpreferences-enabled"
								type="checkbox"
								bind:checked={emailPreferences.enabled}
							/>
							<span class="toggle-switch"></span>
							<span>Enable Email Preferences Page</span>
						</label>
						<p class="form-help">
							Allow subscribers to manage their email preferences through a dedicated page.
						</p>
					</div>

					{#if emailPreferences.enabled}
						<div class="form-group">
							<label for="ep-title">Page Title</label>
							<input
								autocomplete="email"
								type="text"
								id="ep-title"
								name="ep-title"
								bind:value={emailPreferences.title}
								placeholder="Email Preferences"
							/>
						</div>

						<div class="form-group">
							<label for="ep-intro">Introduction Text</label>
							<textarea
								id="ep-intro"
								bind:value={emailPreferences.intro_text}
								rows={3}
								placeholder="Manage your email subscription preferences..."
							></textarea>
						</div>

						<div class="form-group">
							<fieldset class="checkbox-fieldset">
								<legend class="form-label">Display Options</legend>
								<div class="checkbox-group">
									<label class="checkbox-label">
										<input
											id="page-emailpreferences-show-lists"
											name="page-emailpreferences-show-lists"
											type="checkbox"
											bind:checked={emailPreferences.show_lists}
										/>
										<span>Show Lists</span>
									</label>
									<label class="checkbox-label">
										<input
											id="page-emailpreferences-show-tags"
											name="page-emailpreferences-show-tags"
											type="checkbox"
											bind:checked={emailPreferences.show_tags}
										/>
										<span>Show Tags</span>
									</label>
									<label class="checkbox-label">
										<input
											id="page-emailpreferences-show-communication-types"
											name="page-emailpreferences-show-communication-types"
											type="checkbox"
											bind:checked={emailPreferences.show_communication_types}
										/>
										<span>Show Communication Types</span>
									</label>
									<label class="checkbox-label">
										<input
											id="page-emailpreferences-show-unsubscribe-all"
											name="page-emailpreferences-show-unsubscribe-all"
											type="checkbox"
											bind:checked={emailPreferences.show_unsubscribe_all}
										/>
										<span>Show Unsubscribe All Option</span>
									</label>
								</div>
							</fieldset>
						</div>

						<div class="form-group">
							<label for="ep-css">Custom CSS</label>
							<textarea
								id="ep-css"
								bind:value={emailPreferences.custom_css}
								rows={5}
								placeholder="/* Custom styles */"
							></textarea>
						</div>

						<div class="form-group">
							<label for="ep-redirect">Redirect After Update</label>
							<input
								autocomplete="off"
								type="text"
								id="ep-redirect"
								name="ep-redirect"
								bind:value={emailPreferences.redirect_after_update}
								placeholder="https://example.com/preferences-saved"
							/>
						</div>
					{/if}

					<div class="form-actions">
						<button
							class="btn-primary"
							onclick={saveEmailPreferences}
							disabled={isSaving || !access.can('POST', '/settings/email-preferences')}
						>
							{#if isSaving}
								<IconRefresh size={18} class="spinning" />
							{:else}
								<IconCheck size={18} />
							{/if}
							Save Settings
						</button>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.settings-page {
		max-width: 1200px;
	}

	.page-header {
		margin-bottom: 2rem;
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

	.success-message,
	.error-message {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem;
		border-radius: 10px;
		margin-bottom: 1.5rem;
	}

	.success-message {
		background: rgba(63, 185, 80, 0.1);
		border: 1px solid rgba(63, 185, 80, 0.3);
		color: var(--success-emphasis, #3fb950);
	}

	.error-message {
		background: rgba(248, 81, 73, 0.1);
		border: 1px solid rgba(248, 81, 73, 0.3);
		color: var(--error-emphasis, #f85149);
	}

	.settings-layout {
		display: grid;
		grid-template-columns: 220px 1fr;
		gap: 2rem;
	}

	@media (max-width: 767.98px) {
		.settings-layout {
			grid-template-columns: 1fr;
		}
	}

	.settings-tabs {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.tab {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		background: transparent;
		border: 1px solid transparent;
		border-radius: 10px;
		color: var(--text-secondary, #8b949e);
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
		text-align: left;
	}

	.tab:hover {
		color: var(--text-primary, #f0f6fc);
		background: rgba(230, 184, 0, 0.1);
	}

	.tab.active {
		color: var(--primary-400);
		background: rgba(230, 184, 0, 0.15);
		border-color: rgba(230, 184, 0, 0.3);
	}

	.settings-content {
		background: var(--bg-base, #0d1117);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 14px;
		padding: 2rem;
	}

	.settings-section {
		max-width: 600px;
	}

	.section-header {
		margin-bottom: 2rem;
	}

	.section-header h2 {
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 0.25rem 0;
	}

	.section-header p {
		color: var(--text-tertiary, #6e7681);
		margin: 0;
	}

	.form-group {
		margin-bottom: 1.5rem;
	}

	.form-group > label {
		display: block;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.5rem;
	}

	.form-group input[type='text'],
	.form-group textarea,
	.form-group select {
		width: 100%;
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		transition: border-color 0.2s;
	}

	.form-group input:focus,
	.form-group textarea:focus,
	.form-group select:focus {
		outline: none;
		border-color: rgba(230, 184, 0, 0.5);
	}

	.form-group textarea {
		font-family: monospace;
		resize: vertical;
	}

	.form-help {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
		margin-top: 0.5rem;
	}

	.toggle-label {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		cursor: pointer;
	}

	.toggle-label input {
		display: none;
	}

	.toggle-switch {
		width: 44px;
		height: 24px;
		background: var(--bg-hover, #252b33);
		border-radius: 12px;
		position: relative;
		transition: background 0.2s;
	}

	.toggle-switch::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 20px;
		height: 20px;
		background: #ffffff;
		border-radius: 50%;
		transition: transform 0.2s;
	}

	.toggle-label input:checked + .toggle-switch {
		background: var(--primary-500);
	}

	.toggle-label input:checked + .toggle-switch::after {
		transform: translateX(20px);
	}

	.checkbox-group {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.checkbox-label {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		cursor: pointer;
		color: var(--text-primary, #f0f6fc);
	}

	.checkbox-label input {
		width: 18px;
		height: 18px;
		accent-color: var(--primary-500);
	}

	.form-actions {
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid rgba(230, 184, 0, 0.1);
	}

	.btn-primary {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1.5rem;
		background: var(--primary-500);
		color: var(--bg-base);
		border: none;
		border-radius: 10px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-primary:disabled {
		opacity: 0.7;
		cursor: not-allowed;
	}

	.btn-primary :global(.spinning) {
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

	.loading-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		text-align: center;
		color: var(--text-tertiary, #6e7681);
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
