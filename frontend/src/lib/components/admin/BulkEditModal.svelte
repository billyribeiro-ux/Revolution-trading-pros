<script lang="ts">
	/**
	 * Bulk Edit Modal - Revolution Trading Pros
	 * Apple Principal Engineer ICT 7 Grade - January 2026
	 */

	import { videoOpsApi } from '#lib/api/video-advanced.js';
	import IconEdit from '@tabler/icons-svelte-runes/icons/edit';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconMinus from '@tabler/icons-svelte-runes/icons/minus';

	interface Props {
		selectedIds: number[];
		contentTypes?: { value: string; label: string }[];
		traders?: { id: number; name: string }[];
		rooms?: { id: number; name: string }[];
		tags?: { slug: string; name: string; color: string }[];
		onSaved?: () => void;
		onClose?: () => void;
	}

	let props: Props = $props();

	// Destructure with defaults for internal use
	const selectedIds = $derived(props.selectedIds);
	const contentTypes = $derived(props.contentTypes ?? []);
	const traders = $derived(props.traders ?? []);
	const rooms = $derived(props.rooms ?? []);
	const tags = $derived(props.tags ?? []);
	const onSaved = $derived(props.onSaved);
	const onClose = $derived(props.onClose);

	let isSaving = $state(false);
	let error = $state('');

	// What to update flags
	let updateContentType = $state(false);
	let updateTrader = $state(false);
	let updatePublished = $state(false);
	let updateFeatured = $state(false);
	let updateDifficulty = $state(false);

	// Values
	let contentType = $state('');
	let traderId = $state<number | null>(null);
	let isPublished = $state(true);
	let isFeatured = $state(false);
	let difficultyLevel = $state('');

	// Tags
	let addTags = $state<string[]>([]);
	let removeTags = $state<string[]>([]);

	// Rooms
	let addRoomIds = $state<number[]>([]);
	let removeRoomIds = $state<number[]>([]);

	const difficulties = [
		{ value: 'beginner', label: 'Beginner' },
		{ value: 'intermediate', label: 'Intermediate' },
		{ value: 'advanced', label: 'Advanced' }
	];

	async function saveBulkEdit() {
		const updates: Record<string, unknown> = {};

		if (updateContentType && contentType) updates.content_type = contentType;
		if (updateTrader) updates.trader_id = traderId;
		if (updatePublished) updates.is_published = isPublished;
		if (updateFeatured) updates.is_featured = isFeatured;
		if (updateDifficulty && difficultyLevel) updates.difficulty_level = difficultyLevel;
		if (addTags.length > 0) updates.add_tags = addTags;
		if (removeTags.length > 0) updates.remove_tags = removeTags;
		if (addRoomIds.length > 0) updates.add_room_ids = addRoomIds;
		if (removeRoomIds.length > 0) updates.remove_room_ids = removeRoomIds;

		if (Object.keys(updates).length === 0) {
			error = 'No changes selected';
			return;
		}

		isSaving = true;
		error = '';

		const result = await videoOpsApi.bulkEdit({
			video_ids: selectedIds,
			updates
		});

		if (result.success) {
			if (onSaved) onSaved();
			if (onClose) onClose();
		} else {
			error = result.error || 'Failed to update videos';
		}

		isSaving = false;
	}

	function toggleAddTag(slug: string) {
		if (addTags.includes(slug)) {
			addTags = addTags.filter((t) => t !== slug);
		} else {
			addTags = [...addTags, slug];
			// Remove from removeTags if present
			removeTags = removeTags.filter((t) => t !== slug);
		}
	}

	function toggleRemoveTag(slug: string) {
		if (removeTags.includes(slug)) {
			removeTags = removeTags.filter((t) => t !== slug);
		} else {
			removeTags = [...removeTags, slug];
			// Remove from addTags if present
			addTags = addTags.filter((t) => t !== slug);
		}
	}

	function toggleAddRoom(id: number) {
		if (addRoomIds.includes(id)) {
			addRoomIds = addRoomIds.filter((r) => r !== id);
		} else {
			addRoomIds = [...addRoomIds, id];
			removeRoomIds = removeRoomIds.filter((r) => r !== id);
		}
	}

	function toggleRemoveRoom(id: number) {
		if (removeRoomIds.includes(id)) {
			removeRoomIds = removeRoomIds.filter((r) => r !== id);
		} else {
			removeRoomIds = [...removeRoomIds, id];
			addRoomIds = addRoomIds.filter((r) => r !== id);
		}
	}

	function tagActionClass(action: 'add' | 'remove', active: boolean) {
		return {
			'btn-tag-action': true,
			[action]: true,
			active
		};
	}

	function roomActionClass(action: 'add' | 'remove', active: boolean) {
		return {
			'btn-room-action': true,
			[action]: true,
			active
		};
	}
</script>

<div class="bulk-edit-modal">
	<div class="modal-header">
		<div class="header-left">
			<IconEdit size={24} />
			<h3>Bulk Edit {selectedIds.length} Videos</h3>
		</div>
		{#if onClose}
			<button type="button" class="btn-close" onclick={onClose}>
				<IconX size={20} />
			</button>
		{/if}
	</div>

	{#if error}
		<div class="error-message">{error}</div>
	{/if}

	<div class="edit-sections">
		<!-- Content Type -->
		<div class="edit-section">
			<label class="section-toggle" for="bulk-update-content-type">
				<input
					type="checkbox"
					id="bulk-update-content-type"
					name="bulk_update_content_type"
					bind:checked={updateContentType}
				/>
				<span>Change Content Type</span>
			</label>
			{#if updateContentType}
				<select id="bulk-content-type" name="bulk_content_type" bind:value={contentType}>
					<option value="">Select content type...</option>
					{#each contentTypes as ct (ct.value)}
						<option value={ct.value}>{ct.label}</option>
					{/each}
				</select>
			{/if}
		</div>

		<!-- Trader -->
		<div class="edit-section">
			<label class="section-toggle" for="bulk-update-trader">
				<input
					type="checkbox"
					id="bulk-update-trader"
					name="bulk_update_trader"
					bind:checked={updateTrader}
				/>
				<span>Change Trader</span>
			</label>
			{#if updateTrader}
				<select id="bulk-trader-id" name="bulk_trader_id" bind:value={traderId}>
					<option value={null}>No trader</option>
					{#each traders as trader (trader.id)}
						<option value={trader.id}>{trader.name}</option>
					{/each}
				</select>
			{/if}
		</div>

		<!-- Published -->
		<div class="edit-section">
			<label class="section-toggle" for="bulk-update-published">
				<input
					type="checkbox"
					id="bulk-update-published"
					name="bulk_update_published"
					bind:checked={updatePublished}
				/>
				<span>Change Published Status</span>
			</label>
			{#if updatePublished}
				<div class="radio-group">
					<label for="bulk-published-yes">
						<input
							type="radio"
							id="bulk-published-yes"
							name="bulk_published"
							bind:group={isPublished}
							value={true}
						/>
						Published
					</label>
					<label for="bulk-published-no">
						<input
							type="radio"
							id="bulk-published-no"
							name="bulk_published"
							bind:group={isPublished}
							value={false}
						/>
						Unpublished
					</label>
				</div>
			{/if}
		</div>

		<!-- Featured -->
		<div class="edit-section">
			<label class="section-toggle" for="bulk-update-featured">
				<input
					type="checkbox"
					id="bulk-update-featured"
					name="bulk_update_featured"
					bind:checked={updateFeatured}
				/>
				<span>Change Featured Status</span>
			</label>
			{#if updateFeatured}
				<div class="radio-group">
					<label for="bulk-featured-yes">
						<input
							type="radio"
							id="bulk-featured-yes"
							name="bulk_featured"
							bind:group={isFeatured}
							value={true}
						/>
						Featured
					</label>
					<label for="bulk-featured-no">
						<input
							type="radio"
							id="bulk-featured-no"
							name="bulk_featured"
							bind:group={isFeatured}
							value={false}
						/>
						Not Featured
					</label>
				</div>
			{/if}
		</div>

		<!-- Difficulty -->
		<div class="edit-section">
			<label class="section-toggle" for="bulk-update-difficulty">
				<input
					type="checkbox"
					id="bulk-update-difficulty"
					name="bulk_update_difficulty"
					bind:checked={updateDifficulty}
				/>
				<span>Change Difficulty Level</span>
			</label>
			{#if updateDifficulty}
				<select
					id="bulk-difficulty-level"
					name="bulk_difficulty_level"
					bind:value={difficultyLevel}
				>
					<option value="">Select difficulty...</option>
					{#each difficulties as d (d.value)}
						<option value={d.value}>{d.label}</option>
					{/each}
				</select>
			{/if}
		</div>

		<!-- Tags -->
		{#if tags.length > 0}
			<div class="edit-section tags-section">
				<h4>Modify Tags</h4>
				<div class="tags-grid">
					{#each tags as tag (tag.slug)}
						<div class="tag-item">
							<span class="tag-name" style:--tag-color={tag.color}>{tag.name}</span>
							<div class="tag-actions">
								<button
									type="button"
									class={tagActionClass('add', addTags.includes(tag.slug))}
									onclick={() => toggleAddTag(tag.slug)}
									title="Add tag"
									aria-label="Add tag"
								>
									<IconPlus size={14} />
								</button>
								<button
									type="button"
									class={tagActionClass('remove', removeTags.includes(tag.slug))}
									onclick={() => toggleRemoveTag(tag.slug)}
									title="Remove tag"
									aria-label="Remove tag"
								>
									<IconMinus size={14} />
								</button>
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Rooms -->
		{#if rooms.length > 0}
			<div class="edit-section rooms-section">
				<h4>Modify Room Assignments</h4>
				<div class="rooms-grid">
					{#each rooms as room (room.id)}
						<div class="room-item">
							<span class="room-name">{room.name}</span>
							<div class="room-actions">
								<button
									type="button"
									class={roomActionClass('add', addRoomIds.includes(room.id))}
									onclick={() => toggleAddRoom(room.id)}
									title="Add to room"
									aria-label="Add to room"
								>
									<IconPlus size={14} />
								</button>
								<button
									type="button"
									class={roomActionClass('remove', removeRoomIds.includes(room.id))}
									onclick={() => toggleRemoveRoom(room.id)}
									title="Remove from room"
									aria-label="Remove from room"
								>
									<IconMinus size={14} />
								</button>
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	<div class="modal-actions">
		<button type="button" class="btn-cancel" onclick={onClose}>Cancel</button>
		<button type="button" class="btn-save" onclick={saveBulkEdit} disabled={isSaving}>
			<IconCheck size={16} />
			{isSaving ? 'Saving...' : `Update ${selectedIds.length} Videos`}
		</button>
	</div>
</div>

<style>
	/* ═══════════════════════════════════════════════════════════════════════════
	   BULK EDIT MODAL - ICT 7 Principal Engineer Grade
	   ═══════════════════════════════════════════════════════════════════════════ */

	.bulk-edit-modal {
		background: var(--admin-surface-primary);
		border-radius: var(--radius-xl);
		padding: var(--space-6);
		max-width: 500px;
		width: 100%;
		max-height: 80vh;
		overflow-y: auto;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: var(--space-6);
	}

	.header-left {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		color: var(--admin-text-primary);
	}

	.header-left h3 {
		margin: 0;
		font-size: var(--text-lg);
		font-weight: var(--font-semibold);
		color: var(--admin-text-primary);
	}

	.btn-close {
		background: transparent;
		border: none;
		color: var(--admin-text-muted);
		cursor: pointer;
		padding: var(--space-2);
		border-radius: var(--radius-sm);
		transition: var(--transition-all);
		min-width: 44px;
		min-height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.btn-close:hover {
		background: var(--admin-surface-hover);
		color: var(--admin-text-primary);
	}

	.error-message {
		background: var(--color-loss-bg);
		border: 1px solid var(--color-loss);
		color: var(--color-loss);
		padding: var(--space-3);
		border-radius: var(--radius-md);
		margin-bottom: var(--space-4);
		font-size: var(--text-sm);
	}

	.edit-sections {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.edit-section {
		background: var(--admin-surface-sunken);
		padding: var(--space-4);
		border-radius: var(--radius-md);
	}

	.section-toggle {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		cursor: pointer;
		color: var(--admin-text-primary);
		min-height: 44px;
	}

	.section-toggle input {
		accent-color: var(--admin-accent-primary);
		width: 18px;
		height: 18px;
	}

	.edit-section select {
		width: 100%;
		margin-top: var(--space-3);
		padding: var(--space-3);
		background: var(--admin-surface-primary);
		border: 1px solid var(--admin-border-subtle);
		border-radius: var(--radius-md);
		color: var(--admin-text-primary);
		font-size: var(--text-sm);
		transition: var(--transition-colors);
		min-height: 44px;
	}

	.edit-section select:focus {
		outline: none;
		border-color: var(--admin-accent-primary);
		box-shadow: var(--admin-focus-ring);
	}

	.radio-group {
		display: flex;
		gap: var(--space-4);
		margin-top: var(--space-3);
	}

	.radio-group label {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		cursor: pointer;
		color: var(--admin-text-primary);
		min-height: 44px;
	}

	.radio-group input {
		accent-color: var(--admin-accent-primary);
		width: 18px;
		height: 18px;
	}

	.tags-section h4,
	.rooms-section h4 {
		margin: 0 0 var(--space-3);
		font-size: var(--text-sm);
		font-weight: var(--font-medium);
		color: var(--admin-text-muted);
	}

	.tags-grid,
	.rooms-grid {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.tag-item,
	.room-item {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-2);
		background: var(--admin-surface-primary);
		border-radius: var(--radius-md);
		font-size: var(--text-xs);
		color: var(--admin-text-primary);
	}

	.tag-name {
		padding: var(--space-1) var(--space-2);
		background: var(--tag-color, var(--admin-accent-primary));
		border-radius: var(--radius-sm);
		color: var(--color-text-primary);
	}

	.tag-actions,
	.room-actions {
		display: flex;
		gap: var(--space-1);
	}

	.btn-tag-action,
	.btn-room-action {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		background: var(--admin-surface-sunken);
		border: none;
		border-radius: var(--radius-sm);
		color: var(--admin-text-muted);
		cursor: pointer;
		transition: var(--transition-all);
	}

	.btn-tag-action:hover,
	.btn-room-action:hover {
		background: var(--admin-surface-hover);
	}

	.btn-tag-action.add.active,
	.btn-room-action.add.active {
		background: var(--color-profit);
		color: var(--color-bg-card);
	}

	.btn-tag-action.remove.active,
	.btn-room-action.remove.active {
		background: var(--color-loss);
		color: var(--color-bg-card);
	}

	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-3);
		margin-top: var(--space-6);
		padding-top: var(--space-4);
		border-top: 1px solid var(--admin-border-subtle);
	}

	.btn-cancel {
		padding: var(--space-3) var(--space-4);
		background: transparent;
		border: 1px solid var(--admin-border-subtle);
		color: var(--admin-text-secondary);
		border-radius: var(--radius-md);
		cursor: pointer;
		font-size: var(--text-sm);
		font-weight: var(--font-medium);
		transition: var(--transition-all);
		min-height: 44px;
	}

	.btn-cancel:hover {
		background: var(--admin-surface-hover);
		border-color: var(--admin-border-light);
	}

	.btn-save {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-3) var(--space-4);
		background: var(--admin-accent-primary);
		color: var(--color-text-primary);
		border: none;
		border-radius: var(--radius-md);
		cursor: pointer;
		font-size: var(--text-sm);
		font-weight: var(--font-medium);
		transition: var(--transition-all);
		min-height: 44px;
	}

	.btn-save:hover:not(:disabled) {
		background: var(--admin-accent-primary-hover);
	}

	.btn-save:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	/* ═══════════════════════════════════════════════════════════════════════════
	   2026 MOBILE-FIRST RESPONSIVE DESIGN
	   Breakpoints: xs(360px), sm(640px), md(768px), lg(1024px)
	   ═══════════════════════════════════════════════════════════════════════════ */

	/* Mobile: Full-screen bottom sheet */
	@media (max-width: 639px) {
		.bulk-edit-modal {
			position: fixed;
			inset: 0;
			border-radius: 0;
			padding: var(--space-4);
			padding-top: calc(var(--space-4) + env(safe-area-inset-top, 0));
			padding-bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0));
			max-width: 100%;
			max-height: 100dvh;
			overflow-y: auto;
			-webkit-overflow-scrolling: touch;
		}

		.modal-header {
			position: sticky;
			top: 0;
			z-index: 10;
			background: var(--admin-surface-primary);
			padding-bottom: var(--space-4);
			margin-bottom: var(--space-4);
			border-bottom: 1px solid var(--admin-border-subtle);
		}

		.modal-actions {
			position: sticky;
			bottom: 0;
			z-index: 10;
			flex-direction: column;
			gap: var(--space-3);
			background: var(--admin-surface-primary);
			margin-top: var(--space-4);
			padding-top: var(--space-4);
			padding-bottom: env(safe-area-inset-bottom, 0);
		}

		.btn-cancel,
		.btn-save {
			width: 100%;
			justify-content: center;
			min-height: 48px;
		}

		.radio-group {
			flex-direction: column;
			gap: var(--space-2);
		}

		/* Touch targets */
		.btn-tag-action,
		.btn-room-action {
			width: 36px;
			height: 36px;
		}
	}

	/* xs: Extra small devices (< 360px) */
	@media (max-width: 359px) {
		.bulk-edit-modal {
			padding: var(--space-3);
		}

		.header-left h3 {
			font-size: var(--text-base);
		}

		.tags-grid,
		.rooms-grid {
			gap: var(--space-1);
		}

		.tag-item,
		.room-item {
			flex-wrap: wrap;
		}
	}

	/* sm: 640px+ - Centered modal */
	@media (min-width: 640px) {
		.bulk-edit-modal {
			position: relative;
			max-width: 500px;
			border-radius: var(--radius-xl);
		}
	}

	/* Landscape orientation */
	@media (max-height: 500px) and (orientation: landscape) {
		.bulk-edit-modal {
			max-height: 100dvh;
		}

		.modal-header {
			margin-bottom: var(--space-3);
		}

		.edit-sections {
			gap: var(--space-3);
		}

		.edit-section {
			padding: var(--space-3);
		}

		.modal-actions {
			flex-direction: row;
			margin-top: var(--space-3);
		}
	}

	/* Touch device adjustments */
	@media (hover: none) and (pointer: coarse) {
		.btn-close,
		.btn-cancel,
		.btn-save,
		.section-toggle,
		.radio-group label,
		.edit-section select {
			min-height: 44px;
			-webkit-tap-highlight-color: transparent;
			touch-action: manipulation;
		}

		.btn-tag-action,
		.btn-room-action {
			width: 40px;
			height: 40px;
		}
	}

	/* ═══════════════════════════════════════════════════════════════════════════
	   ACCESSIBILITY
	   ═══════════════════════════════════════════════════════════════════════════ */

	@media (prefers-reduced-motion: reduce) {
		.btn-close,
		.btn-cancel,
		.btn-save,
		.btn-tag-action,
		.btn-room-action,
		.edit-section select {
			transition: none;
		}
	}

	@media (prefers-contrast: high) {
		.bulk-edit-modal {
			border: 2px solid var(--admin-text-primary);
		}

		.edit-section {
			border: 1px solid var(--admin-border-light);
		}

		.btn-cancel,
		.btn-save {
			border: 2px solid currentColor;
		}
	}
</style>
