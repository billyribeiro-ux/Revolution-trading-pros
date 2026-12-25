<script lang="ts">
	import { recordingStatus } from '#lib/utils/recording-status.js';
	import { authStore } from '#lib/stores/auth.svelte.js';
	import { onMount } from 'svelte';
	import HaveQuestionsSection from '#lib/components/sections/HaveQuestionsSection.svelte';
	import ClassDownloads from '#lib/components/ClassDownloads.svelte';

	let videoUnavailable = $state(false);
	const recording = recordingStatus((value) => {
		videoUnavailable = value;
	});
	function retryVideo() {
		const video = document.getElementById('quickstart-recording');
		if (video instanceof HTMLVideoElement) {
			videoUnavailable = false;
			video.load();
		}
	}
	onMount(() => {
		if (
			typeof window !== 'undefined' &&
			(window as unknown as { richpanel?: { track: (event: string, data: unknown) => void } })
				.richpanel
		) {
			(
				window as unknown as { richpanel: { track: (event: string, data: unknown) => void } }
			).richpanel.track('view_article', {
				id: 1142327,
				name: 'Quickstart To Precision Trading',
				url: window.location.href
			});
		}

		if (
			typeof window !== 'undefined' &&
			(window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
		) {
			(window as unknown as { gtag: (...args: unknown[]) => void }).gtag('event', 'page_view', {
				page_title: 'Quickstart To Precision Trading',
				page_location: window.location.href,
				page_path: window.location.pathname,
				content_type: 'article'
			});
		}
	});
</script>

<!-- Breadcrumbs -->

<!-- WordPress Wrapper Structure -->
<div id="page" class="hfeed site grid-parent">
	<div id="content" class="site-content">
		<!-- Title Section -->
		<section class="class-section" id="title-section">
			<div class="section-inner">
				<div id="title-box">
					<div id="title-header">
						<h1>Quickstart To Precision Trading</h1>
					</div>
					<div id="title-description">
						<p>
							Master institutional market structure, multi-timeframe alignment, and high-precision
							order execution in this foundational trading class led by the Revolution Trading Pros
							desk.
						</p>
					</div>
				</div>
			</div>
		</section>

		<!-- Video Section -->
		<section class="class-section" id="video-section">
			<div class="section-inner">
				<div class="video-content">
					<div class="video-player-wrapper">
						<h2 class="class-player-header">Quickstart To Precision Trading</h2>
						<h3 class="current-title">Quickstart To Precision Trading</h3>
						<div class="class-video-description">
							<p></p>
						</div>
						<div class="class-video-container current">
							<div class="video-overlay">
								<h3>Quickstart To Precision Trading</h3>
							</div>
							<div id="quickstart-to-precision-trading" class="class-video-player"></div>
							<video
								{@attach recording}
								id="quickstart-recording"
								preload="metadata"
								controls
								width="100%"
								poster=""
								style="aspect-ratio: 16/9;"
								title="quickstart-to-precision-trading"
							>
								<source
									src="https://simpler-options.s3.amazonaws.com/Moxie/MoxieQuickstart_A1.mp4"
									type="video/mp4"
								/>
								Your browser does not support the video tag.
							</video>
							{#if videoUnavailable}
								<p role="status" class="recording-error">
									This recording is temporarily unavailable.
									<button type="button" onclick={retryVideo}>Retry recording</button> or
									<a href="/contact">contact support</a>.
								</p>
							{/if}
						</div>
					</div>
				</div>
			</div>
		</section>

		<!-- Downloads Section -->
		<section class="class-section" id="downloads-section">
			<div class="section-inner">
				<div id="downloads-box">
					{#if authStore.isAuthenticated}
						<ClassDownloads
							courseSlug="quickstart-precision-trading-c"
							title="Class Downloads"
							maxHeight="400px"
						/>
					{:else}
						<h2 class="downloads-heading">Class Downloads</h2>
						<p class="downloads-access">
							<a href="/login?redirect=/classes/quickstart-precision-trading-c">
								Sign in to access your class downloads
							</a>.
						</p>
					{/if}
				</div>
			</div>
		</section>
	</div>
</div>

<!-- Have Questions Section -->
<HaveQuestionsSection email="support@revolutiontradingpros.com" />

<style>
	/* ═══════════════════════════════════════════════════════════════════════════
	 * APPLE PRINCIPAL ENGINEER ICT 7 GRADE - RESPONSIVE DESIGN SYSTEM
	 * ═══════════════════════════════════════════════════════════════════════════ */

	/* ─────────────────────────────────────────────────────────────────────────────
	 * DESIGN TOKENS
	 * ───────────────────────────────────────────────────────────────────────────── */
	:root {
		/* ═══ Spacing Tokens (8px grid) ═══ */
		--space-1: 0.25rem;
		--space-2: 0.5rem;
		--space-3: 0.75rem;
		--space-4: 1rem;
		--space-5: 1.25rem;
		--space-6: 1.5rem;
		--space-8: 2rem;
		--space-10: 2.5rem;
		--space-12: 3rem;
		--space-15: 3.75rem;

		/* ═══ Fluid Typography ═══ */
		--font-size-sm: clamp(0.875rem, 0.8rem + 0.375vw, 1rem);
		--font-size-base: clamp(1rem, 0.925rem + 0.375vw, 1.125rem);
		--font-size-lg: clamp(1.1rem, 1rem + 0.5vw, 1.4rem);
		--font-size-xl: clamp(1.2rem, 1rem + 1vw, 1.75rem);
		--font-size-2xl: clamp(1.5rem, 1.25rem + 1.25vw, 2rem);
		--font-size-3xl: clamp(1.75rem, 1.5rem + 1.5vw, 2.5rem);

		/* ═══ Safe Areas ═══ */
		--safe-area-inset-top: env(safe-area-inset-top, 0px);
		--safe-area-inset-right: env(safe-area-inset-right, 0px);
		--safe-area-inset-bottom: env(safe-area-inset-bottom, 0px);
		--safe-area-inset-left: env(safe-area-inset-left, 0px);

		/* ═══ Touch Targets ═══ */
		--touch-target-min: 44px;
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * REDUCED MOTION
	 * ───────────────────────────────────────────────────────────────────────────── */
	@media (prefers-reduced-motion: reduce) {
		#page,
		#page *,
		#page *::before,
		#page *::after {
			animation-duration: 0.01ms;
			animation-iteration-count: 1;
			transition-duration: 0.01ms;
			scroll-behavior: auto;
		}
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * ICT7+ FIX: NO :global(html/body) - causes CSS cascade pollution
	 * All styles scoped to #page wrapper for isolation
	 * ───────────────────────────────────────────────────────────────────────────── */

	/* PAGE WRAPPER - Full viewport coverage with scoped styles */
	#page {
		max-width: 100%;
		margin: 0;
		padding: 0;
		background-color: #efefef;
	}

	#content {
		max-width: 100%;
		background-color: #efefef;
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * SECTION STRUCTURE
	 * ───────────────────────────────────────────────────────────────────────────── */
	.class-section {
		padding: clamp(var(--space-10), 5vw, var(--space-15)) 0;
		background-color: #efefef;
	}

	.class-section .section-inner {
		max-width: min(1100px, 100% - var(--space-10));
		margin: 0 auto;
		padding: 0 var(--space-5);
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * TITLE SECTION
	 * ───────────────────────────────────────────────────────────────────────────── */
	#title-section {
		padding: var(--space-15) 0;
	}

	#title-box {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		text-align: center;
		padding: 30px 40px;
		background-color: #ffffff;
		max-width: 1180px;
		min-height: 148px;
		margin: 0 auto;
		width: 100%;
		box-sizing: border-box;
	}

	#title-header h1 {
		font-size: var(--font-size-3xl);
		font-weight: 700;
		color: #666666;
		margin: 0 0 var(--space-3) 0;
		line-height: 1.2;
	}

	#title-description {
		color: #666666;
		font-size: var(--font-size-base);
		line-height: 1.6;
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * VIDEO SECTION
	 * ───────────────────────────────────────────────────────────────────────────── */
	#video-section {
		padding-top: var(--space-15);
	}

	.video-content {
		padding: 0;
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * VIDEO PLAYER WRAPPER
	 * ───────────────────────────────────────────────────────────────────────────── */
	.video-player-wrapper {
		width: 100%;
		background-color: #0a2335;
		padding: clamp(var(--space-3), 2.5vw, var(--space-6));
	}

	.class-player-header {
		color: #ffffff;
		font-size: var(--font-size-xl);
		font-weight: 600;
		margin: 0 0 var(--space-3) 0;
		text-align: center;
	}

	.current-title {
		color: #d5d5d5;
		font-size: var(--font-size-lg);
		font-weight: 500;
		margin: 0 0 var(--space-4) 0;
		text-align: center;
	}

	.class-video-description {
		margin: 0 0 var(--space-3) 0;
	}

	.class-video-container {
		position: relative;
		background: #000;
		overflow: hidden;
		border: 1px solid #999999;
	}

	.class-video-container.current {
		width: 100%;
		display: flex;
	}

	.class-video-container video {
		width: 100%;
		height: auto;
		display: block;
		aspect-ratio: 16 / 9;
		object-fit: contain;
	}

	.video-overlay {
		display: none;
	}

	.video-overlay h3 {
		display: none;
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * DOWNLOADS SECTION
	 * ───────────────────────────────────────────────────────────────────────────── */
	#downloads-section {
		padding: 40px 0;
		background-color: #efefef;
	}

	#downloads-section .section-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		max-width: 1100px;
		margin: 0 auto;
		padding: 0 20px;
	}

	#downloads-box {
		background-color: #ffffff;
		padding: 25px;
		width: 100%;
		max-width: 1180px;
		box-sizing: border-box;
		margin: 0 auto;
	}

	/* ─────────────────────────────────────────────────────────────────────────────
	 * RESPONSIVE BREAKPOINTS - Page-specific (non-downloads)
	 * ───────────────────────────────────────────────────────────────────────────── */

	/* Mobile Small (< 428px) */
	@media (max-width: 427px) {
		.class-section .section-inner {
			padding: 0 var(--space-4);
		}

		#title-box {
			padding: var(--space-4);
			min-height: auto;
		}

		.video-player-wrapper {
			padding: var(--space-3);
		}
	}

	/* Tablet (744px - 1023px) */
	@media (min-width: 744px) and (max-width: 1023px) {
		.class-section .section-inner {
			padding: 0 var(--space-8);
		}

		.video-player-wrapper {
			padding: var(--space-6);
		}
	}

	/* Desktop (1024px - 1365px) */
	@media (min-width: 1024px) and (max-width: 1365px) {
		.class-section .section-inner {
			padding: 0 var(--space-10);
		}
	}

	/* Desktop Large (1366px+) */
	@media (min-width: 1366px) {
		.class-section .section-inner {
			padding: 0;
		}
	}

	/* High DPI */
	@media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
		.class-video-container {
			border-width: 0.5px;
		}
	}

	/* Landscape Mobile */
	@media (orientation: landscape) and (max-height: 500px) {
		.class-section {
			padding: var(--space-6) 0;
		}

		#title-section {
			padding: var(--space-8) 0;
		}

		#title-box {
			min-height: auto;
		}
	}

	/* Print */
	@media print {
		#page {
			background-color: white;
		}

		.video-player-wrapper {
			background-color: #f0f0f0;
		}

		.class-player-header,
		.current-title {
			color: black;
		}
	}

	/* High Contrast */
	@media (prefers-contrast: high) {
		:root {
			--color-text-primary: #000000;
			--color-text-heading: #000000;
			--color-border: #000000;
		}

		.class-video-container {
			border-width: 2px;
		}
	}
	.recording-error {
		padding: 1rem;
		color: #fff;
		background: #111827;
	}
	.recording-error a,
	.recording-error button {
		color: #93c5fd;
		text-decoration: underline;
	}
	.downloads-access {
		color: #334155;
	}
	.downloads-access a {
		color: #075985;
		text-decoration: underline;
	}
	.downloads-heading {
		color: #334155;
		font-size: 1.5rem;
		font-weight: 700;
		margin-bottom: 1rem;
	}
</style>
