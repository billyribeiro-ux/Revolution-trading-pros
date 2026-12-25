<script lang="ts">
	/**
	 * MediaUpload Component
	 *
	 * Drag-and-drop file upload with progress tracking
	 * and optimization queue integration.
	 */
	import { mediaApi, type MediaItem, type UploadOptions } from '#lib/api/media.js';
	import Icon from '#lib/components/Icon.svelte';
	import type { Attachment } from 'svelte/attachments';
	import { SvelteMap } from 'svelte/reactivity';

	interface Props {
		collection?: string;
		preset?: string;
		multiple?: boolean;
		accept?: string;
		maxFiles?: number;
		maxSizeMB?: number;
		processImmediately?: boolean;
		onupload?: (item: MediaItem) => void;
		onerror?: (data: { file: File; error: string }) => void;
		oncomplete?: (data: { uploaded: MediaItem[]; failed: { file: File; error: string }[] }) => void;
	}

	let {
		collection,
		preset,
		multiple = true,
		accept = 'image/*',
		maxFiles = 20,
		maxSizeMB = 50,
		processImmediately = false,
		onupload,
		onerror,
		oncomplete
	}: Props = $props();

	// State
	let isDragging = $state(false);
	let isUploading = $state(false);
	const uploadProgress = new SvelteMap<string, number>();
	let uploadQueue: File[] = $state([]);
	let fileInput: HTMLInputElement | undefined;

	let totalProgress = $derived(
		uploadQueue.length > 0
			? Array.from(uploadProgress.values()).reduce((sum, p) => sum + p, 0) / uploadQueue.length
			: 0
	);

	const fileInputAttachment: Attachment<HTMLInputElement> = (element) => {
		fileInput = element;

		return () => {
			if (fileInput === element) {
				fileInput = undefined;
			}
		};
	};

	function handleDragEnter(e: DragEvent) {
		e.preventDefault();
		isDragging = true;
	}

	function handleDragLeave(e: DragEvent) {
		e.preventDefault();
		isDragging = false;
	}

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;

		const files = e.dataTransfer?.files;
		if (files) {
			handleFiles(Array.from(files));
		}
	}

	function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		if (input.files) {
			handleFiles(Array.from(input.files));
		}
		input.value = '';
	}

	function handleFiles(files: File[]) {
		// Filter valid files
		const validFiles = files.filter((file) => {
			// Check file type
			if (accept !== '*' && !file.type.match(accept.replace('*', '.*'))) {
				onerror?.({ file, error: `Invalid file type: ${file.type}` });
				return false;
			}

			// Check file size
			if (file.size > maxSizeMB * 1024 * 1024) {
				onerror?.({
					file,
					error: `File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB (max ${maxSizeMB}MB)`
				});
				return false;
			}

			return true;
		});

		// Limit number of files
		const filesToUpload = validFiles.slice(0, maxFiles);

		if (filesToUpload.length > 0) {
			uploadFiles(filesToUpload);
		}
	}

	async function uploadFiles(files: File[]) {
		isUploading = true;
		uploadQueue = files;
		uploadProgress.clear();
		for (const file of files) {
			uploadProgress.set(file.name, 0);
		}

		const uploaded: MediaItem[] = [];
		const failed: { file: File; error: string }[] = [];

		for (const file of files) {
			try {
				const options: UploadOptions = {
					...(collection && { collection }),
					...(preset && { preset }),
					process_immediately: processImmediately
				};

				// Simulate progress (real progress would need XHR)
				uploadProgress.set(file.name, 30);

				const result = await mediaApi.upload(file, options);

				uploadProgress.set(file.name, 100);

				uploaded.push(result.data);
				onupload?.(result.data);
			} catch (error) {
				const err = error as { response?: { data?: { message?: string } }; message?: string };
				const message = err?.response?.data?.message || err?.message || 'Upload failed';
				failed.push({ file, error: message });
				onerror?.({ file, error: message });
				uploadProgress.set(file.name, -1);
			}
		}

		oncomplete?.({ uploaded, failed });
		isUploading = false;
		uploadQueue = [];
		uploadProgress.clear();
	}

	function openFilePicker() {
		fileInput?.click();
	}

	function formatBytes(bytes: number): string {
		if (bytes < 1024) return bytes + ' B';
		if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
		return (bytes / 1024 / 1024).toFixed(2) + ' MB';
	}
</script>

<div class="media-upload">
	<!-- Hidden file input -->
	<input
		type="file"
		onchange={handleFileSelect}
		{accept}
		{multiple}
		class="hidden"
		{@attach fileInputAttachment}
	/>

	<!-- Drop zone -->
	<div
		class={['drop-zone', { dragging: isDragging, uploading: isUploading }]}
		role="button"
		tabindex="0"
		onclick={openFilePicker}
		onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && openFilePicker()}
		ondragenter={handleDragEnter}
		ondragleave={handleDragLeave}
		ondragover={handleDragOver}
		ondrop={handleDrop}
	>
		{#if isUploading}
			<!-- Upload progress -->
			<div class="upload-progress">
				<div class="progress-icon">
					<Icon name="IconLoader2" size={48} class="animate-spin" />
				</div>
				<div class="progress-text">
					<span class="progress-percent">{Math.round(totalProgress)}%</span>
					<span class="progress-label">
						Uploading {uploadQueue.length} file{uploadQueue.length !== 1 ? 's' : ''}...
					</span>
				</div>
				<div class="progress-bar">
					<div class="progress-fill" style:width={`${totalProgress}%`}></div>
				</div>

				<!-- File list -->
				<div class="file-list">
					{#each uploadQueue as file (file.name)}
						{const progress = $derived(uploadProgress.get(file.name) || 0)}
						<div class={['file-item', { error: progress < 0 }]}>
							<span class="file-name">{file.name}</span>
							<span class="file-size">{formatBytes(file.size)}</span>
							{#if progress >= 0}
								<span class="file-progress">{progress}%</span>
							{:else}
								<span class="file-error">Failed</span>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		{:else}
			<!-- Default state -->
			<div class="drop-content">
				<div class="drop-icon">
					<Icon name="IconUpload" size={64} />
				</div>
				<div class="drop-text">
					<span class="drop-title">
						{isDragging ? 'Drop files here' : 'Drag & drop files here'}
					</span>
					<span class="drop-subtitle">or click to browse</span>
				</div>
				<div class="drop-info">
					<span>Supported: JPEG, PNG, GIF, WebP</span>
					<span>Max size: {maxSizeMB}MB per file</span>
					{#if multiple}
						<span>Up to {maxFiles} files at once</span>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.media-upload {
		width: 100%;
	}

	.hidden {
		display: none;
	}

	.drop-zone {
		border: 2px dashed var(--border-color, #d1d5db);
		border-radius: 12px;
		padding: 2rem;
		text-align: center;
		cursor: pointer;
		transition: all 0.2s ease;
		background: var(--bg-secondary, #f9fafb);
	}

	.drop-zone:hover,
	.drop-zone.dragging {
		border-color: var(--primary-color, #3b82f6);
		background: var(--bg-hover, #eff6ff);
	}

	.drop-zone.uploading {
		cursor: default;
		border-style: solid;
		border-color: var(--primary-color, #3b82f6);
	}

	.drop-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
	}

	.drop-icon {
		color: var(--text-muted, var(--text-secondary, #8b949e));
	}

	.drop-zone:hover .drop-icon,
	.drop-zone.dragging .drop-icon {
		color: var(--primary-color, var(--info-emphasis, #58a6ff));
	}

	.drop-text {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.drop-title {
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--text-primary, var(--bg-base, #0d1117));
	}

	.drop-subtitle {
		font-size: 0.875rem;
		color: var(--text-muted, var(--text-tertiary, #6e7681));
	}

	.drop-info {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem 1rem;
		font-size: 0.75rem;
		color: var(--text-muted, var(--text-secondary, #8b949e));
	}

	.upload-progress {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
	}

	.progress-icon {
		color: var(--primary-color, var(--info-emphasis, #58a6ff));
	}

	.progress-text {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
	}

	.progress-percent {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--primary-color, var(--info-emphasis, #58a6ff));
	}

	.progress-label {
		font-size: 0.875rem;
		color: var(--text-muted, var(--text-tertiary, #6e7681));
	}

	.progress-bar {
		width: 100%;
		max-width: 300px;
		height: 8px;
		background: var(--bg-tertiary, #e5e7eb);
		border-radius: 4px;
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: var(--primary-color, #3b82f6);
		transition: width 0.3s ease;
	}

	.file-list {
		width: 100%;
		max-width: 400px;
		max-height: 200px;
		overflow-y: auto;
		margin-top: 0.5rem;
	}

	.file-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem;
		font-size: 0.75rem;
		background: var(--bg-primary, white);
		border-radius: 4px;
		margin-bottom: 0.25rem;
	}

	.file-item.error {
		background: var(--bg-error, #fef2f2);
	}

	.file-name {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-primary, var(--bg-base, #0d1117));
	}

	.file-size {
		color: var(--text-muted, var(--text-secondary, #8b949e));
	}

	.file-progress {
		color: var(--primary-color, var(--info-emphasis, #58a6ff));
		font-weight: 500;
	}

	.file-error {
		color: var(--error-color, var(--error-emphasis, #f85149));
		font-weight: 500;
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	:global(.animate-spin) {
		animation: spin 1s linear infinite;
	}
</style>
