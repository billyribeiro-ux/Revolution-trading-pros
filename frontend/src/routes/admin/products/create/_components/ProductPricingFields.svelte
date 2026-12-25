<script lang="ts">
	/**
	 * R24-C extraction (2026-05-20): price + sale price row. `price` and
	 * `sale_price` are strings (raw <input autocomplete="off" id="productpricingfields-number" name="productpricingfields_number" type="number"> value) — the parent
	 * is responsible for converting + validating before submit. We deliberately
	 * keep the string-typed bind here to preserve "empty string means no value"
	 * semantics (parseFloat('') === NaN in the parent's submit handler).
	 */
	import type { ProductFormData } from './types';

	interface Props {
		formData: ProductFormData;
		getFieldError: (field: string) => string | undefined;
	}

	let { formData = $bindable(), getFieldError }: Props = $props();
</script>

<div class="form-row">
	<div class={['form-group', { 'has-error': getFieldError('price') }]}>
		<label for="price">Price (USD) *</label>
		<div class="price-input">
			<span class="currency">$</span>
			<input
				autocomplete="off"
				id="price"
				name="price"
				type="number"
				bind:value={formData.price}
				placeholder="99.00"
				step="0.01"
				min="0"
			/>
		</div>
		{#if getFieldError('price')}
			<span class="field-error">{getFieldError('price')}</span>
		{/if}
	</div>

	<div class="form-group">
		<label for="sale_price">Sale Price (Optional)</label>
		<div class="price-input">
			<span class="currency">$</span>
			<input
				autocomplete="off"
				id="sale_price"
				name="sale_price"
				type="number"
				bind:value={formData.sale_price}
				placeholder="79.00"
				step="0.01"
				min="0"
			/>
		</div>
	</div>
</div>

<style>
	.form-group {
		margin-bottom: 1.5rem;
	}

	.form-group.has-error input {
		border-color: var(--error-base, #da3633);
	}

	.form-group label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 500;
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.5rem;
		font-size: 0.9375rem;
	}

	.form-group input[type='number'] {
		width: 100%;
		padding: 0.75rem 1rem;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.9375rem;
		transition: all 0.2s;
	}

	.form-group input:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
	}

	.field-error {
		display: block;
		color: var(--error-emphasis, #f85149);
		font-size: 0.8125rem;
		margin-top: 0.375rem;
	}

	.form-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	/* Price Input */
	.price-input {
		position: relative;
		display: flex;
		align-items: center;
	}

	.price-input .currency {
		position: absolute;
		left: 1rem;
		color: var(--info-emphasis, #58a6ff);
		font-weight: 600;
		font-size: 1rem;
	}

	.price-input input {
		padding-left: 2.25rem;
	}

	@media (max-width: 1023.98px) {
		.form-row {
			grid-template-columns: 1fr;
		}
	}
</style>
