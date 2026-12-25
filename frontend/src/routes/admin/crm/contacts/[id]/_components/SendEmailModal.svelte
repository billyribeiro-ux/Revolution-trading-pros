<script lang="ts">
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import IconMailFast from '@tabler/icons-svelte-runes/icons/mail-fast';
	import IconList from '@tabler/icons-svelte-runes/icons/list';
	import IconTag from '@tabler/icons-svelte-runes/icons/tag';
	import IconNotes from '@tabler/icons-svelte-runes/icons/notes';
	import IconSend from '@tabler/icons-svelte-runes/icons/send';
	import type { Contact, EmailTemplateOption } from './types';
	import type { ContactMessageReceipt, ContactEmailActivity } from '#lib/crm/contact-types.js';

	interface Props {
		open: boolean;
		canUseTemplates: boolean;
		canSend: boolean;
		canRefreshReceipt: boolean;
		locked: boolean;
		error: string;
		templateError: string;
		templateSearch: string;
		templatePage: number;
		templatePages: number;
		receipt: ContactMessageReceipt | null;
		recovered: ContactEmailActivity[];
		onRefreshReceipt: () => void;
		onNewMessage: () => void;
		onTemplateSearch: () => void;
		onTemplatePage: (page: number) => void;
		contact: Contact | null;
		templates: EmailTemplateOption[];
		loadingTemplates: boolean;
		sending: boolean;
		subject: string;
		body: string;
		selectedTemplateId: string | number | null;
		onClose: () => void;
		onSend: () => void;
		onTemplateChange: (id: string | number | null) => void;
	}

	let {
		open,
		canUseTemplates,
		canSend,
		canRefreshReceipt,
		locked,
		error,
		templateError,
		templateSearch = $bindable(),
		templatePage,
		templatePages,
		receipt,
		recovered,
		onRefreshReceipt,
		onNewMessage,
		onTemplateSearch,
		onTemplatePage,
		contact,
		templates,
		loadingTemplates,
		sending,
		subject = $bindable(),
		body = $bindable(),
		selectedTemplateId,
		onClose,
		onSend,
		onTemplateChange
	}: Props = $props();
</script>

{#if open}
	<div
		class="modal-overlay"
		onclick={(e: MouseEvent) => !sending && e.target === e.currentTarget && onClose()}
		onkeydown={(e: KeyboardEvent) => !sending && e.key === 'Escape' && onClose()}
		role="dialog"
		aria-modal="true"
		aria-labelledby="send-email-title"
		tabindex="-1"
	>
		<div class="modal modal-large" role="document">
			<div class="modal-header">
				<div class="modal-title-section">
					<h3 id="send-email-title">
						<IconMailFast size={22} />
						{locked ? 'Retry same message' : 'Send Email'}
					</h3>
					{#if contact}
						<span class="email-recipient">
							To: <strong>{contact.full_name}</strong> ({contact.email})
						</span>
					{/if}
				</div>
				<button class="modal-close" onclick={onClose} disabled={sending} aria-label="Close modal">
					<IconX size={20} />
				</button>
			</div>

			<div class="modal-body email-form">
				{#if error}<p role="alert">{error}</p>{/if}
				{#if locked}
					<section aria-label="Message receipt">
						<p>
							This message intent is frozen. Refresh its recorded outcome before deciding whether to
							retry.
						</p>
						{#if receipt}
							<p>Request {receipt.request_id}</p>
							{#each receipt.submissions as submission (submission.id)}
								<p>
									<strong>{submission.status}</strong> — {submission.recipient}; subject
									{submission.subject}; provider {submission.provider}; reference
									{submission.provider_message_id ?? 'Unavailable'}; accepted
									{submission.accepted_at ?? 'Not recorded'}.
								</p>
								{#if submission.error}
									<p role="alert">
										{submission.error}
									</p>
								{/if}
							{/each}
						{/if}
						{#each recovered as activity (activity.id)}
							<p>
								Recorded outcome: {activity.status}; provider {activity.provider ?? 'Unknown'};
								accepted {activity.accepted_at ?? 'Not recorded'}. {activity.error ?? ''}
							</p>
						{/each}
						<button onclick={onRefreshReceipt} disabled={sending || !canRefreshReceipt}>
							Refresh message outcome
						</button><button onclick={onNewMessage} disabled={sending}>Compose new message</button>
					</section>
				{/if}
				{#if canUseTemplates}
					<form
						onsubmit={(event) => {
							event.preventDefault();
							onTemplateSearch();
						}}
					>
						<label for="template-search">Search templates</label><input
							id="template-search"
							bind:value={templateSearch}
							disabled={sending || locked || loadingTemplates}
						/><button disabled={sending || locked || loadingTemplates}>Search templates</button>
					</form>
					{#if templateError}<p role="alert">{templateError}</p>{/if}
					<nav aria-label="Template catalog pages">
						<button
							disabled={sending || locked || loadingTemplates || templatePage <= 1}
							onclick={() => onTemplatePage(templatePage - 1)}
						>
							Previous templates
						</button><span>Page {templatePage} of {templatePages}</span><button
							disabled={sending || locked || loadingTemplates || templatePage >= templatePages}
							onclick={() => onTemplatePage(templatePage + 1)}
						>
							Next templates
						</button>
					</nav>
					<!-- Template Selector -->
					<div class="form-group">
						<label for="email-template" class="form-label">
							<IconList size={16} />
							Email Template
							<span class="label-optional">(optional)</span>
						</label>
						<select
							id="email-template"
							class="form-select"
							value={selectedTemplateId ?? ''}
							onchange={(e) => onTemplateChange((e.target as HTMLSelectElement).value || null)}
							disabled={loadingTemplates || sending || locked}
						>
							<option value="">
								{loadingTemplates ? 'Loading templates...' : '-- Select a template --'}
							</option>
							{#each templates as template (template.id)}
								<option value={template.id}>{template.name}</option>
							{/each}
						</select>
						{#if templates.length === 0 && !loadingTemplates && !templateError}
							<p class="form-hint">No templates available. You can compose a custom email below.</p>
						{/if}
					</div>
				{:else}
					<p class="form-hint">
						Native template picker access is not permitted. You can compose a custom message below.
					</p>
					{#if selectedTemplateId !== null && !locked}
						<button onclick={() => onTemplateChange(null)}>
							Use custom message without native template reference
						</button>
					{/if}
				{/if}
				{#if !canSend}
					<p role="alert">Current CRM permissions do not allow submitting this message intent.</p>
				{/if}

				<!-- Subject Line -->
				<div class="form-group">
					<label for="email-subject" class="form-label required">
						<IconTag size={16} />
						Subject Line
					</label>
					<input
						autocomplete="email"
						id="email-subject"
						name="email-subject"
						type="text"
						class="form-input"
						placeholder="Enter email subject..."
						bind:value={subject}
						disabled={sending || locked}
					/>
				</div>

				<!-- Email Body -->
				<div class="form-group">
					<label for="email-body" class="form-label required">
						<IconNotes size={16} />
						Email Body
					</label>
					<textarea
						id="email-body"
						class="form-textarea"
						placeholder="Compose your email message here..."
						bind:value={body}
						rows="10"
						disabled={sending || locked}
					></textarea>
					<p class="form-hint">
						You can use basic text formatting. HTML tags will be preserved. Provider acceptance does
						not establish delivery or human engagement.
					</p>
				</div>
			</div>

			<div class="modal-footer">
				<button class="btn-secondary" onclick={onClose} disabled={sending}>Cancel</button>
				<button
					class="btn-primary send-btn"
					onclick={onSend}
					disabled={
						!canSend ||
						sending ||
						!subject.trim() ||
						!body.trim() ||
						receipt?.submissions.some((item) => item.status === 'accepted') ||
						recovered.some((item) => item.status === 'accepted')
					}
				>
					{#if sending}
						<div class="btn-spinner"></div>
						Sending...
					{:else}
						<IconSend size={18} />
						{locked ? 'Retry same message' : 'Send Email'}
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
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
		display: flex;
		flex-direction: column;
		max-height: calc(100dvh - 40px);
		width: 100%;
		max-width: 480px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 16px;
		overflow: hidden;
	}

	.modal-large {
		max-width: 680px;
	}

	.modal-header {
		flex-shrink: 0;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20px;
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.modal-title-section {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.modal-title-section h3 {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		font-size: 1.15rem;
		font-weight: 600;
		color: #ffffff;
	}

	.modal-title-section h3 :global(svg) {
		color: var(--warning-emphasis, #d29922);
	}

	.email-recipient {
		font-size: 0.8rem;
		color: var(--text-tertiary, #6e7681);
	}

	.email-recipient strong {
		color: var(--text-secondary, #8b949e);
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
		min-height: 0;
		overflow-y: auto;
		padding: 20px;
	}

	.modal-footer {
		flex-shrink: 0;
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		padding: 20px;
		border-top: 1px solid var(--border-default, #30363d);
	}

	.email-form {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.form-label {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.form-label :global(svg) {
		color: var(--text-tertiary, #6e7681);
	}

	.form-label.required::after {
		content: '*';
		color: var(--error-emphasis, #f85149);
		margin-left: 2px;
	}

	.label-optional {
		font-weight: 400;
		color: var(--text-tertiary, #6e7681);
		font-size: 0.75rem;
	}

	.form-select {
		width: 100%;
		padding: 12px 14px;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		font-family: inherit;
		cursor: pointer;
		transition: all 0.2s;
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 12px center;
		padding-right: 40px;
	}

	.form-select:hover:not(:disabled) {
		border-color: var(--border-default, #30363d);
	}

	.form-select:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1);
	}

	.form-select:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.form-input {
		width: 100%;
		padding: 12px 14px;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		font-family: inherit;
		transition: all 0.2s;
	}

	.form-input:hover:not(:disabled) {
		border-color: var(--border-default, #30363d);
	}

	.form-input:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1);
	}

	.form-input:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.form-input::placeholder {
		color: var(--text-tertiary, #6e7681);
	}

	.form-textarea {
		width: 100%;
		padding: 14px;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 10px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9rem;
		font-family: inherit;
		resize: vertical;
		min-height: 180px;
		line-height: 1.6;
		transition: all 0.2s;
	}

	.form-textarea:hover:not(:disabled) {
		border-color: var(--border-default, #30363d);
	}

	.form-textarea:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1);
	}

	.form-textarea:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.form-textarea::placeholder {
		color: var(--text-tertiary, #6e7681);
	}

	.form-hint {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin: 0;
	}

	.btn-primary {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 20px;
		background: var(--primary-500);
		color: var(--bg-base, #0d1117);
		border: none;
		border-radius: 10px;
		font-weight: 600;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-primary:disabled {
		opacity: 0.5;
		cursor: not-allowed;
		transform: none;
	}

	.btn-secondary {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 20px;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		color: var(--text-primary, #f0f6fc);
		border-radius: 10px;
		font-weight: 600;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-secondary:hover:not(:disabled) {
		background: var(--bg-elevated, #161b22);
		border-color: var(--border-default, #30363d);
	}

	.send-btn {
		min-width: 140px;
		justify-content: center;
	}

	.btn-spinner {
		width: 16px;
		height: 16px;
		border: 2px solid rgba(255, 255, 255, 0.3);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	@media (max-width: 720px) {
		.modal-large {
			max-width: 100%;
			margin: 0;
		}
	}

	@media (max-width: 479.98px) {
		.modal-title-section h3 {
			font-size: 1rem;
		}

		.form-textarea {
			min-height: 140px;
		}
	}
</style>
