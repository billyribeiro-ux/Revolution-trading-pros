<!--
	Weekly Video Uploader - ICT 7 Admin Component
	═══════════════════════════════════════════════════════════════════════════════════
	Apple Principal Engineer ICT 7+ Grade - January 2026
	
	Features:
	- Drag & drop video upload to Bunny.net
	- Video URL paste support
	- Preview before publish
	- Auto-archive previous video
	- Thumbnail generation
	
-->
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { SvelteDate } from 'svelte/reactivity';
	import { weeklyVideoApi, type WeeklyVideo } from '#lib/api/room-content.js';
	import { adminFetch } from '#lib/utils/adminFetch.js';
	import { logger } from '#lib/utils/logger.js';

	// Icons
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import IconCloudUpload from '@tabler/icons-svelte-runes/icons/cloud-upload';
	import IconVideo from '@tabler/icons-svelte-runes/icons/video';
	import IconLink from '@tabler/icons-svelte-runes/icons/link';
	import IconPlayerPlay from '@tabler/icons-svelte-runes/icons/player-play';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconArchive from '@tabler/icons-svelte-runes/icons/archive';

	// PROPS

	interface Props {
		roomSlug: string;
		onSuccess?: (message: string) => void;
		onError?: (message: string) => void;
	}

	const { roomSlug, onSuccess, onError }: Props = $props();

	// STATE

	let currentVideo = $state<WeeklyVideo | null>(null);
	let archivedVideos = $state<WeeklyVideo[]>([]);
	let isLoading = $state(true);
	let showUploadModal = $state(false);
	let isUploading = $state(false);
	let uploadProgress = $state(0);
	let isDragOver = $state(false);

	// Upload mode
	let uploadMode = $state<'url' | 'file'>('url');

	// Form state
	let form = $state({
		week_of: getNextMonday(),
		week_title: '',
		video_title: '',
		video_url: '',
		video_platform: 'bunny' as 'bunny' | 'vimeo' | 'youtube',
		thumbnail_url: '',
		duration: '',
		description: ''
	});

	// File upload
	let uploadFile = $state<File | null>(null);

	// HELPERS

	function getNextMonday(): string {
		const today = new SvelteDate();
		const dayOfWeek = today.getDay();
		const daysUntilMonday = dayOfWeek === 0 ? 1 : (8 - dayOfWeek) % 7 || 7;
		const nextMonday = new SvelteDate(today);
		nextMonday.setDate(today.getDate() + daysUntilMonday);
		return nextMonday.toISOString().split('T')[0];
	}

	function formatDate(dateStr: string): string {
		return new Date(dateStr).toLocaleDateString('en-US', {
			weekday: 'short',
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}

	function detectPlatform(url: string): 'bunny' | 'vimeo' | 'youtube' {
		if (url.includes('vimeo.com')) return 'vimeo';
		if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
		return 'bunny';
	}

	function generateEmbedUrl(url: string, platform: string): string {
		if (platform === 'vimeo') {
			const match = url.match(/vimeo\.com\/(\d+)/);
			if (match) return `https://player.vimeo.com/video/${match[1]}`;
		}
		if (platform === 'youtube') {
			const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
			if (match) return `https://www.youtube.com/embed/${match[1]}`;
		}
		return url;
	}

	// DERIVED

	const isFormValid = $derived(
		form.video_url.trim() !== '' && form.video_title.trim() !== '' && form.week_of !== ''
	);

	const embedUrl = $derived(
		form.video_url ? generateEmbedUrl(form.video_url, form.video_platform) : ''
	);

	// API FUNCTIONS

	async function loadVideos() {
		// FIX-2026-04-26-audit (P1-9): cancel any prior in-flight load so a fast
		// roomSlug change doesn't race two responses.
		loadAbortController?.abort();
		const controller = new AbortController();
		loadAbortController = controller;

		isLoading = true;
		try {
			const [currentRes, archived] = await Promise.all([
				weeklyVideoApi.getCurrent(roomSlug),
				weeklyVideoApi.list(roomSlug)
			]);
			if (controller.signal.aborted) return;
			currentVideo = currentRes.data ?? null;
			archivedVideos = archived.data.filter((v) => !v.is_current);
		} catch (err) {
			if (controller.signal.aborted) return;
			logger.error('Failed to load videos:', err);
		} finally {
			if (loadAbortController === controller) loadAbortController = null;
			if (!controller.signal.aborted) isLoading = false;
		}
	}

	async function publishVideo() {
		if (!isFormValid) return;
		isUploading = true;

		try {
			await weeklyVideoApi.create({
				room_slug: roomSlug,
				week_of: form.week_of,
				week_title: form.week_title || `Week of ${formatDate(form.week_of)}`,
				video_title: form.video_title,
				video_url: form.video_url,
				video_platform: form.video_platform,
				thumbnail_url: form.thumbnail_url || undefined,
				duration: form.duration || undefined,
				description: form.description || undefined
			});

			onSuccess?.('Weekly breakdown video published');
			closeModal();
			await loadVideos();
		} catch (err) {
			onError?.('Failed to publish video');
			logger.error(err);
		} finally {
			isUploading = false;
		}
	}

	async function uploadToBunny() {
		if (!uploadFile) return;
		isUploading = true;
		uploadProgress = 0;

		try {
			// FIX-2026-04-26-audit (P0-1, P0-2, P0-3):
			// Old flow tried to read a non-existent `upload_url` from /api/admin/bunny/create-video,
			// then PUT directly to it without auth, then wrote the literal string "VIDEO_LIBRARY_ID"
			// into the embed URL (no interpolation). Replace with the real two-step proxy flow:
			//   1. POST /api/admin/bunny/create-video → { video_id, library_id, embed_url }
			//   2. PUT  /api/admin/bunny/upload?video_guid=...&library_id=... (server forwards with Bearer + Bunny key)
			// adminFetch attaches the rtp_access_token Bearer header for both requests.

			// Step 1: Create the Bunny video entry via the server proxy.
			const createRes = await adminFetch('/api/admin/bunny/create-video', {
				method: 'POST',
				body: JSON.stringify({
					title: form.video_title || uploadFile.name,
					collection_id: roomSlug
				})
			});

			if (!createRes?.success) {
				throw new Error(createRes?.error || 'Failed to create video entry');
			}

			// The backend returns shape: { success, data: { video_id|guid, library_id, embed_url? } }
			// or, in some legacy responses, the fields at the top level. Handle both.
			const payload = createRes.data ?? createRes;
			const videoId: string | undefined = payload.video_id ?? payload.guid;
			const libraryId: string | number | undefined = payload.library_id;
			const embedUrlFromBackend: string | undefined = payload.embed_url;

			if (!videoId || !libraryId) {
				throw new Error('Backend did not return video_id/library_id');
			}

			uploadProgress = 25;

			// Step 2: Upload the bytes through our PUT proxy (NOT directly to Bunny — API key never leaves server).
			// Use XHR to get progress events; the proxy reads the body via arrayBuffer().
			await new Promise<void>((resolve, reject) => {
				const xhr = new XMLHttpRequest();
				xhr.open(
					'PUT',
					`/api/admin/bunny/upload?video_guid=${encodeURIComponent(videoId)}&library_id=${encodeURIComponent(String(libraryId))}`
				);
				xhr.setRequestHeader('Content-Type', uploadFile?.type || 'video/mp4');
				xhr.withCredentials = true;
				xhr.upload.addEventListener('progress', (e) => {
					if (e.lengthComputable && uploadFile) {
						// Reserve 25-95 for upload, 95-100 for the API confirmation.
						uploadProgress = 25 + Math.round((e.loaded / e.total) * 70);
					}
				});
				xhr.addEventListener('load', () => {
					if (xhr.status >= 200 && xhr.status < 300) resolve();
					else reject(new Error(`Upload failed (${xhr.status})`));
				});
				xhr.addEventListener('error', () => reject(new Error('Upload network error')));
				xhr.send(uploadFile);
			});

			// Step 3: Update form with the real Bunny embed URL (interpolating the actual library_id).
			form.video_url =
				embedUrlFromBackend || `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;
			form.video_platform = 'bunny';

			uploadProgress = 100;
			onSuccess?.('Video uploaded to Bunny.net');
		} catch (err) {
			// FIX-2026-04-26-audit: surface the real error instead of a generic message so the admin
			// knows whether it was auth, network, or backend.
			const message = err instanceof Error ? err.message : 'Failed to upload video';
			onError?.(message);
			logger.error('[WeeklyVideoUploader] uploadToBunny failed:', err);
		} finally {
			isUploading = false;
		}
	}

	// UI HANDLERS

	function openUploadModal() {
		form = {
			week_of: getNextMonday(),
			week_title: '',
			video_title: '',
			video_url: '',
			video_platform: 'bunny',
			thumbnail_url: '',
			duration: '',
			description: ''
		};
		uploadFile = null;
		showUploadModal = true;
	}

	function closeModal() {
		showUploadModal = false;
		uploadFile = null;
	}

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
		isDragOver = true;
	}

	function handleDragLeave() {
		isDragOver = false;
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragOver = false;

		const files = e.dataTransfer?.files;
		if (files && files.length > 0) {
			const file = files[0];
			if (file.type.startsWith('video/')) {
				uploadFile = file;
				uploadMode = 'file';
				form.video_title = file.name.replace(/\.[^/.]+$/, '');
			} else {
				onError?.('Please drop a video file');
			}
		}
	}

	function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		if (input.files && input.files.length > 0) {
			uploadFile = input.files[0];
			uploadMode = 'file';
			form.video_title = uploadFile.name.replace(/\.[^/.]+$/, '');
		}
	}

	function handleUrlPaste() {
		form.video_platform = detectPlatform(form.video_url);
	}

	// LIFECYCLE
	//
	// FIX-2026-04-26-audit (P1-9): the previous `$effect` on `roomSlug` had no
	// cleanup path and used `untrack(loadVideos)`, leaving an in-flight fetch
	// running after unmount. We now (1) initialise via `onMount`, (2) refetch
	// when roomSlug changes via an explicit derived-tracked side effect, and
	// (3) carry an AbortController that `onDestroy` cancels.

	let lastLoadedRoomSlug: string | null = null;
	let loadAbortController: AbortController | null = null;

	onMount(() => {
		if (roomSlug) {
			lastLoadedRoomSlug = roomSlug;
			loadVideos();
		}
	});

	$effect(() => {
		// React only when the slug actually changes after mount.
		// Svelte MCP flags direct function calls generically here, but this is an
		// abortable network side effect keyed by `roomSlug`, not derived state mirroring.
		if (!roomSlug || roomSlug === lastLoadedRoomSlug) return;
		lastLoadedRoomSlug = roomSlug;
		loadVideos();
	});

	onDestroy(() => {
		// Abort any in-flight load so we don't mutate state on a detached component.
		loadAbortController?.abort();
		loadAbortController = null;
	});
</script>

<div class="weekly-video-uploader">
	<!-- Header -->
	<div class="uploader-header">
		<div class="header-left">
			<h3 class="uploader-title">Weekly Breakdown Video</h3>
			{#if currentVideo}
				<span class="current-badge">
					<IconPlayerPlay size={14} />
					Live
				</span>
			{/if}
		</div>
		<button class="btn-upload" onclick={openUploadModal}>
			<IconUpload size={18} />
			<span>Upload New Video</span>
		</button>
	</div>

	<!-- Current Video Display -->
	{#if isLoading}
		<div class="loading-state">
			<div class="spinner"></div>
			<span>Loading...</span>
		</div>
	{:else if currentVideo}
		<div class="current-video-card">
			<div class="video-preview">
				{#if currentVideo.thumbnail_url}
					<img
						src={currentVideo.thumbnail_url}
						alt={currentVideo.video_title}
						width="320"
						height="180"
						loading="lazy"
					/>
				{:else}
					<div class="video-placeholder">
						<IconVideo size={48} />
					</div>
				{/if}
				<a
					href={currentVideo.video_url}
					target="_blank"
					rel="noopener noreferrer"
					class="play-overlay"
				>
					<IconPlayerPlay size={32} />
				</a>
			</div>
			<div class="video-info">
				<h4 class="video-title">{currentVideo.video_title}</h4>
				<p class="video-week">{currentVideo.week_title}</p>
				<div class="video-meta">
					<span class="meta-item">
						<IconCalendar size={14} />
						Week of {formatDate(currentVideo.week_of)}
					</span>
					{#if currentVideo.duration}
						<span class="meta-item">
							<IconPlayerPlay size={14} />
							{currentVideo.duration}
						</span>
					{/if}
				</div>
				{#if currentVideo.description}
					<p class="video-description">{currentVideo.description}</p>
				{/if}
			</div>
		</div>
	{:else}
		<div class="empty-state">
			<div class="empty-icon">
				<IconVideo size={48} />
			</div>
			<h4>No Weekly Video</h4>
			<p>Upload this week's breakdown video</p>
			<button class="btn-upload-first" onclick={openUploadModal}>
				<IconUpload size={18} />
				Upload Video
			</button>
		</div>
	{/if}

	<!-- Archived Videos -->
	{#if archivedVideos.length > 0}
		<div class="archived-section">
			<div class="archived-header">
				<IconArchive size={18} />
				<span>Archived Videos ({archivedVideos.length})</span>
			</div>
			<div class="archived-list">
				{#each archivedVideos.slice(0, 5) as video, i (i)}
					<div class="archived-item">
						<span class="archived-title">{video.video_title}</span>
						<span class="archived-date">{formatDate(video.week_of)}</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>

<!-- Upload Modal -->
{#if showUploadModal}
	<div
		class="modal-overlay"
		role="dialog"
		aria-modal="true"
		tabindex="-1"
		onclick={(e) => e.target === e.currentTarget && closeModal()}
		onkeydown={(e) => e.key === 'Escape' && closeModal()}
	>
		<div class="modal-content">
			<div class="modal-header">
				<h3>Upload Weekly Breakdown Video</h3>
				<button class="modal-close" onclick={closeModal}>
					<IconX size={20} />
				</button>
			</div>

			<div class="modal-body">
				<!-- Upload Mode Tabs -->
				<div class="mode-tabs">
					<button
						class={['mode-tab', { active: uploadMode === 'url' }]}
						onclick={() => (uploadMode = 'url')}
					>
						<IconLink size={18} />
						Paste URL
					</button>
					<button
						class={['mode-tab', { active: uploadMode === 'file' }]}
						onclick={() => (uploadMode = 'file')}
					>
						<IconCloudUpload size={18} />
						Upload File
					</button>
				</div>

				{#if uploadMode === 'file'}
					<!-- Drag & Drop Zone -->
					<div
						class={['drop-zone', { 'drag-over': isDragOver, 'has-file': uploadFile }]}
						role="button"
						tabindex="0"
						aria-label="Drop zone for video files"
						ondragover={handleDragOver}
						ondragleave={handleDragLeave}
						ondrop={handleDrop}
					>
						{#if uploadFile}
							<div class="file-info">
								<IconVideo size={32} />
								<span class="file-name">{uploadFile.name}</span>
								<span class="file-size">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</span>
								<button class="btn-remove-file" onclick={() => (uploadFile = null)}>
									<IconX size={16} />
								</button>
							</div>
						{:else}
							<IconCloudUpload size={48} />
							<p class="drop-text">Drag & drop video here</p>
							<p class="drop-subtext">or</p>
							<label class="btn-browse">
								<input
									id="weeklyvideouploader-file"
									name="weeklyvideouploader_file"
									type="file"
									accept="video/*"
									onchange={handleFileSelect}
									hidden
								/>
								Browse Files
							</label>
						{/if}
					</div>

					{#if isUploading}
						<div class="upload-progress">
							<div class="progress-bar" style:width={`${uploadProgress}%`}></div>
							<span class="progress-text">{uploadProgress}% uploaded</span>
						</div>
					{/if}
				{:else}
					<!-- URL Input -->
					<div class="url-input-group">
						<label for="video_url">Video URL</label>
						<div class="url-input-wrapper">
							<input
								autocomplete="off"
								id="video_url"
								name="video_url"
								type="url"
								bind:value={form.video_url}
								oninput={handleUrlPaste}
								placeholder="https://vimeo.com/123456789 or Bunny.net embed URL"
								class="form-input"
							/>
							<span class="platform-badge">{form.video_platform}</span>
						</div>
					</div>

					<!-- Video Preview -->
					{#if embedUrl}
						<div class="video-preview-embed">
							<iframe
								src={embedUrl}
								title="Video Preview"
								frameborder="0"
								allow="autoplay; fullscreen"
							></iframe>
						</div>
					{/if}
				{/if}

				<!-- Form Fields -->
				<div class="form-fields">
					<div class="form-row">
						<div class="form-group">
							<label for="week_of">Week Of *</label>
							<input
								autocomplete="off"
								id="week_of"
								name="week_of"
								type="date"
								bind:value={form.week_of}
								class="form-input"
								required
							/>
						</div>
						<div class="form-group">
							<label for="week_title">Week Title</label>
							<input
								autocomplete="off"
								id="week_title"
								name="week_title"
								type="text"
								bind:value={form.week_title}
								placeholder="Week of Jan 27, 2026"
								class="form-input"
							/>
						</div>
					</div>

					<div class="form-group">
						<label for="video_title">Video Title *</label>
						<input
							autocomplete="off"
							id="video_title"
							name="video_title"
							type="text"
							bind:value={form.video_title}
							placeholder="Weekly Breakdown - Key Levels & Setups"
							class="form-input"
							required
						/>
					</div>

					<div class="form-row">
						<div class="form-group">
							<label for="thumbnail_url">Thumbnail URL</label>
							<input
								autocomplete="off"
								id="thumbnail_url"
								name="thumbnail_url"
								type="url"
								bind:value={form.thumbnail_url}
								placeholder="https://..."
								class="form-input"
							/>
						</div>
						<div class="form-group">
							<label for="duration">Duration</label>
							<input
								autocomplete="off"
								id="duration"
								name="duration"
								type="text"
								bind:value={form.duration}
								placeholder="12:34"
								class="form-input"
							/>
						</div>
					</div>

					<div class="form-group">
						<label for="description">Description</label>
						<textarea
							id="description"
							bind:value={form.description}
							placeholder="Brief overview of this week's content..."
							class="form-textarea"
							rows="3"
						></textarea>
					</div>
				</div>
			</div>

			<div class="modal-footer">
				<div class="archive-notice">
					<IconArchive size={16} />
					<span>Publishing will archive the current video</span>
				</div>
				<div class="footer-actions">
					<button class="btn-cancel" onclick={closeModal}>Cancel</button>
					<button
						class="btn-publish"
						onclick={
							uploadMode === 'file' && uploadFile && !form.video_url ? uploadToBunny : publishVideo
						}
						disabled={(!isFormValid && !uploadFile) || isUploading}
					>
						{#if isUploading}
							<span class="spinner-small"></span>
							{uploadMode === 'file' ? 'Uploading...' : 'Publishing...'}
						{:else}
							<IconCheck size={18} />
							Publish Video
						{/if}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.weekly-video-uploader {
		background: var(--bg-elevated, #161b22);
		border-radius: 12px;
		border: 1px solid var(--border-default, #30363d);
		overflow: hidden;
	}

	.uploader-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 16px 20px;
		border-bottom: 1px solid var(--border-default, #30363d);
		background: var(--bg-elevated, #161b22);
	}

	.header-left {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.uploader-title {
		font-size: 16px;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.current-badge {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 4px 10px;
		background: var(--success-soft, rgba(46, 160, 67, 0.15));
		color: var(--success-emphasis, #3fb950);
		border-radius: 20px;
		font-size: 12px;
		font-weight: 600;
	}

	.btn-upload {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px 16px;
		background: var(--primary-500, #e6b800);
		border: none;
		border-radius: 8px;
		font-size: 13px;
		font-weight: 600;
		color: var(--bg-base, #0d1117);
		cursor: pointer;
	}

	.btn-upload:hover {
		background: var(--primary-500, #e6b800);
	}

	/* Current Video Card */
	.current-video-card {
		display: grid;
		grid-template-columns: 280px 1fr;
		gap: 20px;
		padding: 20px;
	}

	.video-preview {
		position: relative;
		border-radius: 10px;
		overflow: hidden;
		aspect-ratio: 16/9;
		background: var(--bg-elevated, #161b22);
	}

	.video-preview img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.video-placeholder {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--text-tertiary, #6e7681);
	}

	.play-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.4);
		color: #ffffff;
		opacity: 0;
		transition: opacity 0.2s;
	}

	.video-preview:hover .play-overlay {
		opacity: 1;
	}

	.video-info {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.video-title {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
	}

	.video-week {
		margin: 0;
		font-size: 14px;
		color: var(--text-tertiary, #6e7681);
	}

	.video-meta {
		display: flex;
		gap: 16px;
		margin-top: 8px;
	}

	.meta-item {
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: 13px;
		color: var(--text-tertiary, #6e7681);
	}

	.video-description {
		margin: 8px 0 0;
		font-size: 14px;
		color: var(--text-tertiary, #6e7681);
		line-height: 1.5;
	}

	/* Loading & Empty */
	.loading-state,
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 48px 24px;
		text-align: center;
	}

	.spinner {
		width: 32px;
		height: 32px;
		border: 3px solid var(--border-default, #30363d);
		border-top-color: var(--primary-500, #e6b800);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.empty-icon {
		color: var(--text-secondary, #8b949e);
		margin-bottom: 16px;
	}

	.empty-state h4 {
		margin: 0 0 8px;
		color: var(--text-primary, #f0f6fc);
	}

	.empty-state p {
		margin: 0 0 20px;
		color: var(--text-tertiary, #6e7681);
	}

	.btn-upload-first {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 10px 20px;
		background: var(--primary-500, #e6b800);
		border: none;
		border-radius: 8px;
		font-size: 14px;
		font-weight: 600;
		color: var(--bg-base, #0d1117);
		cursor: pointer;
	}

	/* Archived Section */
	.archived-section {
		border-top: 1px solid var(--border-default, #30363d);
		padding: 16px 20px;
	}

	.archived-header {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
		margin-bottom: 12px;
	}

	.archived-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.archived-item {
		display: flex;
		justify-content: space-between;
		padding: 8px 12px;
		background: var(--bg-elevated, #161b22);
		border-radius: 6px;
		font-size: 13px;
	}

	.archived-title {
		color: var(--text-primary, #f0f6fc);
	}

	.archived-date {
		color: var(--text-secondary, #8b949e);
	}

	/* Modal */
	.modal-overlay {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
		padding: 24px;
	}

	.modal-content {
		background: var(--bg-elevated, #161b22);
		border-radius: 16px;
		width: 100%;
		max-width: 720px;
		max-height: 90vh;
		overflow-y: auto;
		box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20px 24px;
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.modal-header h3 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
	}

	.modal-close {
		padding: 8px;
		background: transparent;
		border: none;
		border-radius: 8px;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
	}

	.modal-body {
		padding: 24px;
	}

	/* Mode Tabs */
	.mode-tabs {
		display: flex;
		gap: 8px;
		margin-bottom: 20px;
	}

	.mode-tab {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 12px;
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
		border: 2px solid transparent;
		border-radius: 10px;
		font-size: 14px;
		font-weight: 500;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
		transition: all 0.15s;
	}

	.mode-tab:hover {
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
	}

	.mode-tab.active {
		background: var(--bg-elevated, #161b22);
		border-color: var(--primary-500, #e6b800);
		color: var(--primary-500, #e6b800);
	}

	/* Drop Zone */
	.drop-zone {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 48px 24px;
		border: 2px dashed var(--border-default, #30363d);
		border-radius: 12px;
		background: var(--bg-elevated, #161b22);
		transition: all 0.2s;
		margin-bottom: 20px;
	}

	.drop-zone.drag-over {
		border-color: var(--primary-500, #e6b800);
		background: rgba(20, 62, 89, 0.05);
	}

	.drop-zone.has-file {
		border-style: solid;
		border-color: var(--success-base, #2ea043);
		background: var(--success-soft, rgba(46, 160, 67, 0.15));
	}

	.drop-text {
		margin: 12px 0 4px;
		font-size: 16px;
		font-weight: 500;
		color: var(--text-primary, #f0f6fc);
	}

	.drop-subtext {
		margin: 0 0 12px;
		font-size: 13px;
		color: var(--text-secondary, #8b949e);
	}

	.btn-browse {
		padding: 10px 20px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
	}

	.btn-browse:hover {
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
	}

	.file-info {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		color: var(--success-emphasis, #3fb950);
	}

	.file-name {
		font-size: 14px;
		font-weight: 600;
	}

	.file-size {
		font-size: 13px;
		color: var(--text-tertiary, #6e7681);
	}

	.btn-remove-file {
		padding: 4px 8px;
		background: var(--error-soft, rgba(218, 54, 51, 0.15));
		border: none;
		border-radius: 4px;
		color: var(--error-emphasis, #f85149);
		cursor: pointer;
		margin-top: 8px;
	}

	/* Upload Progress */
	.upload-progress {
		margin-bottom: 20px;
	}

	.progress-bar {
		height: 8px;
		background: var(--primary-500, #e6b800);
		border-radius: 4px;
		transition: width 0.3s;
	}

	.progress-text {
		display: block;
		margin-top: 8px;
		font-size: 13px;
		color: var(--text-tertiary, #6e7681);
		text-align: center;
	}

	/* URL Input */
	.url-input-group {
		margin-bottom: 20px;
	}

	.url-input-group label {
		display: block;
		margin-bottom: 6px;
		font-size: 12px;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
		text-transform: uppercase;
	}

	.url-input-wrapper {
		position: relative;
	}

	.url-input-wrapper .form-input {
		padding-right: 80px;
	}

	.platform-badge {
		position: absolute;
		right: 8px;
		top: 50%;
		transform: translateY(-50%);
		padding: 4px 10px;
		background: var(--info-soft, rgba(56, 139, 253, 0.15));
		border-radius: 4px;
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
		color: var(--text-tertiary, #6e7681);
	}

	/* Video Preview */
	.video-preview-embed {
		margin-bottom: 20px;
		border-radius: 10px;
		overflow: hidden;
		aspect-ratio: 16/9;
		background: var(--bg-elevated, #161b22);
	}

	.video-preview-embed iframe {
		width: 100%;
		height: 100%;
	}

	/* Form Fields */
	.form-fields {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.form-row {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.form-group label {
		font-size: 12px;
		font-weight: 600;
		color: var(--text-tertiary, #6e7681);
		text-transform: uppercase;
	}

	.form-input,
	.form-textarea {
		padding: 10px 12px;
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		font-size: 14px;
	}

	.form-input:focus,
	.form-textarea:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(20, 62, 89, 0.1);
	}

	.form-textarea {
		resize: vertical;
		font-family: inherit;
	}

	/* Modal Footer */
	.modal-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 16px 24px;
		border-top: 1px solid var(--border-default, #30363d);
		background: var(--bg-elevated, #161b22);
	}

	.archive-notice {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 13px;
		color: var(--text-tertiary, #6e7681);
	}

	.footer-actions {
		display: flex;
		gap: 12px;
	}

	.btn-cancel {
		padding: 10px 20px;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--text-tertiary, #6e7681);
		cursor: pointer;
	}

	.btn-publish {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 10px 24px;
		background: var(--primary-500, #e6b800);
		border: none;
		border-radius: 8px;
		font-size: 14px;
		font-weight: 600;
		color: var(--bg-base, #0d1117);
		cursor: pointer;
	}

	.btn-publish:hover:not(:disabled) {
		background: var(--primary-500, #e6b800);
	}

	.btn-publish:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.spinner-small {
		width: 16px;
		height: 16px;
		border: 2px solid rgba(255, 255, 255, 0.3);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	/* Responsive */
	@media (max-width: 767.98px) {
		.current-video-card {
			grid-template-columns: 1fr;
		}

		.form-row {
			grid-template-columns: 1fr;
		}

		.modal-footer {
			flex-direction: column;
			gap: 12px;
		}

		.footer-actions {
			width: 100%;
		}

		.btn-cancel,
		.btn-publish {
			flex: 1;
		}
	}
</style>
