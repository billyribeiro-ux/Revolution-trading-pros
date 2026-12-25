<!--
	URL: /admin/products
-->

<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { productsApi, AdminApiError, type Product } from '#lib/api/admin.js';
	import ConfirmationModal from '#lib/components/admin/ConfirmationModal.svelte';
	import SkeletonLoader from '#lib/components/SkeletonLoader.svelte';
	import {
		IconPlus,
		IconEdit,
		IconTrash,
		IconBook,
		IconChartLine,
		IconCrown,
		IconShoppingCart,
		IconRefresh,
		IconSearch
	} from '#lib/icons/index.js';

	// Svelte 5 state runes
	let loading = $state(true);
	let products = $state<Product[]>([]);
	let error = $state('');
	let selectedType = $state('all');
	let searchQuery = $state('');
	let deleting = $state<number | null>(null);
	let showDeleteModal = $state(false);
	let pendingDelete = $state<{ id: number; name: string } | null>(null);

	// Product type configuration
	const productTypes = [
		{ value: 'all', label: 'All Products', icon: IconShoppingCart },
		{ value: 'course', label: 'Courses', icon: IconBook },
		{ value: 'indicator', label: 'Indicators', icon: IconChartLine },
		{ value: 'membership', label: 'Memberships', icon: IconCrown }
	] as const;

	// Derived state for filtered products (client-side search)
	let filteredProducts = $derived(
		products.filter((product) => {
			if (!searchQuery.trim()) return true;
			const query = searchQuery.toLowerCase();
			return (
				product.name.toLowerCase().includes(query) ||
				product.description?.toLowerCase().includes(query) ||
				product.slug.toLowerCase().includes(query)
			);
		})
	);

	// Product count by type (derived)
	let productCountByType = $derived(
		products.reduce(
			(acc, product) => {
				acc[product.type] = (acc[product.type] || 0) + 1;
				return acc;
			},
			{} as Record<string, number>
		)
	);

	// Total count for display
	let totalCount = $derived(filteredProducts.length);

	// Load products from API
	async function loadProducts() {
		loading = true;
		error = '';
		try {
			const params: Record<string, string> = {};
			if (selectedType !== 'all') {
				// FIX-2026-04-26 (P0-4): backend `ProductListQuery` expects
				// `product_type`, not `type`. The previous param was silently
				// dropped, so the type filter never worked.
				params.product_type = selectedType;
			}
			const response = await productsApi.list(params);
			products = response.data || [];
		} catch (err) {
			if (err instanceof AdminApiError) {
				if (err.status === 401) {
					goto('/login');
					return;
				}
				error = err.message;
			} else {
				error = 'Failed to load products';
			}
			console.error('Failed to load products:', err);
		} finally {
			loading = false;
		}
	}

	function selectProductType(type: string) {
		if (selectedType === type) return;

		selectedType = type;
		void loadProducts();
	}

	// Delete product with confirmation
	function deleteProduct(id: number, name: string) {
		pendingDelete = { id, name };
		showDeleteModal = true;
	}

	async function confirmDeleteProduct() {
		if (!pendingDelete) return;
		showDeleteModal = false;
		const { id } = pendingDelete;
		pendingDelete = null;
		deleting = id;
		try {
			await productsApi.delete(id);
			// Remove from local state immediately for better UX
			products = products.filter((p) => p.id !== id);
		} catch (err) {
			if (err instanceof AdminApiError) {
				error = `Failed to delete: ${err.message}`;
			} else {
				error = 'Failed to delete product';
			}
			console.error('Delete failed:', err);
		} finally {
			deleting = null;
		}
	}

	// Toggle product active status
	async function toggleActive(product: Product) {
		try {
			await productsApi.update(product.id, {
				is_active: !product.is_active
			});
			// Update local state
			const index = products.findIndex((p) => p.id === product.id);
			if (index !== -1) {
				products[index] = { ...products[index], is_active: !product.is_active };
				products = [...products]; // Trigger reactivity
			}
		} catch (err) {
			error = 'Failed to update product status';
			console.error(err);
		}
	}

	// Helper functions
	function getTypeIcon(type: string) {
		const typeMap: Record<string, typeof IconBook> = {
			course: IconBook,
			indicator: IconChartLine,
			membership: IconCrown,
			bundle: IconShoppingCart
		};
		return typeMap[type] || IconShoppingCart;
	}

	function formatPrice(price: number | null | undefined, salePrice?: number | null) {
		const safePrice =
			typeof price === 'number' && Number.isFinite(price) ? price : Number(price ?? 0) || 0;
		const safeSale =
			salePrice !== null && salePrice !== undefined && Number.isFinite(Number(salePrice))
				? Number(salePrice)
				: null;
		if (safeSale !== null && safeSale > 0 && safeSale < safePrice) {
			return { original: `$${safePrice.toFixed(2)}`, sale: `$${safeSale.toFixed(2)}` };
		}
		return { original: `$${safePrice.toFixed(2)}`, sale: null };
	}

	onMount(() => {
		void loadProducts();
	});
</script>

<svelte:head>
	<title>Products Management | Admin</title>
</svelte:head>

<div class="admin-products">
	<div class="admin-page-container">
		<header class="page-header">
			<h1>Products Management</h1>
			<p class="subtitle">Manage courses, indicators, and memberships</p>
			<div class="header-actions">
				<div class="search-box">
					<IconSearch size={18} />
					<input
						autocomplete="off"
						id="search-products"
						name="search-products"
						type="text"
						placeholder="Search products..."
						bind:value={searchQuery}
					/>
				</div>
				<button class="btn-secondary" onclick={() => loadProducts()} disabled={loading}>
					<IconRefresh size={18} class={loading ? 'spinning' : ''} />
					Refresh
				</button>
				<button class="btn-primary" onclick={() => goto('/admin/products/create')}>
					<IconPlus size={18} />
					Add Product
				</button>
			</div>
		</header>

		<!-- Type Filter Bar -->
		<div class="filter-bar">
			<div class="type-filter">
				{#each productTypes as type (type.value)}
					{const Icon = $derived(type.icon)}
					<button
						class={{ 'type-btn': true, active: selectedType === type.value }}
						onclick={() => selectProductType(type.value)}
					>
						<Icon size={18} />
						{type.label}
						{#if type.value !== 'all' && productCountByType[type.value]}
							<span class="count-badge">{productCountByType[type.value]}</span>
						{/if}
					</button>
				{/each}
			</div>
		</div>

		<!-- Results summary -->
		{#if !loading && products.length > 0}
			<div class="results-summary">
				Showing {totalCount} of {products.length} products
				{#if searchQuery}
					<span class="search-term">matching "{searchQuery}"</span>
				{/if}
			</div>
		{/if}

		<!-- Error Alert -->
		{#if error}
			<div class="alert error">
				<span>{error}</span>
				<button class="alert-dismiss" onclick={() => (error = '')}>Dismiss</button>
			</div>
		{/if}

		{#if loading}
			<!-- Skeleton mirrors the product card grid to avoid CLS -->
			<SkeletonLoader variant="card" count={6} columns={3} />
		{:else if filteredProducts.length === 0}
			<div class="empty-state">
				<IconShoppingCart size={64} stroke={1} />
				<h3>No products found</h3>
				{#if searchQuery}
					<p>No products match your search "{searchQuery}"</p>
					<button class="btn-secondary" onclick={() => (searchQuery = '')}>Clear Search</button>
				{:else}
					<p>Create your first {selectedType === 'all' ? 'product' : selectedType}</p>
					<button class="btn-primary" onclick={() => goto('/admin/products/create')}>
						<IconPlus size={18} />
						Add Product
					</button>
				{/if}
			</div>
		{:else}
			<div class="products-grid">
				{#each filteredProducts as product (product.id)}
					{const TypeIcon = $derived(getTypeIcon(product.type))}
					{const pricing = $derived(formatPrice(product.price, product.sale_price))}
					<div class={{ 'product-card': true, deleting: deleting === product.id }}>
						<div class="product-header">
							<div class="product-type-badge">
								<TypeIcon size={14} />
								{product.type}
							</div>
							<button
								class={{ 'status-toggle': true, active: product.is_active }}
								onclick={() => toggleActive(product)}
								title={product.is_active ? 'Click to deactivate' : 'Click to activate'}
							>
								{#if product.is_active}
									<span class="status-badge active">Active</span>
								{:else}
									<span class="status-badge inactive">Inactive</span>
								{/if}
							</button>
						</div>

						{#if product.thumbnail}
							<div class="product-thumbnail">
								<img
									src={product.thumbnail}
									alt={product.name}
									width="360"
									height="160"
									loading="lazy"
								/>
							</div>
						{/if}

						<div class="product-content">
							<h3>{product.name}</h3>
							<p class="slug">/{product.slug}</p>
							{#if product.description}
								<p class="description">{product.description}</p>
							{/if}
							<div class="product-price">
								{#if pricing.sale}
									<span class="original-price">{pricing.original}</span>
									<span class="sale-price">{pricing.sale}</span>
								{:else}
									<span class="price-badge">{pricing.original}</span>
								{/if}
							</div>
						</div>

						<div class="product-actions">
							<button
								class="action-btn edit"
								onclick={() => goto(`/admin/products/${product.id}/edit`)}
								title="Edit"
							>
								<IconEdit size={16} />
								Edit
							</button>
							<button
								class="action-btn delete"
								onclick={() => deleteProduct(product.id, product.name)}
								disabled={deleting === product.id}
								title="Delete"
							>
								{#if deleting === product.id}
									<div class="btn-spinner"></div>
								{:else}
									<IconTrash size={16} />
								{/if}
								Delete
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
	<!-- End admin-page-container -->
</div>

<ConfirmationModal
	isOpen={showDeleteModal}
	title="Delete Product"
	message={pendingDelete ? `Delete "${pendingDelete.name}"? This action cannot be undone.` : ''}
	confirmText="Delete"
	variant="danger"
	onConfirm={confirmDeleteProduct}
	onCancel={() => {
		showDeleteModal = false;
		pendingDelete = null;
	}}
/>

<style>
	/* ═══════════════════════════════════════════════════════════════════════════
	 * RTP ADMIN PRODUCTS - Product-Specific Styles Only
	 * Layout styles inherited from admin-page-layout.css
	 * ═══════════════════════════════════════════════════════════════════════════ */

	/* ═══════════════════════════════════════════════════════════════════════════
	 * TYPE FILTER
	 * ═══════════════════════════════════════════════════════════════════════════ */

	.type-filter {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		justify-content: center;
	}

	.type-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		background: var(--bg-hover, #252b33);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		color: var(--text-secondary, #8b949e);
		font-weight: 500;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.type-btn:hover {
		background: var(--bg-hover, #252b33);
		border-color: var(--border-default, #30363d);
	}

	.type-btn.active {
		background: var(--admin-btn-primary-bg, var(--primary-500));
		border-color: transparent;
		color: var(--admin-btn-primary-text, var(--bg-base));
	}

	.count-badge {
		background: rgba(255, 255, 255, 0.2);
		padding: 0.125rem 0.5rem;
		border-radius: 10px;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.results-summary {
		text-align: center;
		color: var(--text-tertiary, #6e7681);
		font-size: 0.875rem;
		margin-bottom: 1.5rem;
	}

	.search-term {
		color: var(--primary-400, #ffd11a);
	}

	/* ═══════════════════════════════════════════════════════════════════════════
	 * ALERT STYLES
	 * ═══════════════════════════════════════════════════════════════════════════ */

	.alert {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem 1.5rem;
		border-radius: 8px;
		margin-bottom: 1.5rem;
	}

	.alert.error {
		background: rgba(248, 81, 73, 0.1);
		border: 1px solid rgba(248, 81, 73, 0.3);
		color: var(--error-emphasis, #f85149);
	}

	.alert-dismiss {
		background: transparent;
		border: 1px solid rgba(248, 81, 73, 0.3);
		color: var(--error-emphasis, #f85149);
		padding: 0.375rem 0.75rem;
		border-radius: 4px;
		cursor: pointer;
		font-size: 0.75rem;
		font-weight: 500;
		transition: all 0.2s;
	}

	.alert-dismiss:hover {
		background: rgba(248, 81, 73, 0.2);
	}

	/* ═══════════════════════════════════════════════════════════════════════════
	 * PRODUCTS GRID & CARDS
	 * ═══════════════════════════════════════════════════════════════════════════ */

	/* ═══════════════════════════════════════════════════════════════════════════
	 * UTILITY ANIMATIONS
	 * ═══════════════════════════════════════════════════════════════════════════ */

	:global(.spinning) {
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.products-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 1.5rem;
	}

	.product-card {
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		overflow: hidden;
		transition: all 0.3s;
	}

	.product-card:hover {
		box-shadow: 0 12px 24px rgba(0, 0, 0, 0.3);
		border-color: var(--border-default, #30363d);
	}

	.product-card.deleting {
		opacity: 0.5;
		pointer-events: none;
	}

	.product-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem 1.25rem;
		background: var(--bg-base, #0d1117);
		border-bottom: 1px solid var(--border-muted, #21262d);
	}

	.product-thumbnail {
		height: 160px;
		overflow: hidden;
		background: var(--bg-base, #0d1117);
	}

	.product-thumbnail img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.status-toggle {
		background: transparent;
		border: none;
		cursor: pointer;
		padding: 0;
		transition: all 0.2s;
	}

	.status-toggle:hover {
		transform: scale(1.05);
	}

	/* Product type badge - matches Price/Type badges style */
	.product-type-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.375rem 0.75rem;
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-400, #ffd11a);
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: capitalize;
	}

	.status-badge.active {
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
	}

	.status-badge.inactive {
		background: var(--bg-hover, #252b33);
		color: var(--text-secondary, #8b949e);
	}

	.product-content {
		padding: 1.25rem;
	}

	.product-content h3 {
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin-bottom: 0.25rem;
	}

	.slug {
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 0.75rem;
		font-family: monospace;
	}

	.description {
		color: var(--text-secondary, #8b949e);
		font-size: 0.875rem;
		line-height: 1.5;
		margin-bottom: 1rem;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.product-price {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	/* Price badge - matches Price/Type badges style */
	.price-badge {
		display: inline-block;
		padding: 0.375rem 0.75rem;
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-400, #ffd11a);
		border-radius: 6px;
		font-size: 1rem;
		font-weight: 700;
		color: var(--primary-500);
	}

	.original-price {
		font-size: 0.875rem;
		color: var(--text-tertiary, #6e7681);
		text-decoration: line-through;
	}

	.sale-price {
		display: inline-block;
		padding: 0.375rem 0.75rem;
		background: rgba(63, 185, 80, 0.15);
		color: var(--success-emphasis, #3fb950);
		border-radius: 6px;
		font-size: 1rem;
		font-weight: 700;
	}

	.product-actions {
		display: flex;
		gap: 0.5rem;
		padding: 1rem 1.25rem;
		background: var(--bg-base, #0d1117);
		border-top: 1px solid var(--border-muted, #21262d);
	}

	.action-btn {
		flex: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.5rem 0.75rem;
		border-radius: 6px;
		font-weight: 500;
		border: none;
		cursor: pointer;
		transition: all 0.2s;
		font-size: 0.875rem;
	}

	.action-btn.edit {
		background: rgba(230, 184, 0, 0.15);
		color: var(--primary-400, #ffd11a);
		border: 1px solid rgba(230, 184, 0, 0.3);
	}

	.action-btn.edit:hover {
		background: rgba(230, 184, 0, 0.25);
		border-color: rgba(230, 184, 0, 0.5);
	}

	.action-btn.delete {
		background: rgba(248, 81, 73, 0.1);
		color: var(--error-emphasis, #f85149);
		border: 1px solid rgba(248, 81, 73, 0.3);
	}

	.action-btn.delete:hover:not(:disabled) {
		background: rgba(248, 81, 73, 0.2);
		border-color: rgba(248, 81, 73, 0.5);
	}

	.action-btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.btn-spinner {
		width: 16px;
		height: 16px;
		border: 2px solid rgba(248, 113, 113, 0.3);
		border-top-color: #f87171;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	/* ═══════════════════════════════════════════════════════════════════════════
	 * RESPONSIVE
	 * ═══════════════════════════════════════════════════════════════════════════ */

	@media (max-width: 767.98px) {
		.type-filter {
			gap: 0.5rem;
		}

		.products-grid {
			grid-template-columns: 1fr;
		}

		.product-card {
			margin: 0;
		}
	}

	@media (max-width: 479.98px) {
		.type-filter {
			flex-direction: column;
			width: 100%;
		}

		.type-btn {
			width: 100%;
			justify-content: center;
		}

		.product-actions {
			flex-direction: column;
		}

		.action-btn {
			width: 100%;
		}
	}
</style>
