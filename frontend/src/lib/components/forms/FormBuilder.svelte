<script lang="ts">
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import type { Form, FormField, FormSettings } from '#lib/api/forms.js';
	import { getFieldTypes, createForm, updateForm } from '#lib/api/forms.js';
	import FieldEditor from './FieldEditor.svelte';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';

	// Confirmation modal state (replaces native confirm())
	let showDeleteFieldModal = $state(false);
	let pendingDeleteFieldIndex = $state<number | null>(null);

	interface Props {
		form?: Partial<Form> | null;
		isEditing?: boolean;
		onsave?: () => void;
		oncancel?: () => void;
	}

	let props: Props = $props();

	// `settings` is kept non-optional locally (intersection with
	// `{ settings: FormSettings }`) so the template can bind to
	// `formData.settings.*` without non-null assertions; the two assignment
	// sites below always seed a full settings object.
	type FormDraft = Partial<Form> & { settings: FormSettings };

	let formData: FormDraft = $state({
		title: '',
		description: '',
		settings: {
			success_message: 'Thank you for your submission!',
			submit_text: 'Submit',
			send_email: false,
			email_to: '',
			webhook_url: '',
			redirect_url: ''
		},
		styles: {},
		status: 'draft',
		fields: []
	});

	let fields: FormField[] = $state([]);

	// Sync with prop changes
	$effect(() => {
		if (props.form) {
			formData = {
				title: '',
				description: '',
				styles: {},
				status: 'draft',
				fields: [],
				...props.form,
				// `...props.form` may carry `settings: undefined`; re-seed defaults
				// and merge any provided settings so `formData.settings` stays
				// defined (matching the prior `settings!` template assertions).
				settings: {
					success_message: 'Thank you for your submission!',
					submit_text: 'Submit',
					send_email: false,
					email_to: '',
					...props.form.settings
				}
			};
			fields = props.form.fields || [];
		}
	});
	let availableFieldTypes: { type: string; label: string; icon?: string }[] = $state([]);
	let fieldTypeMap: Record<string, string> = $state({});
	let showFieldEditor = $state(false);
	let editingField: FormField | null = $state(null);
	let editingFieldIndex = $state(-1);
	let isSaving = $state(false);
	let saveError = $state('');

	// Load field types on mount
	(async () => {
		try {
			const types = await getFieldTypes();
			// Handle both array and object formats
			if (Array.isArray(types)) {
				availableFieldTypes = types.map((item) => {
					if (typeof item === 'object' && 'type' in item && 'label' in item) {
						return { type: item.type, label: item.label, icon: item.icon };
					}
					return { type: String(item), label: String(item) };
				});
				// Also build a lookup map for display
				fieldTypeMap = availableFieldTypes.reduce(
					(acc, ft) => {
						acc[ft.type] = ft.label;
						return acc;
					},
					{} as Record<string, string>
				);
			} else if (typeof types === 'object') {
				// Convert object to array format
				availableFieldTypes = Object.entries(types).map(([type, label]) => ({
					type,
					label: String(label)
				}));
				fieldTypeMap = types as Record<string, string>;
			}
		} catch (err) {
			console.error('Failed to load field types:', err);
		}
	})();

	function handleAddField(fieldType: string) {
		const fieldTypeInfo = availableFieldTypes.find((ft) => ft.type === fieldType);
		const newField: FormField = {
			field_type: fieldType as import('#lib/api/forms.js').FieldType,
			label: fieldTypeInfo?.label || fieldType,
			name: `field_${Date.now()}`,
			placeholder: '',
			required: false,
			order: fields.length,
			width: 12
		};

		editingField = newField;
		editingFieldIndex = -1;
		showFieldEditor = true;
	}

	function handleEditField(index: number) {
		const field = fields[index];
		if (field) {
			editingField = { ...field };
			editingFieldIndex = index;
			showFieldEditor = true;
		}
	}

	function handleDeleteField(index: number) {
		pendingDeleteFieldIndex = index;
		showDeleteFieldModal = true;
	}

	function confirmDeleteField() {
		const index = pendingDeleteFieldIndex;
		if (index === null) return;
		showDeleteFieldModal = false;
		pendingDeleteFieldIndex = null;
		fields = fields.filter((_, i) => i !== index);
		updateFieldOrders();
	}

	function cancelDeleteField() {
		showDeleteFieldModal = false;
		pendingDeleteFieldIndex = null;
	}

	function handleMoveField(index: number, direction: 'up' | 'down') {
		const newIndex = direction === 'up' ? index - 1 : index + 1;
		if (newIndex < 0 || newIndex >= fields.length) return;

		const temp = fields[index];
		const newField = fields[newIndex];
		if (!temp || !newField) return;
		fields[index] = newField;
		fields[newIndex] = temp;

		updateFieldOrders();
	}

	function handleSaveField(field: FormField) {
		if (editingFieldIndex === -1) {
			// Add new field
			fields = [...fields, field];
		} else {
			// Update existing field
			fields[editingFieldIndex] = field;
			fields = [...fields];
		}

		updateFieldOrders();
		showFieldEditor = false;
		editingField = null;
		editingFieldIndex = -1;
	}

	function handleCancelFieldEdit() {
		showFieldEditor = false;
		editingField = null;
		editingFieldIndex = -1;
	}

	function updateFieldOrders() {
		fields = fields.map((field, index) => ({
			...field,
			order: index
		}));
	}

	async function handleSaveForm() {
		if (!formData.title) {
			saveError = 'Please enter a form title';
			return;
		}

		isSaving = true;
		saveError = '';

		try {
			const dataToSave = {
				...formData,
				fields: fields.map(
					({ id: _id, created_at: _created_at, updated_at: _updated_at, ...field }) => field
				)
			};

			if (props.isEditing && props.form?.id) {
				await updateForm(props.form.id, dataToSave);
			} else {
				await createForm(dataToSave);
			}

			props.onsave?.();
		} catch (err) {
			saveError = err instanceof Error ? err.message : 'Failed to save form';
		} finally {
			isSaving = false;
		}
	}

	function handleCancel() {
		props.oncancel?.();
	}
</script>

<div class="form-builder">
	{#if !showFieldEditor}
		<div class="builder-header">
			<h2>{props.isEditing ? 'Edit Form' : 'Create New Form'}</h2>
		</div>

		<div class="form-settings">
			<div class="settings-section">
				<h3>Form Details</h3>

				<div class="form-group">
					<label for="form-title">Form Title *</label>
					<input
						id="form-title"
						type="text"
						bind:value={formData.title}
						placeholder="Enter form title"
						class="form-input"
					/>
				</div>

				<div class="form-group">
					<label for="form-description">Description</label>
					<textarea
						id="form-description"
						bind:value={formData.description}
						placeholder="Optional form description"
						class="form-input"
						rows="3"
					></textarea>
				</div>
			</div>

			<div class="settings-section">
				<h3>Form Settings</h3>

				<div class="form-group">
					<label for="success-message">Success Message</label>
					<input
						id="success-message"
						type="text"
						bind:value={formData.settings.success_message}
						placeholder="Thank you message"
						class="form-input"
					/>
				</div>

				<div class="form-group">
					<label for="submit-text">Submit Button Text</label>
					<input
						id="submit-text"
						type="text"
						bind:value={formData.settings.submit_text}
						placeholder="Submit"
						class="form-input"
					/>
				</div>

				<div class="form-group">
					<label for="send-email" class="checkbox-label">
						<input id="send-email" type="checkbox" bind:checked={formData.settings.send_email} />
						<span>Send email notifications</span>
					</label>
				</div>

				{#if formData.settings?.send_email}
					<div class="form-group">
						<label for="email-to">Send To Email</label>
						<input
							id="email-to"
							type="email"
							bind:value={formData.settings.email_to}
							placeholder="admin@example.com"
							class="form-input"
						/>
					</div>
				{/if}
			</div>

			<!-- ICT 7 Fix: Advanced Integration Settings -->
			<div class="settings-section">
				<h3>Integrations</h3>

				<div class="form-group">
					<label for="redirect-url">Redirect URL (After Submission)</label>
					<input
						id="redirect-url"
						type="url"
						bind:value={formData.settings.redirect_url}
						placeholder="https://example.com/thank-you"
						class="form-input"
					/>
					<small class="help-text">Leave empty to show success message on the same page</small>
				</div>

				<div class="form-group">
					<label for="webhook-url">Webhook URL</label>
					<input
						id="webhook-url"
						type="url"
						bind:value={formData.settings.webhook_url}
						placeholder="https://example.com/webhook"
						class="form-input"
					/>
					<small class="help-text">Receive form submissions via HTTP POST to an external URL</small>
				</div>
			</div>
		</div>

		<div class="fields-section">
			<div class="section-header">
				<h3>Form Fields</h3>
			</div>

			{#if fields.length === 0}
				<div class="empty-fields">
					<p>No fields added yet. Add your first field to get started.</p>
				</div>
			{:else}
				<div class="fields-list">
					{#each fields as field, index (field.name)}
						<div class="field-item">
							<div class="field-info">
								<div class="field-type-badge">
									{fieldTypeMap[field.field_type] || field.field_type}
								</div>
								<div class="field-details">
									<strong>{field.label}</strong>
									<span class="field-name">{field.name}</span>
									{#if field.required}
										<span class="required-badge">Required</span>
									{/if}
								</div>
							</div>

							<div class="field-actions">
								<button
									class="btn-icon"
									onclick={() => handleMoveField(index, 'up')}
									disabled={index === 0}
									title="Move up"
								>
									<IconArrowUp size={16} aria-hidden="true" />
								</button>
								<button
									class="btn-icon"
									onclick={() => handleMoveField(index, 'down')}
									disabled={index === fields.length - 1}
									title="Move down"
								>
									<IconArrowDown size={16} aria-hidden="true" />
								</button>
								<button class="btn-icon" onclick={() => handleEditField(index)} title="Edit">
									<IconPencil size={16} aria-hidden="true" />
								</button>
								<button
									class="btn-icon btn-danger"
									onclick={() => handleDeleteField(index)}
									title="Delete"
								>
									<IconTrash size={16} aria-hidden="true" />
								</button>
							</div>
						</div>
					{/each}
				</div>
			{/if}

			<div class="add-field-section">
				<h4>Add Field</h4>
				<div class="field-types-grid">
					{#each availableFieldTypes as { type, label } (type)}
						<button class="field-type-button" onclick={() => handleAddField(type)}>
							{label}
						</button>
					{/each}
				</div>
			</div>
		</div>

		{#if saveError}
			<div class="error-message">{saveError}</div>
		{/if}

		<div class="builder-actions">
			<button class="btn btn-secondary" onclick={handleCancel}>Cancel</button>
			<button class="btn btn-primary" onclick={handleSaveForm} disabled={isSaving}>
				{isSaving ? 'Saving...' : props.isEditing ? 'Update Form' : 'Create Form'}
			</button>
		</div>
	{:else}
		<FieldEditor
			field={editingField}
			availableFields={fields.filter((_, i) => i !== editingFieldIndex)}
			onsave={handleSaveField}
			oncancel={handleCancelFieldEdit}
		/>
	{/if}
</div>

<ConfirmationModal
	isOpen={showDeleteFieldModal}
	title="Delete field?"
	message="Are you sure you want to delete this field?"
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteField}
	onCancel={cancelDeleteField}
/>

<style>
	.form-builder {
		max-width: 900px;
		margin: 0 auto;
		padding: 0;
	}

	.builder-header h2 {
		font-size: 1.5rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 2rem 0;
	}

	.form-settings {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		margin-bottom: 3rem;
	}

	.settings-section {
		background: rgba(230, 184, 0, 0.05);
		border: 1px solid rgba(230, 184, 0, 0.1);
		padding: 1.5rem;
		border-radius: 10px;
	}

	.settings-section h3 {
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0 0 1rem 0;
	}

	.form-group {
		margin-bottom: 1rem;
	}

	.form-group:last-child {
		margin-bottom: 0;
	}

	.form-group label {
		display: block;
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--text-secondary, #8b949e);
		margin-bottom: 0.5rem;
	}

	/* 2026 Mobile-First: 44px touch targets, 16px font */
	.form-input {
		width: 100%;
		padding: 0.75rem 1rem;
		min-height: 44px; /* Touch target */
		background: #0f172a;
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 8px;
		font-size: 1rem; /* 16px prevents iOS zoom */
		color: #e2e8f0;
		touch-action: manipulation;
		-webkit-appearance: none;
		appearance: none;
	}

	.form-input:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
	}

	.checkbox-label {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		cursor: pointer;
		color: var(--text-secondary, #8b949e);
		min-height: 44px; /* Touch target */
		padding: 0.5rem 0;
		touch-action: manipulation;
	}

	.checkbox-label input {
		cursor: pointer;
		width: 20px;
		height: 20px;
		min-width: 20px;
	}

	.help-text {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin-top: 0.25rem;
	}

	.fields-section {
		background: var(--bg-elevated, #161b22);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 10px;
		padding: 1.5rem;
		margin-bottom: 2rem;
	}

	.section-header {
		margin-bottom: 1.5rem;
	}

	.section-header h3 {
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.empty-fields {
		text-align: center;
		padding: 3rem 1rem;
		color: var(--text-secondary, #8b949e);
		background: rgba(230, 184, 0, 0.05);
		border-radius: 8px;
	}

	.fields-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin-bottom: 2rem;
	}

	.field-item {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem;
		background: rgba(230, 184, 0, 0.05);
		border: 1px solid rgba(230, 184, 0, 0.1);
		border-radius: 8px;
	}

	.field-info {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex: 1;
	}

	.field-type-badge {
		background: rgba(230, 184, 0, 0.2);
		color: var(--primary-400, #ffd11a);
		padding: 0.25rem 0.75rem;
		border-radius: 9999px;
		font-size: 0.75rem;
		font-weight: 500;
		white-space: nowrap;
	}

	.field-details {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.field-details strong {
		color: var(--text-primary, #f0f6fc);
	}

	.field-name {
		font-size: 0.75rem;
		color: var(--text-secondary, #8b949e);
		font-family: monospace;
	}

	.required-badge {
		background: rgba(248, 81, 73, 0.2);
		color: var(--error-emphasis, #f85149);
		padding: 0.125rem 0.5rem;
		border-radius: 9999px;
		font-size: 0.625rem;
		font-weight: 500;
	}

	.field-actions {
		display: flex;
		gap: 0.5rem;
	}

	/* 2026 Mobile-First: 44px touch targets for icon buttons */
	.btn-icon {
		background: none;
		border: none;
		font-size: 1.25rem;
		cursor: pointer;
		padding: 0.5rem;
		min-width: 44px; /* Touch target */
		min-height: 44px; /* Touch target */
		display: flex;
		align-items: center;
		justify-content: center;
		opacity: 0.7;
		transition: opacity 0.2s;
		touch-action: manipulation;
	}

	.btn-icon:hover:not(:disabled) {
		opacity: 1;
	}

	.btn-icon:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	.btn-danger:hover {
		filter: brightness(0.9);
	}

	.add-field-section {
		margin-top: 2rem;
	}

	.add-field-section h4 {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--text-secondary, #8b949e);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin: 0 0 1rem 0;
	}

	.field-types-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 0.75rem;
	}

	.field-type-button {
		padding: 1rem;
		min-height: 44px; /* Touch target */
		background: #0f172a;
		border: 1px solid rgba(230, 184, 0, 0.2);
		border-radius: 8px;
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--text-primary, #f0f6fc);
		cursor: pointer;
		transition: all 0.2s;
		touch-action: manipulation;
	}

	.field-type-button:hover {
		background: rgba(230, 184, 0, 0.1);
		border-color: var(--primary-500, #e6b800);
		color: var(--primary-400, #ffd11a);
	}

	.error-message {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		padding: 1rem;
		border-radius: 8px;
		margin-bottom: 1.5rem;
		font-size: 0.875rem;
		border: 1px solid rgba(248, 81, 73, 0.2);
	}

	/* 2026 Mobile-First: Safe area insets and full-width buttons on mobile */
	.builder-actions {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-top: 2rem;
		padding-bottom: env(safe-area-inset-bottom, 0);
		border-top: 1px solid rgba(230, 184, 0, 0.1);
	}

	@media (min-width: 640px) {
		.builder-actions {
			flex-direction: row;
			justify-content: flex-end;
			gap: 1rem;
		}
	}

	.btn {
		padding: 0.875rem 1.5rem;
		min-height: 48px; /* Enhanced touch target */
		border-radius: 8px;
		font-size: 1rem; /* 16px prevents iOS zoom */
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
		border: none;
		width: 100%;
		touch-action: manipulation;
	}

	@media (min-width: 640px) {
		.btn {
			width: auto;
		}
	}

	.btn-primary {
		background: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
	}

	.btn-primary:hover:not(:disabled) {
		transform: translateY(-1px);
		box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
	}

	.btn-secondary {
		background: rgba(230, 184, 0, 0.1);
		color: var(--primary-400, #ffd11a);
		border: 1px solid rgba(230, 184, 0, 0.2);
	}

	.btn-secondary:hover {
		background: rgba(230, 184, 0, 0.2);
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
