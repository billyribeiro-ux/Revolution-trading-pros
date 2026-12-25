<script lang="ts">
	/**
	 * MolliePayment Component (FluentForms Pro 6.1.8)
	 *
	 * Mollie payment integration for European payments.
	 * Supports:
	 * - iDEAL (Netherlands)
	 * - Bancontact (Belgium)
	 * - SOFORT (Germany)
	 * - Credit Cards
	 * - Klarna
	 * - Bank Transfer
	 */

	interface Props {
		profileId: string;
		amount: number;
		currency?: string;
		description?: string;
		redirectUrl?: string;
		webhookUrl?: string;
		locale?: string;
		methods?: string[];
		testMode?: boolean;
		label?: string;
		disabled?: boolean;
		error?: string;
		onpayment?: (result: MolliePaymentResult) => void;
		onerror?: (error: string) => void;
	}

	interface MolliePaymentResult {
		paymentId: string;
		checkoutUrl: string;
		method: string;
		status: string;
	}

	interface PaymentMethod {
		id: string;
		name: string;
		icon: Component<{ size?: number; 'aria-hidden'?: 'true' }>;
		description?: string;
	}

	let {
		profileId,
		amount,
		currency = 'EUR',
		description = 'Payment',
		redirectUrl = '',
		webhookUrl = '',
		locale = 'en_US',
		methods = ['ideal', 'creditcard', 'bancontact', 'sofort', 'klarna'],
		testMode = false,
		label = 'Select Payment Method',
		disabled = false,
		error = '',
		onpayment,
		onerror
	}: Props = $props();

	import Icon from '#lib/components/Icon.svelte';
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import type { Component } from 'svelte';
	import IconBuildingBank from '@tabler/icons-svelte-runes/icons/building-bank';
	import IconCreditCard from '@tabler/icons-svelte-runes/icons/credit-card';
	import IconShoppingCart from '@tabler/icons-svelte-runes/icons/shopping-cart';
	import IconCoin from '@tabler/icons-svelte-runes/icons/coin';
	import IconBrandApple from '@tabler/icons-svelte-runes/icons/brand-apple';

	let selectedMethod = $state('');
	let selectedIssuer = $state('');
	let processing = $state(false);
	let methodError = $state('');
	let issuers = $state<{ id: string; name: string }[]>([]);
	let loadingIssuers = $state(false);

	const availableMethods: PaymentMethod[] = [
		{ id: 'ideal', name: 'iDEAL', icon: IconBuildingBank, description: 'Dutch bank transfer' },
		{
			id: 'creditcard',
			name: 'Credit Card',
			icon: IconCreditCard,
			description: 'Visa, Mastercard, Amex'
		},
		{
			id: 'bancontact',
			name: 'Bancontact',
			icon: IconCreditCard,
			description: 'Belgian debit cards'
		},
		{ id: 'sofort', name: 'SOFORT', icon: IconBuildingBank, description: 'German bank transfer' },
		{ id: 'klarna', name: 'Klarna', icon: IconShoppingCart, description: 'Pay later or slice it' },
		{
			id: 'banktransfer',
			name: 'Bank Transfer',
			icon: IconBuildingBank,
			description: 'Manual bank transfer'
		},
		{ id: 'paypal', name: 'PayPal', icon: IconCoin, description: 'PayPal account' },
		{ id: 'applepay', name: 'Apple Pay', icon: IconBrandApple, description: 'Apple devices' },
		{ id: 'eps', name: 'EPS', icon: IconBuildingBank, description: 'Austrian bank transfer' },
		{ id: 'giropay', name: 'Giropay', icon: IconBuildingBank, description: 'German online banking' }
	];

	const filteredMethods = $derived(availableMethods.filter((m) => methods.includes(m.id)));

	async function selectMethod(methodId: string) {
		selectedMethod = methodId;
		selectedIssuer = '';
		issuers = [];

		// Load issuers for iDEAL
		if (methodId === 'ideal') {
			loadingIssuers = true;
			try {
				const response = await fetch(`/api/payments/mollie/issuers?method=${methodId}`);
				const data = await response.json();
				issuers = data.issuers || [];
			} catch {
				// Failed to load issuers
			} finally {
				loadingIssuers = false;
			}
		}
	}

	async function handleSubmit() {
		if (!selectedMethod || processing) return;

		if (selectedMethod === 'ideal' && !selectedIssuer) {
			methodError = 'Please select your bank';
			return;
		}

		processing = true;
		methodError = '';

		try {
			const response = await fetch('/api/payments/mollie/create', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					profile_id: profileId,
					amount: amount.toFixed(2),
					currency,
					description,
					method: selectedMethod,
					issuer: selectedIssuer || undefined,
					redirect_url: redirectUrl,
					webhook_url: webhookUrl,
					locale,
					test_mode: testMode
				})
			});

			const data = await response.json();

			if (data.success && data.checkout_url) {
				const result: MolliePaymentResult = {
					paymentId: data.payment_id,
					checkoutUrl: data.checkout_url,
					method: selectedMethod,
					status: 'pending'
				};

				if (onpayment) onpayment(result);

				// Redirect to Mollie checkout
				window.location.href = data.checkout_url;
			} else {
				methodError = data.message || 'Failed to create payment';
				if (onerror) onerror(methodError);
			}
		} catch (err) {
			methodError = err instanceof Error ? err.message : 'Payment failed';
			if (onerror) onerror(methodError);
		} finally {
			processing = false;
		}
	}

	function formatAmount(amount: number, currency: string): string {
		return new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency: currency
		}).format(amount);
	}
</script>

<div class={['mollie-payment', { disabled, 'has-error': error || methodError }]}>
	{#if label}
		<label class="field-label" for="mollie-method-select">{label}</label>
	{/if}

	{#if testMode}
		<div class="test-mode-banner">
			<span><IconAlertTriangle size={14} aria-hidden="true" />Mollie Test Mode</span>
		</div>
	{/if}

	<div class="amount-display">Total: <strong>{formatAmount(amount, currency)}</strong></div>

	<div class="methods-grid">
		{#each filteredMethods as method (method.id)}
			<button
				type="button"
				class={['method-btn', { selected: selectedMethod === method.id }]}
				aria-label="Select {method.name}"
				onclick={() => selectMethod(method.id)}
				{disabled}
			>
				<span class="method-icon"><method.icon size={24} aria-hidden="true" /></span>
				<span class="method-name">{method.name}</span>
				{#if method.description}
					<span class="method-desc">{method.description}</span>
				{/if}
			</button>
		{/each}
	</div>

	{#if selectedMethod === 'ideal' && (loadingIssuers || issuers.length > 0)}
		<div class="issuer-select">
			<label class="issuer-label" for="ideal-issuer-select">Select your bank:</label>
			{#if loadingIssuers}
				<div class="loading-issuers">Loading banks...</div>
			{:else}
				<select
					id="ideal-issuer-select"
					bind:value={selectedIssuer}
					class="issuer-dropdown"
					{disabled}
				>
					<option value="">-- Select your bank --</option>
					{#each issuers as issuer (issuer.id)}
						<option value={issuer.id}>{issuer.name}</option>
					{/each}
				</select>
			{/if}
		</div>
	{/if}

	{#if methodError}
		<p class="method-error">{methodError}</p>
	{/if}

	<button
		type="button"
		class="pay-button"
		onclick={handleSubmit}
		disabled={disabled || processing || !selectedMethod}
	>
		{#if processing}
			<Icon name="IconLoader" size={20} class="button-spinner" />
			Processing...
		{:else}
			Continue to Payment
		{/if}
	</button>

	<div class="secure-badge">
		<Icon name="IconLock" size={14} />
		<span>Secured by Mollie</span>
	</div>

	{#if error}
		<p class="error-text">{error}</p>
	{/if}
</div>

<style>
	.mollie-payment {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.field-label {
		font-size: 0.875rem;
		font-weight: 500;
		color: #374151;
	}

	.test-mode-banner span {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.test-mode-banner {
		padding: 0.5rem 0.75rem;
		background-color: #fef3c7;
		border: 1px solid #f59e0b;
		border-radius: 0.375rem;
		font-size: 0.75rem;
		color: #92400e;
	}

	.amount-display {
		padding: 0.75rem 1rem;
		background-color: #f9fafb;
		border: 1px solid #e5e7eb;
		border-radius: 0.5rem;
		text-align: center;
		color: #374151;
	}

	.amount-display strong {
		color: var(--text-primary, #f0f6fc);
		font-size: 1.125rem;
	}

	.methods-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 0.75rem;
	}

	.method-btn {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		padding: 1rem;
		border: 2px solid #e5e7eb;
		border-radius: 0.5rem;
		background-color: white;
		cursor: pointer;
		transition: all 0.15s;
	}

	.method-btn:hover:not(:disabled) {
		border-color: #3b82f6;
		background-color: #eff6ff;
	}

	.method-btn.selected {
		border-color: #3b82f6;
		background-color: #dbeafe;
	}

	.method-icon {
		display: inline-flex;
	}

	.method-name {
		font-size: 0.875rem;
		font-weight: 500;
		color: #374151;
	}

	.method-desc {
		font-size: 0.6875rem;
		color: var(--text-tertiary, #6e7681);
		text-align: center;
	}

	.issuer-select {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.issuer-label {
		font-size: 0.875rem;
		color: #374151;
	}

	.issuer-dropdown {
		padding: 0.625rem 0.875rem;
		border: 1px solid #d1d5db;
		border-radius: 0.5rem;
		font-size: 0.9375rem;
	}

	.issuer-dropdown:focus {
		outline: none;
		border-color: #3b82f6;
		box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
	}

	.loading-issuers {
		padding: 0.625rem;
		color: var(--text-tertiary, #6e7681);
		font-style: italic;
	}

	.method-error {
		font-size: 0.75rem;
		color: var(--error-emphasis, #f85149);
		margin: 0;
	}

	.pay-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.875rem 1.5rem;
		background-color: #000000;
		color: white;
		border: none;
		border-radius: 0.5rem;
		font-size: 1rem;
		font-weight: 600;
		cursor: pointer;
		transition: background-color 0.15s;
	}

	.pay-button:hover:not(:disabled) {
		background-color: var(--bg-elevated, #161b22);
	}

	.pay-button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	:global(.button-spinner) {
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

	.secure-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		font-size: 0.75rem;
		color: var(--text-tertiary, #6e7681);
	}

	.secure-badge :global(svg) {
		width: 14px;
		height: 14px;
	}

	.error-text {
		font-size: 0.75rem;
		color: var(--error-emphasis, #f85149);
		margin: 0;
	}

	.disabled {
		opacity: 0.6;
		pointer-events: none;
	}
</style>
