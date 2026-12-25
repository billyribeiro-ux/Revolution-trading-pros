<script lang="ts">
	/* eslint svelte/no-at-html-tags: "off" -- every {@html} in this file renders sanitizer-cleaned HTML (sanitizeHtml/sanitizeBlogContent/etc.) or serialized JSON-LD; audited 2026-05-30 */
	import { onMount, onDestroy } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { browser } from '$app/env';
	import { popupsApi } from '#lib/api/popups.js';
	import type { Popup } from '#lib/stores/popups.svelte.js';
	import { IconX } from '#lib/icons/index.js';
	import { logger } from '#lib/utils/logger.js';
	import { sanitizePopupContent } from '#lib/utils/sanitize.js';

	interface Props {
		pageUrl?: string;
	}

	let { pageUrl = '' }: Props = $props();

	let popups: Popup[] = $state([]);
	let currentPopup: Popup | null = $state(null);
	let show = $state(false);
	let viewId: number | null = $state(null);
	let isClosing = $state(false);

	// Tracking
	let scrollDepth = $state(0);
	let _timeOnPage = $state(0);
	let exitIntentTriggered = $state(false);

	// Timers
	let timeInterval: ReturnType<typeof setInterval> | undefined;
	let showTimeout: ReturnType<typeof setTimeout> | undefined;

	// Accessibility
	let popupElement: HTMLElement | null = null;
	let previousFocusedElement: HTMLElement | null = $state(null);

	// Button ripple effect state
	let rippleActive = $state(false);
	let rippleX = $state(0);
	let rippleY = $state(0);

	const attachPopupElement: Attachment<HTMLElement> = (element) => {
		popupElement = element;

		return () => {
			if (popupElement === element) {
				popupElement = null;
			}
		};
	};

	onMount(() => {
		if (!browser) return;

		window.addEventListener('keydown', handleKeydown);
		void loadActivePopups();
		setupTracking();
	});

	onDestroy(() => {
		if (timeInterval) clearInterval(timeInterval);
		if (showTimeout) clearTimeout(showTimeout);
		if (browser) window.removeEventListener('keydown', handleKeydown);
		removeEventListeners();
		restoreFocus();
	});

	async function loadActivePopups() {
		try {
			const response = await popupsApi.getActive(pageUrl || window.location.href);
			popups = response || [];

			if (popups.length > 0) {
				// Show highest priority popup
				const sorted = popups.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
				const topPopup = sorted[0];
				if (topPopup) {
					currentPopup = topPopup;
					setupTriggers(topPopup);
				}
			}
		} catch (error) {
			logger.error('Failed to load popups:', error);
		}
	}

	function setupTriggers(popup: Popup) {
		const rules = popup.trigger_rules || {};

		switch (popup.type) {
			case 'timed':
				const delay = rules.delay || 5000;
				showTimeout = setTimeout(() => void showPopup(popup), delay);
				break;

			case 'exit_intent':
				document.addEventListener('mouseout', handleExitIntent);
				break;

			case 'scroll':
				window.addEventListener('scroll', handleScroll);
				break;

			case 'click_trigger':
				const selector = rules.selector || '[data-popup-trigger]';
				document.querySelectorAll(selector).forEach((el) => {
					el.addEventListener('click', () => void showPopup(popup));
				});
				break;

			default:
				// Immediate display
				setTimeout(() => void showPopup(popup), 100);
		}
	}

	function setupTracking() {
		// Track time on page
		timeInterval = setInterval(() => {
			_timeOnPage += 1000;
		}, 1000);

		// Track scroll depth
		window.addEventListener('scroll', updateScrollDepth);
	}

	function removeEventListeners() {
		document.removeEventListener('mouseout', handleExitIntent);
		window.removeEventListener('scroll', handleScroll);
		window.removeEventListener('scroll', updateScrollDepth);
	}

	function handleExitIntent(e: MouseEvent) {
		if (exitIntentTriggered || !currentPopup) return;

		// Trigger when mouse leaves top of page
		if (e.clientY <= 0) {
			exitIntentTriggered = true;
			void showPopup(currentPopup);
			document.removeEventListener('mouseout', handleExitIntent);
		}
	}

	function handleScroll() {
		if (!currentPopup) return;

		const rules = currentPopup.trigger_rules || {};
		const targetDepth = rules.scroll_depth || 50; // Default 50%

		updateScrollDepth();

		if (scrollDepth >= targetDepth && !show) {
			void showPopup(currentPopup);
			window.removeEventListener('scroll', handleScroll);
		}
	}

	function updateScrollDepth() {
		const windowHeight = window.innerHeight;
		const documentHeight = document.documentElement.scrollHeight;
		const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

		scrollDepth = ((scrollTop + windowHeight) / documentHeight) * 100;
	}

	async function showPopup(popup: Popup) {
		currentPopup = popup;
		show = true;
		isClosing = false;

		// Save current focus for restoration
		if (browser && document.activeElement instanceof HTMLElement) {
			previousFocusedElement = document.activeElement;
		}

		// Track view
		try {
			const popupIdNum = parseInt(popup.id, 10);
			await popupsApi.trackView(popupIdNum);
			// Note: viewId tracking could be enhanced by updating the API to return view_id
			viewId = popupIdNum; // Use popup.id as fallback for tracking
		} catch (error) {
			logger.error('Failed to track view:', error);
		}

		// Focus management - wait for element to render
		setTimeout(() => {
			if (popupElement) {
				const firstFocusable = popupElement.querySelector<HTMLElement>(
					'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
				);
				firstFocusable?.focus();
			}
		}, 100);

		// Auto close
		if (popup.auto_close_after) {
			setTimeout(closePopup, popup.auto_close_after * 1000);
		}
	}

	function closePopup() {
		isClosing = true;

		// Wait for exit animation to complete
		setTimeout(() => {
			show = false;
			isClosing = false;
			removeEventListeners();
			restoreFocus();
		}, 300);
	}

	function restoreFocus() {
		if (previousFocusedElement) {
			previousFocusedElement.focus();
			previousFocusedElement = null;
		}
	}

	function handleOverlayClick() {
		if (currentPopup?.close_on_overlay_click) {
			closePopup();
		}
	}

	async function handleConversion(type: string, data: Record<string, unknown> = {}) {
		if (!currentPopup || !viewId) return;

		try {
			const popupIdNum = parseInt(currentPopup.id, 10);
			await popupsApi.trackConversion(popupIdNum, { action: type, ...data });
			closePopup();
		} catch (error) {
			logger.error('Failed to track conversion:', error);
		}
	}

	function handleCTAClick(event: MouseEvent) {
		// Ripple effect
		if (event.currentTarget instanceof HTMLElement) {
			const rect = event.currentTarget.getBoundingClientRect();
			rippleX = event.clientX - rect.left;
			rippleY = event.clientY - rect.top;
			rippleActive = true;

			setTimeout(() => {
				rippleActive = false;
			}, 600);
		}

		void handleConversion('cta_click');

		if (currentPopup?.cta_url) {
			if (currentPopup.cta_new_tab) {
				window.open(currentPopup.cta_url, '_blank');
			} else {
				window.location.href = currentPopup.cta_url;
			}
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!show) return;

		if (event.key === 'Escape' && currentPopup?.show_close_button) {
			closePopup();
		}

		// Trap focus within popup
		if (event.key === 'Tab' && popupElement) {
			const focusableElements = popupElement.querySelectorAll<HTMLElement>(
				'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
			);

			if (focusableElements.length === 0) return;

			const firstElement = focusableElements[0];
			const lastElement = focusableElements[focusableElements.length - 1];

			if (event.shiftKey && document.activeElement === firstElement) {
				lastElement?.focus();
				event.preventDefault();
			} else if (!event.shiftKey && document.activeElement === lastElement) {
				firstElement?.focus();
				event.preventDefault();
			}
		}
	}

	function getPositionClass(position: string): string {
		switch (position) {
			case 'top':
				return 'position-top';
			case 'bottom':
				return 'position-bottom';
			case 'corner':
				return 'position-corner';
			default:
				return 'position-center';
		}
	}

	function getSizeClass(size: string): string {
		switch (size) {
			case 'sm':
				return 'popup-size-sm';
			case 'md':
				return 'popup-size-md';
			case 'lg':
				return 'popup-size-lg';
			case 'xl':
				return 'popup-size-xl';
			case 'full':
				return 'popup-size-full';
			default:
				return 'popup-size-md';
		}
	}

	function getAnimationClass(animation: string): string {
		const baseClass = isClosing ? 'popup-exit' : 'popup-enter';

		switch (animation) {
			case 'fade':
				return `${baseClass}-fade`;
			case 'slide':
				return `${baseClass}-slide`;
			case 'zoom':
				return `${baseClass}-zoom`;
			case 'bounce':
				return `${baseClass}-bounce`;
			case 'rotate':
				return `${baseClass}-rotate`;
			case 'flip':
				return `${baseClass}-flip`;
			default:
				return `${baseClass}-fade`;
		}
	}

	function getPixelStyle(value: string | number | undefined): string | undefined {
		if (value === undefined || value === '') return undefined;
		if (typeof value === 'number') return `${value}px`;

		const trimmedValue = value.trim();
		return /^\d+(\.\d+)?$/.test(trimmedValue) ? `${trimmedValue}px` : trimmedValue;
	}
</script>

{#if show && currentPopup}
	<div
		class={[
			'popup-overlay',
			getPositionClass(currentPopup.position ?? 'center'),
			{ closing: isClosing }
		]}
		onclick={handleOverlayClick}
		onkeydown={handleKeydown}
		role="presentation"
		tabindex="-1"
	>
		<!-- Backdrop with smooth transition -->
		<div class={['popup-backdrop', { closing: isClosing }]} aria-hidden="true"></div>

		<!-- Popup Container -->
		<div
			{@attach attachPopupElement}
			role="dialog"
			aria-modal="true"
			aria-labelledby="popup-title"
			aria-describedby="popup-content"
			tabindex="-1"
			class={[
				'popup-container',
				getSizeClass(currentPopup.size ?? 'medium'),
				getAnimationClass(currentPopup.animation ?? 'fade')
			]}
			onclick={(e: MouseEvent) => e.stopPropagation()}
			onkeydown={(e: KeyboardEvent) => e.stopPropagation()}
			style:background-color={currentPopup.design?.backgroundColor}
		>
			<!-- Close Button -->
			{#if currentPopup.show_close_button}
				<button
					onclick={closePopup}
					class="popup-close-button"
					aria-label="Close popup"
					title="Close (Esc)"
				>
					<IconX size={20} />
				</button>
			{/if}

			<!-- Content -->
			<div class="popup-content">
				{#if currentPopup.title}
					<h2 id="popup-title" class="popup-title" style:color={currentPopup.design?.titleColor}>
						{currentPopup.title}
					</h2>
				{/if}

				{#if currentPopup.content}
					<div id="popup-content" class="popup-body" style:color={currentPopup.design?.textColor}>
						{@html sanitizePopupContent(currentPopup.content)}
					</div>
				{/if}

				<!-- Form Integration -->
				{#if currentPopup.has_form && currentPopup.form_id}
					<div class="popup-form">
						<!-- Form will be loaded here -->
						<p class="popup-form-placeholder">Form integration coming soon...</p>
					</div>
				{/if}

				<!-- CTA Button with advanced effects -->
				{#if currentPopup.cta_text}
					<button
						onclick={handleCTAClick}
						class="popup-cta-button"
						style:background-color={currentPopup.design?.buttonColor}
						style:color={currentPopup.design?.buttonTextColor}
						style:border-radius={getPixelStyle(currentPopup.design?.buttonBorderRadius)}
						style:box-shadow={currentPopup.design?.buttonShadow}
						style:padding={currentPopup.design?.buttonPadding}
						aria-label={currentPopup.cta_text}
					>
						<span class="popup-cta-text">{currentPopup.cta_text}</span>

						<!-- Ripple effect -->
						{#if rippleActive}
							<span
								class="button-ripple"
								style:left={`${rippleX}px`}
								style:top={`${rippleY}px`}
							></span>
						{/if}
					</button>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	/* ═══════════════════════════════════════════════════════════════════════════
	   2026 RESPONSIVE POPUP DISPLAY - Mobile-First Design
	   Breakpoints: xs(360px), sm(640px), md(768px), lg(1024px)
	   ═══════════════════════════════════════════════════════════════════════════ */

	/* Overlay - Mobile: bottom sheet alignment */
	.popup-overlay {
		position: fixed;
		inset: 0;
		z-index: 9999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 0;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.popup-overlay.position-top {
		align-items: flex-start;
		justify-content: center;
		padding: 1rem;
	}

	.popup-overlay.position-bottom {
		align-items: flex-end;
		justify-content: center;
		padding: 1rem;
	}

	.popup-overlay.position-corner {
		align-items: flex-end;
		justify-content: flex-end;
		padding: 1rem;
	}

	.popup-overlay.position-center {
		align-items: center;
		justify-content: center;
	}

	/* Backdrop */
	.popup-backdrop {
		position: fixed;
		inset: 0;
		background-color: rgba(0, 0, 0, 0.75);
		backdrop-filter: blur(4px);
		-webkit-backdrop-filter: blur(4px);
		transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		animation: backdropFadeIn 0.3s ease-out;
	}

	.popup-backdrop.closing {
		animation: backdropFadeOut 0.3s ease-in;
		opacity: 0;
	}

	/* Container - Mobile First (Full screen) */
	.popup-container {
		position: fixed;
		inset: 0;
		background: white;
		border-radius: 0;
		box-shadow:
			0 25px 50px -12px rgba(0, 0, 0, 0.25),
			0 0 0 1px rgba(0, 0, 0, 0.05);
		width: 100%;
		max-height: 100dvh;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		will-change: transform, opacity;
		/* Safe area insets */
		padding-top: env(safe-area-inset-top, 0);
		padding-bottom: env(safe-area-inset-bottom, 0);
	}

	.popup-container.popup-size-sm {
		max-width: 24rem;
	}

	.popup-container.popup-size-md {
		max-width: 28rem;
	}

	.popup-container.popup-size-lg {
		max-width: 32rem;
	}

	.popup-container.popup-size-xl {
		max-width: 36rem;
	}

	.popup-container.popup-size-full {
		max-width: calc(100vw - 1rem);
		margin: 0.5rem;
	}

	/* Swipe indicator for mobile */
	.popup-container::after {
		content: '';
		position: absolute;
		top: 8px;
		left: 50%;
		transform: translateX(-50%);
		width: 36px;
		height: 4px;
		background: rgba(0, 0, 0, 0.15);
		border-radius: 2px;
		z-index: 11;
	}

	/* Close Button - Touch target: 44x44px minimum */
	.popup-close-button {
		position: absolute;
		top: calc(0.75rem + env(safe-area-inset-top, 0));
		right: 0.75rem;
		z-index: 10;
		min-width: 44px;
		min-height: 44px;
		width: 44px;
		height: 44px;
		padding: 0;
		color: #9ca3af;
		background-color: rgba(255, 255, 255, 0.9);
		border: none;
		border-radius: 50%;
		cursor: pointer;
		transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
		display: flex;
		align-items: center;
		justify-content: center;
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.popup-close-button:hover {
		color: #374151;
		background-color: #f3f4f6;
		transform: scale(1.1);
	}

	.popup-close-button:active {
		transform: scale(0.95);
	}

	.popup-close-button:focus-visible {
		outline: 2px solid #3b82f6;
		outline-offset: 2px;
	}

	/* Content - Scrollable */
	.popup-content {
		flex: 1;
		padding: 1.5rem 1rem;
		padding-top: calc(1.5rem + env(safe-area-inset-top, 0));
		padding-bottom: calc(1.5rem + env(safe-area-inset-bottom, 0));
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior: contain;
	}

	/* Title */
	.popup-title {
		font-size: 1.5rem;
		font-weight: 700;
		color: #111827;
		margin-bottom: 1rem;
		line-height: 1.25;
		padding-right: 3rem; /* Space for close button */
	}

	/* ═══════════════════════════════════════════════════════════════════════════
	   RESPONSIVE BREAKPOINTS
	   ═══════════════════════════════════════════════════════════════════════════ */

	/* xs: 360px+ */
	@media (min-width: 360px) {
		.popup-content {
			padding: 1.5rem 1.25rem;
		}
	}

	/* sm: 640px+ - Centered modal */
	@media (min-width: 640px) {
		.popup-overlay {
			align-items: center;
			justify-content: center;
			padding: 1.5rem;
		}

		.popup-overlay.position-top {
			padding-top: 2rem;
		}

		.popup-overlay.position-bottom {
			padding-bottom: 2rem;
		}

		.popup-overlay.position-corner {
			padding: 1.5rem;
		}

		.popup-container {
			position: relative;
			inset: auto;
			max-height: 85vh;
			border-radius: 1rem;
			padding-top: 0;
			padding-bottom: 0;
		}

		.popup-container.popup-size-full {
			max-width: calc(100vw - 2rem);
			margin: 1rem;
		}

		.popup-container::after {
			display: none;
		}

		.popup-close-button {
			top: 1rem;
			right: 1rem;
			background-color: transparent;
			box-shadow: none;
		}

		.popup-content {
			padding: 2rem;
			padding-top: 2rem;
			padding-bottom: 2rem;
		}

		.popup-title {
			font-size: 1.875rem;
		}
	}

	/* md: 768px+ */
	@media (min-width: 768px) {
		.popup-container {
			max-width: 90vw;
		}
	}

	/* lg: 1024px+ */
	@media (min-width: 1024px) {
		.popup-container {
			border-radius: 16px;
		}
	}

	/* Landscape orientation */
	@media (max-height: 500px) and (orientation: landscape) {
		.popup-container {
			max-height: 100dvh;
		}

		.popup-content {
			padding: 1rem;
		}
	}

	/* Body */
	.popup-body {
		color: #374151;
		margin-bottom: 1.5rem;
		line-height: 1.625;
	}

	/* Form */
	.popup-form {
		margin-bottom: 1.5rem;
	}

	.popup-form-placeholder {
		color: #6b7280;
		font-size: 0.875rem;
		line-height: 1.25rem;
	}

	/* CTA Button */
	.popup-cta-button {
		position: relative;
		width: 100%;
		padding: 0.875rem 1.5rem;
		font-size: 1rem;
		font-weight: 600;
		color: white;
		background-color: #3b82f6;
		border: none;
		border-radius: 8px;
		cursor: pointer;
		overflow: hidden;
		transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		box-shadow:
			0 4px 6px -1px rgba(0, 0, 0, 0.1),
			0 2px 4px -1px rgba(0, 0, 0, 0.06);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.popup-cta-button:hover {
		transform: translateY(-2px);
		box-shadow:
			0 10px 15px -3px rgba(0, 0, 0, 0.1),
			0 4px 6px -2px rgba(0, 0, 0, 0.05);
	}

	.popup-cta-button:active {
		transform: translateY(0);
		box-shadow:
			0 4px 6px -1px rgba(0, 0, 0, 0.1),
			0 2px 4px -1px rgba(0, 0, 0, 0.06);
	}

	.popup-cta-button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	.popup-cta-text {
		position: relative;
		z-index: 1;
	}

	/* Button Ripple Effect */
	.button-ripple {
		position: absolute;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background-color: rgba(255, 255, 255, 0.6);
		transform: translate(-50%, -50%);
		animation: rippleEffect 0.6s ease-out;
		pointer-events: none;
	}

	@keyframes rippleEffect {
		from {
			width: 0;
			height: 0;
			opacity: 1;
		}
		to {
			width: 300px;
			height: 300px;
			opacity: 0;
		}
	}

	/* === ENTRANCE ANIMATIONS === */

	/* Fade */
	.popup-enter-fade {
		animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1);
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	/* Slide */
	.popup-enter-slide {
		animation: slideUp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes slideUp {
		from {
			transform: translateY(100%);
			opacity: 0;
		}
		to {
			transform: translateY(0);
			opacity: 1;
		}
	}

	/* Zoom */
	.popup-enter-zoom {
		animation: zoomIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes zoomIn {
		from {
			transform: scale(0.8);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	/* Bounce */
	.popup-enter-bounce {
		animation: bounceIn 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55);
	}

	@keyframes bounceIn {
		0% {
			transform: scale(0.3);
			opacity: 0;
		}
		50% {
			transform: scale(1.05);
		}
		70% {
			transform: scale(0.9);
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}

	/* Rotate */
	.popup-enter-rotate {
		animation: rotateIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes rotateIn {
		from {
			transform: rotate(-180deg) scale(0.5);
			opacity: 0;
		}
		to {
			transform: rotate(0) scale(1);
			opacity: 1;
		}
	}

	/* Flip */
	.popup-enter-flip {
		animation: flipIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes flipIn {
		from {
			transform: perspective(1000px) rotateX(-90deg);
			opacity: 0;
		}
		to {
			transform: perspective(1000px) rotateX(0);
			opacity: 1;
		}
	}

	/* === EXIT ANIMATIONS === */

	/* Fade Out */
	.popup-exit-fade {
		animation: fadeOut 0.3s cubic-bezier(0.4, 0, 1, 1);
	}

	@keyframes fadeOut {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	/* Slide Out */
	.popup-exit-slide {
		animation: slideDown 0.3s cubic-bezier(0.4, 0, 1, 1);
	}

	@keyframes slideDown {
		from {
			transform: translateY(0);
			opacity: 1;
		}
		to {
			transform: translateY(100%);
			opacity: 0;
		}
	}

	/* Zoom Out */
	.popup-exit-zoom {
		animation: zoomOut 0.3s cubic-bezier(0.4, 0, 1, 1);
	}

	@keyframes zoomOut {
		from {
			transform: scale(1);
			opacity: 1;
		}
		to {
			transform: scale(0.8);
			opacity: 0;
		}
	}

	/* Bounce Out */
	.popup-exit-bounce {
		animation: bounceOut 0.5s cubic-bezier(0.6, -0.28, 0.735, 0.045);
	}

	@keyframes bounceOut {
		0% {
			transform: scale(1);
		}
		25% {
			transform: scale(0.95);
		}
		50% {
			transform: scale(1.1);
		}
		100% {
			transform: scale(0);
			opacity: 0;
		}
	}

	/* Rotate Out */
	.popup-exit-rotate {
		animation: rotateOut 0.4s cubic-bezier(0.6, -0.28, 0.735, 0.045);
	}

	@keyframes rotateOut {
		from {
			transform: rotate(0) scale(1);
			opacity: 1;
		}
		to {
			transform: rotate(180deg) scale(0.5);
			opacity: 0;
		}
	}

	/* Flip Out */
	.popup-exit-flip {
		animation: flipOut 0.4s cubic-bezier(0.6, -0.28, 0.735, 0.045);
	}

	@keyframes flipOut {
		from {
			transform: perspective(1000px) rotateX(0);
			opacity: 1;
		}
		to {
			transform: perspective(1000px) rotateX(90deg);
			opacity: 0;
		}
	}

	/* Backdrop animations */
	@keyframes backdropFadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes backdropFadeOut {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	/* Reduce motion for accessibility */
	@media (prefers-reduced-motion: reduce) {
		.popup-container,
		.popup-backdrop,
		.popup-cta-button,
		.popup-close-button {
			animation: none;
			transition: none;
		}
	}

	/* High contrast mode support */
	@media (prefers-contrast: high) {
		.popup-container {
			border: 2px solid currentColor;
		}

		.popup-cta-button {
			border: 2px solid currentColor;
		}
	}
</style>
