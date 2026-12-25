<!--
	CloseTradeModal — confirm + capture exit details for an open trade.
	Extracted from +page.svelte (R8-C) — 1 $bindable form prop, 2 callback props.
-->
<script lang="ts">
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import type { RoomTrade } from '#lib/api/room-content.js';

	export interface CloseTradeFormData {
		exit_price: string;
		exit_date: string;
		notes: string;
	}

	interface Props {
		open: boolean;
		closingTrade: RoomTrade | null;
		form: CloseTradeFormData;
		isClosing: boolean;
		isValid: boolean;
		formatCurrency: (value: number | null) => string;
		onClose: () => void;
		onSubmit: () => void;
	}

	let {
		open,
		closingTrade,
		form = $bindable(),
		isClosing,
		isValid,
		formatCurrency,
		onClose,
		onSubmit
	}: Props = $props();
</script>

{#if open && closingTrade}
	<div
		class="modal-overlay"
		onclick={onClose}
		onkeydown={(e) => e.key === 'Escape' && onClose()}
		aria-hidden="true"
	>
		<div
			class="modal"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e: KeyboardEvent) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
			aria-labelledby="close-trade-modal-title"
			tabindex="-1"
		>
			<div class="modal-header">
				<h2 id="close-trade-modal-title">Close Trade: {closingTrade.ticker}</h2>
				<button class="close-btn" onclick={onClose}>
					<IconX size={24} />
				</button>
			</div>
			<form
				class="modal-body"
				onsubmit={(e) => {
					e.preventDefault();
					onSubmit();
				}}
			>
				<div class="trade-summary">
					<div class="trade-summary-row">
						<span class="label">Ticker:</span>
						<span class="value"><strong>{closingTrade.ticker}</strong></span>
					</div>
					<div class="trade-summary-row">
						<span class="label">Direction:</span>
						<span
							class={[
								'value direction-badge',
								{
									long: closingTrade.direction === 'long',
									short: closingTrade.direction === 'short'
								}
							]}
						>
							{closingTrade.direction.toUpperCase()}
						</span>
					</div>
					<div class="trade-summary-row">
						<span class="label">Entry Price:</span>
						<span class="value">{formatCurrency(closingTrade.entry_price)}</span>
					</div>
					<div class="trade-summary-row">
						<span class="label">Entry Date:</span>
						<span class="value">{new Date(closingTrade.entry_date).toLocaleDateString()}</span>
					</div>
				</div>

				<div class="form-row">
					<div class="form-group">
						<label for="exit_price">Exit Price *</label>
						<input
							autocomplete="off"
							id="exit_price"
							name="exit_price"
							type="number"
							step="0.01"
							bind:value={form.exit_price}
							placeholder="145.50"
							required
						/>
					</div>
					<div class="form-group">
						<label for="exit_date">Exit Date</label>
						<input
							autocomplete="off"
							id="exit_date"
							name="exit_date"
							type="date"
							bind:value={form.exit_date}
						/>
					</div>
				</div>

				<div class="form-group full-width">
					<label for="close_notes">Notes</label>
					<textarea
						id="close_notes"
						bind:value={form.notes}
						placeholder="Optional notes about the exit..."
						rows="2"
					></textarea>
				</div>

				<div class="modal-actions">
					<button type="button" class="btn-secondary" onclick={onClose}>Cancel</button>
					<button type="submit" class="btn-primary" disabled={isClosing || !isValid}>
						{isClosing ? 'Closing...' : 'Close Trade'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<style>
	/* Modal */
	.modal-overlay {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: var(--z-modal, 400);
		padding: var(--space-2, 20px);
		isolation: isolate;
	}

	.modal {
		background: var(--bg-elevated, #161b22);
		border-radius: 16px;
		width: 100%;
		max-width: 640px;
		max-height: 90vh;
		overflow-y: auto;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 24px;
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.modal-header h2 {
		font-size: 20px;
		font-weight: 700;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.close-btn {
		background: none;
		border: none;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
		padding: 4px;
	}

	.close-btn:hover {
		color: var(--text-primary, #f0f6fc);
	}

	.modal-body {
		padding: 24px;
	}

	.form-row {
		display: flex;
		gap: 16px;
		margin-bottom: 20px;
	}

	.form-group {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.form-group.full-width {
		margin-bottom: 20px;
	}

	.form-group label {
		font-size: 13px;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
	}

	.form-group input,
	.form-group textarea {
		padding: 12px 14px;
		border: 1.5px solid var(--border-default, #30363d);
		border-radius: 10px;
		font-size: 14px;
		transition: border-color 0.2s;
	}

	.form-group input:focus,
	.form-group textarea:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
	}

	.form-group textarea {
		resize: vertical;
	}

	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		padding-top: 20px;
		border-top: 1px solid var(--border-default, #30363d);
	}

	/* Buttons */
	.btn-primary {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 12px 24px;
		background: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
		border: none;
		border-radius: 10px;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-primary:hover {
		background: var(--primary-500, #e6b800);
	}

	.btn-primary:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.btn-secondary {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 12px 24px;
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
		color: var(--text-tertiary, #6e7681);
		border: none;
		border-radius: 10px;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-secondary:hover {
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
	}

	/* Trade Summary in Modal */
	.trade-summary {
		background: var(--bg-elevated, #161b22);
		border-radius: 10px;
		padding: 16px;
		margin-bottom: 20px;
	}

	.trade-summary-row {
		display: flex;
		justify-content: space-between;
		padding: 8px 0;
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.trade-summary-row:last-child {
		border-bottom: none;
	}

	.trade-summary-row .label {
		color: var(--text-tertiary, #6e7681);
		font-size: 14px;
	}

	.trade-summary-row .value {
		color: var(--text-primary, #f0f6fc);
		font-size: 14px;
	}

	.direction-badge {
		display: inline-block;
		padding: 3px 8px;
		border-radius: 4px;
		font-size: 11px;
		font-weight: 700;
	}

	.direction-badge.long {
		background: var(--success-soft, rgba(46, 160, 67, 0.15));
		color: var(--success-emphasis, #3fb950);
	}

	.direction-badge.short {
		background: var(--bg-elevated, #161b22);
		color: var(--error-emphasis, #f85149);
	}

	@media (max-width: 767.98px) {
		.form-row {
			flex-direction: column;
		}
	}
</style>
