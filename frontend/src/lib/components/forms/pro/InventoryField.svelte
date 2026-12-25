<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { SvelteMap } from 'svelte/reactivity';

	/**
	 * InventoryField Component (FluentForms 6.1.8 - December 2025)
	 *
	 * Inventory management for product selection fields.
	 * Tracks stock levels, prevents overselling, and shows availability status.
	 */

	interface ProductOption {
		id: string;
		name: string;
		price: number;
		stock: number;
		maxPerOrder?: number;
		image?: string;
		sku?: string;
		lowStockThreshold?: number;
	}

	interface SelectionValue {
		productId: string;
		quantity: number;
	}

	interface SelectedProduct extends SelectionValue {
		product: ProductOption;
	}

	interface Props {
		name: string;
		products: ProductOption[];
		value?: SelectionValue[];
		label?: string;
		required?: boolean;
		disabled?: boolean;
		showStock?: boolean;
		showPrice?: boolean;
		showSku?: boolean;
		allowMultiple?: boolean;
		currency?: string;
		layout?: 'list' | 'grid' | 'compact';
		columns?: number;
		error?: string;
		onchange?: (selection: SelectedProduct[]) => void;
	}

	let {
		name,
		products = [],
		value = $bindable<SelectionValue[]>([]),
		label = 'Select Products',
		required = false,
		disabled = false,
		showStock = true,
		showPrice = true,
		showSku = false,
		allowMultiple = true,
		currency = 'USD',
		layout = 'list',
		columns = 2,
		error = '',
		onchange
	}: Props = $props();

	const selections = $derived(
		new SvelteMap<string, number>(value.map((item) => [item.productId, item.quantity] as const))
	);

	function getStockStatus(product: ProductOption): 'in-stock' | 'low-stock' | 'out-of-stock' {
		if (product.stock <= 0) return 'out-of-stock';
		const threshold = product.lowStockThreshold ?? 5;
		if (product.stock <= threshold) return 'low-stock';
		return 'in-stock';
	}

	function getStockLabel(product: ProductOption): string {
		const status = getStockStatus(product);
		if (status === 'out-of-stock') return 'Out of Stock';
		if (status === 'low-stock') return `Only ${product.stock} left`;
		return `${product.stock} in stock`;
	}

	function getMaxQuantity(product: ProductOption): number {
		const availableStock = product.stock;
		const maxPerOrder = product.maxPerOrder ?? availableStock;
		return Math.min(availableStock, maxPerOrder);
	}

	function handleQuantityChange(product: ProductOption, quantity: number) {
		if (disabled) return;

		const maxQty = getMaxQuantity(product);
		const nextQuantity = quantity <= 0 ? 0 : Math.min(quantity, maxQty);
		let nextValue: SelectionValue[] = allowMultiple
			? value.filter((item) => item.productId !== product.id)
			: [];

		if (nextQuantity > 0) {
			nextValue = [...nextValue, { productId: product.id, quantity: nextQuantity }];
		}

		value = nextValue;
		notifyChange(nextValue);
	}

	function handleCheckboxChange(product: ProductOption, checked: boolean) {
		handleQuantityChange(product, checked ? 1 : 0);
	}

	function incrementQuantity(product: ProductOption) {
		const current = selections.get(product.id) ?? 0;
		handleQuantityChange(product, current + 1);
	}

	function decrementQuantity(product: ProductOption) {
		const current = selections.get(product.id) ?? 0;
		handleQuantityChange(product, current - 1);
	}

	function notifyChange(nextValue: SelectionValue[] = value) {
		if (onchange) {
			const selection = nextValue
				.map(({ productId, quantity }) => {
					const product = products.find((p) => p.id === productId);
					return product ? { productId, quantity, product } : null;
				})
				.filter((item): item is NonNullable<typeof item> => item !== null);
			onchange(selection);
		}
	}

	function formatPrice(price: number): string {
		return new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency: currency
		}).format(price);
	}

	const totalAmount = $derived.by(() => {
		let total = 0;
		for (const [productId, quantity] of selections) {
			const product = products.find((p) => p.id === productId);
			if (product) {
				total += product.price * quantity;
			}
		}
		return total;
	});

	const totalItems = $derived.by(() => {
		let count = 0;
		for (const quantity of selections.values()) {
			count += quantity;
		}
		return count;
	});

	const fieldClass = $derived({
		'inventory-field': true,
		disabled,
		'has-error': Boolean(error)
	});

	const productsContainerClass = $derived([
		'products-container',
		layout === 'grid' && 'layout-grid',
		layout === 'compact' && 'layout-compact'
	]);

	function getProductItemClass(
		isSelected: boolean,
		stockStatus: 'in-stock' | 'low-stock' | 'out-of-stock'
	) {
		return [
			'product-item',
			isSelected && 'selected',
			stockStatus === 'out-of-stock' && 'out-of-stock'
		];
	}

	function getStockBadgeClass(stockStatus: 'in-stock' | 'low-stock' | 'out-of-stock') {
		return ['stock-badge', stockStatus];
	}
</script>

<div class={fieldClass}>
	<div class="field-header">
		<label class="field-label" for="{name}-products">
			{label}
			{#if required}
				<span class="required-marker">*</span>
			{/if}
		</label>
	</div>

	<div
		id="{name}-products"
		class={productsContainerClass}
		style:--columns={columns}
		role="group"
		aria-label={label}
	>
		{#each products as product (product.id)}
			{const stockStatus = $derived(getStockStatus(product))}
			{const isSelected = $derived(selections.has(product.id))}
			{const quantity = $derived(selections.get(product.id) ?? 0)}
			{const maxQty = $derived(getMaxQuantity(product))}

			<div class={getProductItemClass(isSelected, stockStatus)}>
				{#if product.image}
					<div class="product-image">
						<img src={product.image} alt={product.name} loading="lazy" width="60" height="60" />
					</div>
				{/if}

				<div class="product-info">
					<div class="product-header">
						<h4 class="product-name">{product.name}</h4>
						{#if showSku && product.sku}
							<span class="product-sku">SKU: {product.sku}</span>
						{/if}
					</div>

					<div class="product-meta">
						{#if showPrice}
							<span class="product-price">{formatPrice(product.price)}</span>
						{/if}
						{#if showStock}
							<span class={getStockBadgeClass(stockStatus)}>
								{getStockLabel(product)}
							</span>
						{/if}
					</div>
				</div>

				<div class="product-actions">
					{#if stockStatus === 'out-of-stock'}
						<span class="unavailable-label">Unavailable</span>
					{:else if allowMultiple}
						<div class="quantity-selector">
							<button
								type="button"
								class="qty-btn"
								onclick={() => decrementQuantity(product)}
								disabled={disabled || quantity <= 0}
								aria-label="Decrease quantity"
							>
								<Icon name="IconMinus" size={16} />
							</button>
							<input
								type="number"
								class="qty-input"
								value={quantity}
								min="0"
								max={maxQty}
								oninput={(e: Event) =>
									handleQuantityChange(product, parseInt((e.target as HTMLInputElement).value) || 0)
								}
								{disabled}
							/>
							<button
								type="button"
								class="qty-btn"
								onclick={() => incrementQuantity(product)}
								disabled={disabled || quantity >= maxQty}
								aria-label="Increase quantity"
							>
								<Icon name="IconPlus" size={16} />
							</button>
						</div>
						{#if isSelected}
							<span class="line-total">{formatPrice(product.price * quantity)}</span>
						{/if}
					{:else}
						<label class="radio-label">
							<input
								type="radio"
								name="{name}_selection"
								value={product.id}
								checked={isSelected}
								onchange={(e: Event) =>
									handleCheckboxChange(product, (e.target as HTMLInputElement).checked)
								}
								{disabled}
							/>
							<span class="radio-custom"></span>
							Select
						</label>
					{/if}
				</div>
			</div>
		{/each}
	</div>

	{#if selections.size > 0}
		<div class="selection-summary">
			<div class="summary-row">
				<span class="summary-label">Selected Items:</span>
				<span class="summary-value">{totalItems}</span>
			</div>
			{#if showPrice}
				<div class="summary-row total">
					<span class="summary-label">Total:</span>
					<span class="summary-value">{formatPrice(totalAmount)}</span>
				</div>
			{/if}
		</div>
	{/if}

	<!-- Hidden inputs for form submission -->
	{#each Array.from(selections.entries()) as [productId, qty], index (productId)}
		<input type="hidden" name="{name}[{index}][product_id]" value={productId} />
		<input type="hidden" name="{name}[{index}][quantity]" value={qty} />
	{/each}

	{#if error}
		<div class="error-message">
			<Icon name="IconAlertCircle" size={14} />
			{error}
		</div>
	{/if}
</div>

<style>
	.inventory-field {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.field-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.field-label {
		font-size: 0.9375rem;
		font-weight: 600;
		color: #374151;
	}

	.required-marker {
		color: var(--error-emphasis, #f85149);
		margin-left: 0.25rem;
	}

	.products-container {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.products-container.layout-grid {
		display: grid;
		grid-template-columns: repeat(var(--columns, 2), 1fr);
		gap: 1rem;
	}

	.products-container.layout-compact .product-item {
		padding: 0.75rem;
	}

	.product-item {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
		background-color: white;
		border: 2px solid #e5e7eb;
		border-radius: 0.75rem;
		transition: all 0.2s;
	}

	.product-item:hover:not(.out-of-stock) {
		border-color: #d1d5db;
	}

	.product-item.selected {
		border-color: #3b82f6;
		background-color: #eff6ff;
	}

	.product-item.out-of-stock {
		opacity: 0.6;
		background-color: #f9fafb;
	}

	.product-image {
		width: 60px;
		height: 60px;
		flex-shrink: 0;
		border-radius: 0.5rem;
		overflow: hidden;
		background-color: #f3f4f6;
	}

	.product-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.product-info {
		flex: 1;
		min-width: 0;
	}

	.product-header {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
	}

	.product-name {
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.product-sku {
		font-size: 0.75rem;
		color: var(--text-secondary, #8b949e);
	}

	.product-meta {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.375rem;
	}

	.product-price {
		font-size: 1rem;
		font-weight: 700;
		color: var(--success-emphasis, #3fb950);
	}

	.stock-badge {
		font-size: 0.75rem;
		padding: 0.125rem 0.5rem;
		border-radius: 9999px;
	}

	.stock-badge.in-stock {
		background-color: #dcfce7;
		color: #166534;
	}

	.stock-badge.low-stock {
		background-color: #fef3c7;
		color: #92400e;
	}

	.stock-badge.out-of-stock {
		background-color: #fee2e2;
		color: #991b1b;
	}

	.product-actions {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.5rem;
	}

	.quantity-selector {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		background-color: #f3f4f6;
		border-radius: 0.5rem;
		padding: 0.25rem;
	}

	.qty-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		background-color: white;
		border: 1px solid #d1d5db;
		border-radius: 0.375rem;
		cursor: pointer;
		color: #374151;
		transition: all 0.15s;
	}

	.qty-btn:hover:not(:disabled) {
		background-color: #f3f4f6;
		border-color: #9ca3af;
	}

	.qty-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.qty-input {
		width: 48px;
		padding: 0.375rem;
		border: none;
		background: transparent;
		text-align: center;
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.qty-input::-webkit-inner-spin-button,
	.qty-input::-webkit-outer-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}

	.line-total {
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
	}

	.unavailable-label {
		font-size: 0.8125rem;
		color: var(--text-secondary, #8b949e);
		font-style: italic;
	}

	.radio-label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
		font-size: 0.875rem;
		color: #374151;
	}

	.radio-label input {
		position: absolute;
		opacity: 0;
	}

	.radio-custom {
		width: 20px;
		height: 20px;
		border: 2px solid #d1d5db;
		border-radius: 50%;
		background-color: white;
		transition: all 0.15s;
	}

	.radio-label input:checked + .radio-custom {
		border-color: #3b82f6;
		background-color: #3b82f6;
		box-shadow: inset 0 0 0 4px white;
	}

	.selection-summary {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1rem;
		background-color: #f9fafb;
		border-radius: 0.5rem;
	}

	.summary-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.summary-label {
		font-size: 0.875rem;
		color: var(--text-tertiary, #6e7681);
	}

	.summary-value {
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.summary-row.total {
		padding-top: 0.5rem;
		border-top: 1px solid #e5e7eb;
	}

	.summary-row.total .summary-label {
		font-weight: 600;
		color: #374151;
	}

	.summary-row.total .summary-value {
		font-size: 1.125rem;
		color: var(--success-emphasis, #3fb950);
	}

	/* Disabled State */
	.disabled {
		opacity: 0.6;
		pointer-events: none;
	}

	/* Error State */
	.has-error .product-item {
		border-color: #fca5a5;
	}

	.error-message {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--error-emphasis, #f85149);
		font-size: 0.8125rem;
	}

	/* Responsive */
	@media (max-width: 639.98px) {
		.products-container.layout-grid {
			grid-template-columns: 1fr;
		}

		.product-item {
			flex-wrap: wrap;
		}

		.product-actions {
			width: 100%;
			flex-direction: row;
			justify-content: space-between;
			align-items: center;
			margin-top: 0.5rem;
			padding-top: 0.5rem;
			border-top: 1px solid #e5e7eb;
		}
	}
</style>
