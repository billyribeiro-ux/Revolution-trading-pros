<!--
/**
 * Revolution Trading Pros - Enterprise Block Editor
 * World-class blog editor surpassing WordPress Elementor Pro
 *
 * FEATURES:
 * - 30+ block types with drag-and-drop
 * - AI-powered writing assistant
 * - Real-time preview (desktop/tablet/mobile)
 * - Undo/Redo with unlimited history
 * - Auto-save with revision control
 * - SEO analyzer with real-time scoring
 * - Keyboard shortcuts
 * - Full accessibility (ARIA)
 * - Collaboration comments
 *
 */
-->

<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import {
		IconPlus,
		IconGripVertical,
		IconTrash,
		IconCopy,
		IconSettings,
		IconChevronUp,
		IconChevronDown,
		IconMaximize,
		IconMinimize,
		IconDeviceFloppy,
		IconCloudUpload,
		IconSearch,
		IconRobot,
		IconSeo,
		IconStack2,
		IconKeyboard,
		IconHistory,
		IconCalendar
	} from '#lib/icons/index.js';

	import type { Block, BlockType, EditorState, SEOAnalysis, Revision } from './types';
	import type { Block as CMSBlock } from '#lib/components/cms/blocks/types.js';

	import { setBlockStateManager, BlockStateManager } from '#lib/stores/blockState.svelte.js';
	import { BLOCK_DEFINITIONS } from './types';

	const blockStateManager = new BlockStateManager();
	setBlockStateManager(blockStateManager);

	// Import sub-components (we'll create these)
	import BlockInserter from './BlockInserter.svelte';
	import BlockRenderer from './BlockRenderer.svelte';
	import BlockSettingsPanel from './BlockSettingsPanel.svelte';
	import AIAssistant from './AIAssistant.svelte';
	import SEOAnalyzer from './SEOAnalyzer.svelte';
	import RevisionHistory from './RevisionHistory.svelte';
	import KeyboardShortcuts from './KeyboardShortcuts.svelte';
	import SchedulingPanel from './SchedulingPanel.svelte';

	// Extracted leaf components (R7-C)
	import DropIndicator from './block-editor/DropIndicator.svelte';
	import MultiSelectionBadge from './block-editor/MultiSelectionBadge.svelte';
	import AnnouncementsLiveRegion from './block-editor/AnnouncementsLiveRegion.svelte';
	import EmptyEditorState from './block-editor/EmptyEditorState.svelte';
	import UndoRedoControls from './block-editor/UndoRedoControls.svelte';
	import DevicePreviewToggle from './block-editor/DevicePreviewToggle.svelte';
	import ViewModeToggle from './block-editor/ViewModeToggle.svelte';
	import SaveStatusIndicator from './block-editor/SaveStatusIndicator.svelte';
	import BlockLayersPanel from './block-editor/BlockLayersPanel.svelte';

	// Props

	interface Props {
		blocks?: Block[];
		contentId?: string;
		postTitle?: string;
		postSlug?: string;
		postExcerpt?: string;
		metaTitle?: string;
		metaDescription?: string;
		focusKeyword?: string;
		onchange?: (blocks: Block[]) => void;
		onsave?: (blocks: Block[]) => void;
		onpublish?: (blocks: Block[]) => void;
		autosaveInterval?: number;
		readOnly?: boolean;
	}

	let { blocks = $bindable([]), ...props }: Props = $props();
	const contentId = $derived(props.contentId ?? '');
	const postTitle = $derived(props.postTitle ?? '');
	const postSlug = $derived(props.postSlug ?? '');
	const metaDescription = $derived(props.metaDescription ?? '');
	const focusKeyword = $derived(props.focusKeyword ?? '');
	const onchange = $derived(props.onchange);
	const onsave = $derived(props.onsave);
	const onpublish = $derived(props.onpublish);
	const autosaveInterval = $derived(props.autosaveInterval ?? 30000);
	const readOnly = $derived(props.readOnly ?? false);

	// State

	let editorState = $state<EditorState>({
		blocks: [...blocks],
		selectedBlockId: null,
		selectedBlockIds: [], // Multi-selection
		hoveredBlockId: null,
		focusedBlockId: null,
		clipboard: null,
		clipboardMulti: [], // Multi-block clipboard
		history: {
			past: [],
			present: [...blocks],
			future: [],
			maxSize: 100
		},
		isDragging: false,
		draggedBlockId: null,
		draggedBlockIds: [], // Multi-block drag
		dropTargetIndex: null,
		dropPosition: null, // Enhanced drop positioning
		viewMode: 'edit',
		devicePreview: 'desktop',
		zoom: 100,
		showGrid: false,
		showOutlines: false,
		sidebarTab: 'blocks',
		isFullscreen: false,
		autosaveEnabled: true,
		lastSaved: null,
		hasUnsavedChanges: false,
		// Enhanced drag-drop state
		dragPreviewOffset: null,
		lastDropAction: null
	});

	// Enhanced Drag-Drop State (Apple Principal Engineer Grade)

	// Touch drag state
	let touchDragState = $state<{
		isActive: boolean;
		startY: number;
		currentY: number;
		longPressTimer: ReturnType<typeof setTimeout> | null;
		touchStartTime: number;
		isDragging: boolean;
	}>({
		isActive: false,
		startY: 0,
		currentY: 0,
		longPressTimer: null,
		touchStartTime: 0,
		isDragging: false
	});

	// Auto-scroll state
	let autoScrollState = $state<{
		isScrolling: boolean;
		direction: 'up' | 'down' | null;
		speed: number;
		rafId: number | null;
	}>({
		isScrolling: false,
		direction: null,
		speed: 0,
		rafId: null
	});

	// Drag visual feedback state
	let dragVisuals = $state<{
		ghostElement: HTMLElement | null;
		dropIndicatorY: number;
		dropIndicatorVisible: boolean;
		springValue: number;
		targetSpringValue: number;
	}>({
		ghostElement: null,
		dropIndicatorY: 0,
		dropIndicatorVisible: false,
		springValue: 0,
		targetSpringValue: 0
	});

	// Screen reader announcements
	let announcements = $state<string[]>([]);

	// UI State
	let showBlockInserter = $state(false);
	let inserterPosition = $state<{ x: number; y: number } | null>(null);
	let inserterIndex = $state(0);
	let searchQuery = $state('');
	let showKeyboardHelp = $state(false);
	let showRevisions = $state(false);
	let showScheduling = $state(false);
	let isSaving = $state(false);
	let saveError = $state<string | null>(null);

	// Revisions State
	let revisions = $state<Revision[]>([]);

	// Refs
	let editorContainer: HTMLDivElement | null = null;
	let autosaveTimer: ReturnType<typeof setInterval> | null = null;
	let isComponentMounted = false;
	let saveRequestGeneration = 0;
	const transientTimers = new SvelteSet<ReturnType<typeof setTimeout>>();
	const transientAnimationFrames = new SvelteSet<number>();

	// Computed

	let canUndo = $derived(editorState.history.past.length > 0);
	let canRedo = $derived(editorState.history.future.length > 0);
	let selectedBlock = $derived(
		editorState.selectedBlockId
			? editorState.blocks.find((b) => b.id === editorState.selectedBlockId)
			: null
	);
	let wordCount = $derived(calculateWordCount(editorState.blocks));
	let readTime = $derived(Math.ceil(wordCount / 200));
	let blockCount = $derived(editorState.blocks.length);
	let seoAnalysis = $derived(analyzeSEO(editorState.blocks));

	// Lifecycle

	onMount(() => {
		isComponentMounted = true;
		// Start autosave
		if (autosaveInterval > 0 && editorState.autosaveEnabled) {
			autosaveTimer = setInterval(() => void handleAutosave(), autosaveInterval);
		}

		// Add keyboard listeners
		window.addEventListener('keydown', handleGlobalKeydown);
	});

	onDestroy(() => {
		isComponentMounted = false;
		saveRequestGeneration += 1;
		clearAutosaveTimer();
		clearTransientTimers();
		clearTransientAnimationFrames();
		window.removeEventListener('keydown', handleGlobalKeydown);
		// Clean up touch drag timer
		cancelTouchLongPress();
		// Clean up auto-scroll
		stopAutoScroll();
	});

	function clearAutosaveTimer() {
		if (!autosaveTimer) return;
		clearInterval(autosaveTimer);
		autosaveTimer = null;
	}

	// Block Operations

	function captureEditorContainer(node: HTMLDivElement) {
		editorContainer = node;

		return () => {
			if (editorContainer === node) editorContainer = null;
		};
	}

	function commitBlocks(nextBlocks: Block[], options: { dirty?: boolean; notify?: boolean } = {}) {
		const { dirty = true, notify = true } = options;
		const committedBlocks = [...nextBlocks];
		editorState.blocks = committedBlocks;
		blocks = committedBlocks;

		if (dirty) {
			editorState.hasUnsavedChanges = true;
		}

		if (notify) {
			onchange?.(committedBlocks);
		}
	}

	function generateBlockId(): string {
		return `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
	}

	function createBlock(type: BlockType): Block {
		const definition = BLOCK_DEFINITIONS[type];
		return {
			id: generateBlockId(),
			type,
			content: { ...definition.defaultContent },
			settings: { ...definition.defaultSettings },
			metadata: {
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
				version: 1
			}
		};
	}

	function addBlock(type: BlockType, index?: number) {
		const newBlock = createBlock(type);
		const insertIndex = index ?? editorState.blocks.length;

		pushToHistory();

		const newBlocks = [...editorState.blocks];
		newBlocks.splice(insertIndex, 0, newBlock);
		commitBlocks(newBlocks);
		editorState.selectedBlockId = newBlock.id;

		showBlockInserter = false;

		// Focus the new block
		void tick().then(() => {
			if (!isComponentMounted) return;
			const blockEl = document.querySelector(`[data-block-id="${newBlock.id}"]`);
			if (blockEl) {
				(blockEl as HTMLElement).focus();
			}
		});
	}

	function updateBlock(blockId: string, updates: Partial<Block>) {
		pushToHistory();

		commitBlocks(
			editorState.blocks.map((block) =>
				block.id === blockId
					? {
							...block,
							...updates,
							metadata: {
								...block.metadata,
								updatedAt: new Date().toISOString(),
								version: block.metadata.version + 1
							}
						}
					: block
			)
		);
	}

	function deleteBlock(blockId: string) {
		pushToHistory();

		const index = editorState.blocks.findIndex((b) => b.id === blockId);
		commitBlocks(editorState.blocks.filter((b) => b.id !== blockId));

		// Select adjacent block
		if (editorState.blocks.length > 0) {
			const newIndex = Math.min(index, editorState.blocks.length - 1);
			editorState.selectedBlockId = editorState.blocks[newIndex]?.id ?? null;
		} else {
			editorState.selectedBlockId = null;
		}
	}

	function duplicateBlock(blockId: string) {
		const block = editorState.blocks.find((b) => b.id === blockId);
		if (!block) return;

		pushToHistory();

		const duplicated: Block = {
			...JSON.parse(JSON.stringify(block)),
			id: generateBlockId(),
			metadata: {
				...block.metadata,
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
				version: 1
			}
		};

		const index = editorState.blocks.findIndex((b) => b.id === blockId);
		const newBlocks = [...editorState.blocks];
		newBlocks.splice(index + 1, 0, duplicated);
		commitBlocks(newBlocks);
		editorState.selectedBlockId = duplicated.id;
	}

	function moveBlock(blockId: string, direction: 'up' | 'down') {
		const index = editorState.blocks.findIndex((b) => b.id === blockId);
		if (index === -1) return;

		const newIndex = direction === 'up' ? index - 1 : index + 1;
		if (newIndex < 0 || newIndex >= editorState.blocks.length) return;

		pushToHistory();

		const newBlocks = [...editorState.blocks];
		const blockA = newBlocks[index];
		const blockB = newBlocks[newIndex];
		if (blockA && blockB) {
			[newBlocks[index], newBlocks[newIndex]] = [blockB, blockA];
			commitBlocks(newBlocks);
		}
	}

	// Enhanced Drag and Drop (Apple Principal Engineer Grade)

	// Screen reader announcement helper
	function announce(message: string, _priority: 'polite' | 'assertive' = 'polite') {
		announcements = [...announcements, message];
		// Clear old announcements after they've been read
		const timeout = setTimeout(() => {
			transientTimers.delete(timeout);
			if (!isComponentMounted) return;
			announcements = announcements.slice(1);
		}, 1000);
		transientTimers.add(timeout);
	}

	function clearTransientTimers() {
		for (const timeout of transientTimers) {
			clearTimeout(timeout);
		}
		transientTimers.clear();
	}

	function clearTransientAnimationFrames() {
		for (const frame of transientAnimationFrames) {
			cancelAnimationFrame(frame);
		}
		transientAnimationFrames.clear();
	}

	// Multi-selection helpers
	function isBlockSelected(blockId: string): boolean {
		return (
			editorState.selectedBlockIds.includes(blockId) || editorState.selectedBlockId === blockId
		);
	}

	function toggleBlockSelection(blockId: string, addToSelection: boolean) {
		if (addToSelection) {
			// Shift/Cmd+click: add to selection
			if (editorState.selectedBlockIds.includes(blockId)) {
				editorState.selectedBlockIds = editorState.selectedBlockIds.filter((id) => id !== blockId);
			} else {
				editorState.selectedBlockIds = [...editorState.selectedBlockIds, blockId];
			}
			editorState.selectedBlockId = blockId;
		} else {
			// Normal click: single selection
			editorState.selectedBlockIds = [blockId];
			editorState.selectedBlockId = blockId;
		}
	}

	function selectBlockRange(fromId: string, toId: string) {
		const fromIndex = editorState.blocks.findIndex((b) => b.id === fromId);
		const toIndex = editorState.blocks.findIndex((b) => b.id === toId);
		if (fromIndex === -1 || toIndex === -1) return;

		const start = Math.min(fromIndex, toIndex);
		const end = Math.max(fromIndex, toIndex);
		editorState.selectedBlockIds = editorState.blocks.slice(start, end + 1).map((b) => b.id);
		editorState.selectedBlockId = toId;
	}

	// Enhanced drag start with multi-block support
	function handleDragStart(e: DragEvent, blockId: string) {
		if (readOnly) return;

		// Determine which blocks to drag
		const blocksToDrag = isBlockSelected(blockId)
			? editorState.selectedBlockIds.length > 0
				? editorState.selectedBlockIds
				: [blockId]
			: [blockId];

		editorState.isDragging = true;
		editorState.draggedBlockId = blockId;
		editorState.draggedBlockIds = blocksToDrag;

		if (e.dataTransfer) {
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData('text/plain', JSON.stringify(blocksToDrag));

			// Create custom drag preview
			const preview = createDragPreview(blocksToDrag);
			if (preview) {
				e.dataTransfer.setDragImage(preview, 20, 20);
				// Clean up preview after drag
				const frame = requestAnimationFrame(() => {
					transientAnimationFrames.delete(frame);
					if (preview.parentNode) {
						preview.parentNode.removeChild(preview);
					}
				});
				transientAnimationFrames.add(frame);
			}
		}

		// Store offset for positioning
		const target = e.target as HTMLElement;
		const rect = target.getBoundingClientRect();
		editorState.dragPreviewOffset = {
			x: e.clientX - rect.left,
			y: e.clientY - rect.top
		};

		// Announce for screen readers
		const blockNames = blocksToDrag.map((id) => {
			const block = editorState.blocks.find((b) => b.id === id);
			return block ? BLOCK_DEFINITIONS[block.type]?.name || block.type : 'Block';
		});
		announce(
			`Started dragging ${blocksToDrag.length > 1 ? `${blocksToDrag.length} blocks` : blockNames[0]}. Use arrow keys to move, Enter to drop, Escape to cancel.`,
			'assertive'
		);
	}

	// Create custom drag preview element
	function createDragPreview(blockIds: string[]): HTMLElement | null {
		const preview = document.createElement('div');
		preview.className = 'drag-preview';
		preview.style.cssText = `
			position: fixed;
			top: -1000px;
			left: -1000px;
			padding: 12px 16px;
			background: #e6b800;
			color: #0d1117;
			border-radius: 8px;
			font-size: 14px;
			font-weight: 500;
			box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
			display: flex;
			align-items: center;
			gap: 8px;
			pointer-events: none;
			z-index: 10000;
		`;

		if (blockIds.length > 1) {
			preview.innerHTML = `
				<span style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; background: rgba(255,255,255,0.2); border-radius: 50%; font-size: 12px;">${blockIds.length}</span>
				<span>blocks selected</span>
			`;
		} else {
			const block = editorState.blocks.find((b) => b.id === blockIds[0]);
			const blockName = block ? BLOCK_DEFINITIONS[block.type]?.name || block.type : 'Block';
			preview.textContent = blockName;
		}

		document.body.appendChild(preview);
		return preview;
	}

	// Enhanced drag over with position detection
	function handleDragOver(e: DragEvent, index: number) {
		e.preventDefault();
		if (!editorState.isDragging) return;

		const target = e.currentTarget as HTMLElement;
		const rect = target.getBoundingClientRect();
		const midpoint = rect.top + rect.height / 2;

		// Determine if drop should be before or after this block
		const position: 'before' | 'after' = e.clientY < midpoint ? 'before' : 'after';

		editorState.dropTargetIndex = index;
		editorState.dropPosition = position;

		// Update drop indicator position with spring animation
		const indicatorY = position === 'before' ? rect.top : rect.bottom;
		dragVisuals.targetSpringValue = indicatorY;
		dragVisuals.dropIndicatorVisible = true;
		dragVisuals.dropIndicatorY = indicatorY;

		// Handle auto-scroll
		handleAutoScroll(e.clientY);
	}

	// Auto-scroll when dragging near edges
	function handleAutoScroll(clientY: number) {
		const canvas = document.querySelector('.editor-canvas') as HTMLElement;
		if (!canvas) return;

		const rect = canvas.getBoundingClientRect();
		const threshold = 80;
		const maxSpeed = 15;

		if (clientY < rect.top + threshold) {
			// Scroll up
			const distance = rect.top + threshold - clientY;
			const speed = Math.min(maxSpeed, (distance / threshold) * maxSpeed);
			startAutoScroll('up', speed);
		} else if (clientY > rect.bottom - threshold) {
			// Scroll down
			const distance = clientY - (rect.bottom - threshold);
			const speed = Math.min(maxSpeed, (distance / threshold) * maxSpeed);
			startAutoScroll('down', speed);
		} else {
			stopAutoScroll();
		}
	}

	function startAutoScroll(direction: 'up' | 'down', speed: number) {
		if (autoScrollState.isScrolling && autoScrollState.direction === direction) {
			autoScrollState.speed = speed;
			return;
		}

		stopAutoScroll();
		autoScrollState.isScrolling = true;
		autoScrollState.direction = direction;
		autoScrollState.speed = speed;

		const scroll = () => {
			const canvas = document.querySelector('.editor-canvas') as HTMLElement;
			if (!isComponentMounted || !canvas || !autoScrollState.isScrolling) return;

			canvas.scrollTop +=
				autoScrollState.direction === 'up' ? -autoScrollState.speed : autoScrollState.speed;
			autoScrollState.rafId = requestAnimationFrame(scroll);
		};

		autoScrollState.rafId = requestAnimationFrame(scroll);
	}

	function stopAutoScroll() {
		if (autoScrollState.rafId) {
			cancelAnimationFrame(autoScrollState.rafId);
		}
		autoScrollState.isScrolling = false;
		autoScrollState.direction = null;
		autoScrollState.speed = 0;
		autoScrollState.rafId = null;
	}

	// Enhanced drag end with spring animation
	function handleDragEnd() {
		stopAutoScroll();
		dragVisuals.dropIndicatorVisible = false;

		if (editorState.draggedBlockIds.length > 0 && editorState.dropTargetIndex !== null) {
			const blockIds = editorState.draggedBlockIds;
			const toIndex = editorState.dropTargetIndex + (editorState.dropPosition === 'after' ? 1 : 0);

			// Get current indices
			const fromIndices = blockIds
				.map((id) => editorState.blocks.findIndex((b) => b.id === id))
				.filter((i) => i !== -1)
				.sort((a, b) => a - b);

			if (fromIndices.length > 0) {
				// Check if this is a meaningful move
				const firstFromIndex = fromIndices[0];
				const adjustedToIndex = fromIndices.filter((i) => i < toIndex).length;
				const effectiveToIndex = toIndex - adjustedToIndex;

				if (firstFromIndex !== effectiveToIndex) {
					pushToHistory();

					// Store drop action for potential undo
					editorState.lastDropAction = {
						type: blockIds.length > 1 ? 'multi-reorder' : 'reorder',
						fromIndices,
						toIndex: effectiveToIndex,
						blockIds,
						timestamp: Date.now()
					};

					// Extract blocks to move
					const blocksToMove = fromIndices
						.map((i) => editorState.blocks[i])
						.filter((b): b is Block => b !== undefined);

					// Remove from current positions (in reverse to preserve indices)
					let newBlocks = [...editorState.blocks];
					for (let i = fromIndices.length - 1; i >= 0; i--) {
						const idx = fromIndices[i];
						if (idx !== undefined) {
							newBlocks.splice(idx, 1);
						}
					}

					// Calculate adjusted insert position
					let insertAt = effectiveToIndex;
					if (insertAt > newBlocks.length) {
						insertAt = newBlocks.length;
					}

					// Insert at new position
					newBlocks.splice(insertAt, 0, ...blocksToMove);
					commitBlocks(newBlocks);

					// Announce completion
					const blockName =
						blockIds.length > 1
							? `${blockIds.length} blocks`
							: BLOCK_DEFINITIONS[blocksToMove[0]?.type || 'paragraph']?.name || 'Block';
					announce(`${blockName} moved to position ${effectiveToIndex + 1}`, 'assertive');

					// Trigger haptic-style visual feedback
					triggerDropFeedback();
				}
			}
		}

		// Reset all drag state
		editorState.isDragging = false;
		editorState.draggedBlockId = null;
		editorState.draggedBlockIds = [];
		editorState.dropTargetIndex = null;
		editorState.dropPosition = null;
		editorState.dragPreviewOffset = null;
	}

	// Haptic-style visual feedback for drop
	function triggerDropFeedback() {
		const canvas = document.querySelector('.canvas-wrapper');
		if (canvas) {
			canvas.classList.add('drop-feedback');
			const timeout = setTimeout(() => {
				transientTimers.delete(timeout);
				if (!isComponentMounted) return;
				canvas.classList.remove('drop-feedback');
			}, 300);
			transientTimers.add(timeout);
		}
	}

	function handleDrop(e: DragEvent, index: number) {
		e.preventDefault();
		editorState.dropTargetIndex = index;
		handleDragEnd();
	}

	// Touch support for mobile
	function handleTouchStart(e: TouchEvent, blockId: string) {
		if (readOnly) return;

		const touch = e.touches[0];
		if (!touch) return;

		touchDragState.isActive = true;
		touchDragState.startY = touch.clientY;
		touchDragState.currentY = touch.clientY;
		touchDragState.touchStartTime = Date.now();
		touchDragState.isDragging = false;
		if (touchDragState.longPressTimer) {
			cancelTouchLongPress();
		}

		// Long-press to initiate drag (300ms)
		touchDragState.longPressTimer = setTimeout(() => {
			touchDragState.longPressTimer = null;
			if (!isComponentMounted) return;
			if (touchDragState.isActive) {
				touchDragState.isDragging = true;

				// Determine blocks to drag
				const blocksToDrag = isBlockSelected(blockId)
					? editorState.selectedBlockIds.length > 0
						? editorState.selectedBlockIds
						: [blockId]
					: [blockId];

				editorState.isDragging = true;
				editorState.draggedBlockId = blockId;
				editorState.draggedBlockIds = blocksToDrag;

				// Haptic feedback on supported devices
				if ('vibrate' in navigator) {
					navigator.vibrate(50);
				}

				announce(
					`Drag mode activated for ${blocksToDrag.length > 1 ? `${blocksToDrag.length} blocks` : 'block'}`,
					'assertive'
				);
			}
		}, 300);
	}

	function handleTouchMove(e: TouchEvent) {
		if (!touchDragState.isActive) return;

		const touch = e.touches[0];
		if (!touch) return;

		touchDragState.currentY = touch.clientY;

		// If movement detected before long-press, cancel drag initiation
		if (!touchDragState.isDragging) {
			const moveDistance = Math.abs(touch.clientY - touchDragState.startY);
			if (moveDistance > 10) {
				cancelTouchDrag();
				return;
			}
		}

		if (touchDragState.isDragging) {
			e.preventDefault();

			// Find drop target
			const elements = document.elementsFromPoint(touch.clientX, touch.clientY);
			const blockWrapper = elements.find((el) =>
				el.classList.contains('block-wrapper')
			) as HTMLElement;

			if (blockWrapper) {
				const index = parseInt(blockWrapper.dataset.blockIndex || '0', 10);
				const rect = blockWrapper.getBoundingClientRect();
				const midpoint = rect.top + rect.height / 2;
				const position: 'before' | 'after' = touch.clientY < midpoint ? 'before' : 'after';

				editorState.dropTargetIndex = index;
				editorState.dropPosition = position;
				dragVisuals.dropIndicatorVisible = true;
				dragVisuals.dropIndicatorY = position === 'before' ? rect.top : rect.bottom;
			}

			// Handle auto-scroll
			handleAutoScroll(touch.clientY);
		}
	}

	function handleTouchEnd() {
		if (touchDragState.isDragging) {
			handleDragEnd();
		}
		cancelTouchDrag();
	}

	function cancelTouchDrag() {
		cancelTouchLongPress();
		touchDragState.isActive = false;
		touchDragState.isDragging = false;
		stopAutoScroll();
	}

	function cancelTouchLongPress() {
		if (!touchDragState.longPressTimer) return;
		clearTimeout(touchDragState.longPressTimer);
		touchDragState.longPressTimer = null;
	}

	// Keyboard-based reordering
	function handleKeyboardReorder(e: KeyboardEvent, blockId: string) {
		if (!e.altKey && !e.metaKey) return;

		const index = editorState.blocks.findIndex((b) => b.id === blockId);
		if (index === -1) return;

		let newIndex: number;
		let direction: string;

		if (e.key === 'ArrowUp' && index > 0) {
			newIndex = index - 1;
			direction = 'up';
		} else if (e.key === 'ArrowDown' && index < editorState.blocks.length - 1) {
			newIndex = index + 1;
			direction = 'down';
		} else {
			return;
		}

		e.preventDefault();
		pushToHistory();

		const newBlocks = [...editorState.blocks];
		const blockA = newBlocks[index];
		const blockB = newBlocks[newIndex];
		if (blockA && blockB) {
			[newBlocks[index], newBlocks[newIndex]] = [blockB, blockA];
			commitBlocks(newBlocks);

			// Announce for screen readers
			const blockName = BLOCK_DEFINITIONS[blockA.type]?.name || blockA.type;
			announce(`${blockName} moved ${direction} to position ${newIndex + 1}`, 'polite');

			// Focus the moved block
			void tick().then(() => {
				if (!isComponentMounted) return;
				const movedBlock = document.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement;
				movedBlock?.focus();
			});
		}
	}

	// History (Undo/Redo)

	function pushToHistory() {
		const currentState = JSON.parse(JSON.stringify(editorState.blocks));

		editorState.history = {
			...editorState.history,
			past: [...editorState.history.past, editorState.history.present].slice(
				-editorState.history.maxSize
			),
			present: currentState,
			future: []
		};
	}

	function undo() {
		if (!canUndo) return;

		const previous = editorState.history.past[editorState.history.past.length - 1];
		const newPast = editorState.history.past.slice(0, -1);

		if (previous) {
			editorState.history = {
				...editorState.history,
				past: newPast,
				present: previous,
				future: [editorState.history.present, ...editorState.history.future]
			};

			commitBlocks(previous);
		}
	}

	function redo() {
		if (!canRedo) return;

		const next = editorState.history.future[0];
		const newFuture = editorState.history.future.slice(1);

		if (next) {
			editorState.history = {
				...editorState.history,
				past: [...editorState.history.past, editorState.history.present],
				present: next,
				future: newFuture
			};

			commitBlocks(next);
		}
	}

	// Clipboard

	function copyBlock(blockId: string) {
		const block = editorState.blocks.find((b) => b.id === blockId);
		if (block) {
			editorState.clipboard = JSON.parse(JSON.stringify(block));
		}
	}

	function cutBlock(blockId: string) {
		copyBlock(blockId);
		deleteBlock(blockId);
	}

	function pasteBlock() {
		if (!editorState.clipboard) return;

		const index = editorState.selectedBlockId
			? editorState.blocks.findIndex((b) => b.id === editorState.selectedBlockId) + 1
			: editorState.blocks.length;

		pushToHistory();

		const pastedBlock: Block = {
			...JSON.parse(JSON.stringify(editorState.clipboard)),
			id: generateBlockId(),
			metadata: {
				...editorState.clipboard.metadata,
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
				version: 1
			}
		};

		const newBlocks = [...editorState.blocks];
		newBlocks.splice(index, 0, pastedBlock);
		commitBlocks(newBlocks);
		editorState.selectedBlockId = pastedBlock.id;
	}

	// Keyboard Shortcuts

	function handleGlobalKeydown(e: KeyboardEvent) {
		const isMeta = e.metaKey || e.ctrlKey;

		// Undo: Ctrl/Cmd + Z
		if (isMeta && e.key === 'z' && !e.shiftKey) {
			e.preventDefault();
			undo();
		}

		// Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
		if ((isMeta && e.shiftKey && e.key === 'z') || (isMeta && e.key === 'y')) {
			e.preventDefault();
			redo();
		}

		// Save: Ctrl/Cmd + S
		if (isMeta && e.key === 's') {
			e.preventDefault();
			void handleSave();
		}

		// Copy: Ctrl/Cmd + C (when block selected)
		if (isMeta && e.key === 'c' && editorState.selectedBlockId) {
			// Let default copy work for text selection
			if (!window.getSelection()?.toString()) {
				e.preventDefault();
				copyBlock(editorState.selectedBlockId);
			}
		}

		// Cut: Ctrl/Cmd + X (when block selected)
		if (isMeta && e.key === 'x' && editorState.selectedBlockId) {
			if (!window.getSelection()?.toString()) {
				e.preventDefault();
				cutBlock(editorState.selectedBlockId);
			}
		}

		// Paste: Ctrl/Cmd + V
		if (isMeta && e.key === 'v' && editorState.clipboard) {
			// Only paste block if no text input focused
			const activeEl = document.activeElement;
			if (
				activeEl?.tagName !== 'INPUT' &&
				activeEl?.tagName !== 'TEXTAREA' &&
				!activeEl?.getAttribute('contenteditable')
			) {
				e.preventDefault();
				pasteBlock();
			}
		}

		// Delete block: Backspace/Delete when block selected
		if ((e.key === 'Backspace' || e.key === 'Delete') && editorState.selectedBlockId) {
			const activeEl = document.activeElement;
			if (
				activeEl?.tagName !== 'INPUT' &&
				activeEl?.tagName !== 'TEXTAREA' &&
				!activeEl?.getAttribute('contenteditable')
			) {
				e.preventDefault();
				deleteBlock(editorState.selectedBlockId);
			}
		}

		// Duplicate: Ctrl/Cmd + D
		if (isMeta && e.key === 'd' && editorState.selectedBlockId) {
			e.preventDefault();
			duplicateBlock(editorState.selectedBlockId);
		}

		// Add block: Ctrl/Cmd + Enter or /
		if ((isMeta && e.key === 'Enter') || (e.key === '/' && !e.target)) {
			e.preventDefault();
			showBlockInserter = true;
		}

		// Escape: Close modals, deselect
		if (e.key === 'Escape') {
			if (showBlockInserter) {
				showBlockInserter = false;
			} else if (editorState.selectedBlockId) {
				editorState.selectedBlockId = null;
			}
		}

		// Toggle preview: Ctrl/Cmd + P
		if (isMeta && e.key === 'p') {
			e.preventDefault();
			editorState.viewMode = editorState.viewMode === 'edit' ? 'preview' : 'edit';
		}

		// Fullscreen: Ctrl/Cmd + Shift + F
		if (isMeta && e.shiftKey && e.key === 'f') {
			e.preventDefault();
			toggleFullscreen();
		}

		// Keyboard help: Ctrl/Cmd + /
		if (isMeta && e.key === '/') {
			e.preventDefault();
			showKeyboardHelp = true;
		}

		// Navigate blocks: Arrow keys
		if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			if (editorState.selectedBlockId) {
				const index = editorState.blocks.findIndex((b) => b.id === editorState.selectedBlockId);
				if (index !== -1) {
					const newIndex = e.key === 'ArrowUp' ? index - 1 : index + 1;
					if (newIndex >= 0 && newIndex < editorState.blocks.length) {
						const nextBlock = editorState.blocks[newIndex];
						if (nextBlock) {
							editorState.selectedBlockId = nextBlock.id;
						}
					}
				}
			}
		}

		// Move block: Alt + Arrow
		if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && editorState.selectedBlockId) {
			e.preventDefault();
			moveBlock(editorState.selectedBlockId, e.key === 'ArrowUp' ? 'up' : 'down');
		}
	}

	// Save/Autosave

	async function handleSave() {
		if (isSaving) return;

		const requestGeneration = ++saveRequestGeneration;
		isSaving = true;
		saveError = null;
		const blocksToSave = [...editorState.blocks];

		try {
			await onsave?.(blocksToSave);
			if (!isComponentMounted || requestGeneration !== saveRequestGeneration) return;
			editorState.lastSaved = new Date().toISOString();
			editorState.hasUnsavedChanges = false;
		} catch (err) {
			if (!isComponentMounted || requestGeneration !== saveRequestGeneration) return;
			saveError = 'Failed to save. Please try again.';
			console.error('Save failed:', err);
		} finally {
			if (isComponentMounted && requestGeneration === saveRequestGeneration) {
				isSaving = false;
			}
		}
	}

	async function handleAutosave() {
		if (editorState.hasUnsavedChanges && editorState.autosaveEnabled && !isSaving) {
			await handleSave();
		}
	}

	async function handlePublish() {
		if (isSaving) return;

		const requestGeneration = ++saveRequestGeneration;
		isSaving = true;
		try {
			await onpublish?.([...editorState.blocks]);
			if (!isComponentMounted || requestGeneration !== saveRequestGeneration) return;
			editorState.hasUnsavedChanges = false;
		} catch (_err) {
			if (!isComponentMounted || requestGeneration !== saveRequestGeneration) return;
			saveError = 'Failed to publish.';
		} finally {
			if (isComponentMounted && requestGeneration === saveRequestGeneration) {
				isSaving = false;
			}
		}
	}

	// View Controls

	function toggleFullscreen() {
		if (!document.fullscreenElement) {
			editorContainer?.requestFullscreen();
			editorState.isFullscreen = true;
		} else {
			document.exitFullscreen();
			editorState.isFullscreen = false;
		}
	}

	function setDevicePreview(device: 'desktop' | 'tablet' | 'mobile') {
		editorState.devicePreview = device;
	}

	// Block Inserter

	function openBlockInserter(index: number, e?: MouseEvent) {
		inserterIndex = index;
		if (e) {
			const rect = (e.target as HTMLElement).getBoundingClientRect();
			inserterPosition = { x: rect.left, y: rect.bottom + 8 };
		} else {
			inserterPosition = null;
		}
		showBlockInserter = true;
	}

	function handleBlockInsert(type: BlockType) {
		addBlock(type, inserterIndex);
	}

	// SEO Analysis

	function analyzeSEO(blocksToAnalyze: Block[]): SEOAnalysis {
		// Basic SEO analysis
		const content = getPlainTextContent(blocksToAnalyze);
		const words = content.split(/\s+/).filter((w) => w.length > 0);
		const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0);

		const issues: SEOAnalysis['issues'] = [];
		const suggestions: string[] = [];

		// Title checks
		if (!postTitle) {
			issues.push({
				type: 'error',
				category: 'title',
				message: 'Post title is missing',
				impact: 'high'
			});
		} else if (postTitle.length < 30) {
			issues.push({
				type: 'warning',
				category: 'title',
				message: 'Title is too short (recommended: 50-60 characters)',
				impact: 'medium'
			});
		} else if (postTitle.length > 70) {
			issues.push({
				type: 'warning',
				category: 'title',
				message: 'Title is too long (recommended: 50-60 characters)',
				impact: 'medium'
			});
		}

		// Meta description checks
		if (!metaDescription) {
			issues.push({
				type: 'error',
				category: 'description',
				message: 'Meta description is missing',
				impact: 'high'
			});
		} else if (metaDescription.length < 120) {
			issues.push({
				type: 'warning',
				category: 'description',
				message: 'Meta description is too short (recommended: 150-160 characters)',
				impact: 'medium'
			});
		}

		// Content length
		if (words.length < 300) {
			issues.push({
				type: 'warning',
				category: 'content',
				message: 'Content is too short (recommended: 1000+ words for SEO)',
				impact: 'medium'
			});
			suggestions.push('Add more content to improve SEO ranking');
		}

		// Heading structure
		const headings = blocksToAnalyze.filter((b) => b.type === 'heading');
		if (headings.length === 0) {
			issues.push({
				type: 'warning',
				category: 'headings',
				message: 'No headings found. Add H2/H3 headings to structure content',
				impact: 'medium'
			});
		}

		// Images without alt
		const imagesWithoutAlt = blocksToAnalyze.filter(
			(b) => b.type === 'image' && !b.content.mediaAlt
		).length;
		if (imagesWithoutAlt > 0) {
			issues.push({
				type: 'warning',
				category: 'images',
				message: `${imagesWithoutAlt} image(s) missing alt text`,
				impact: 'medium'
			});
		}

		// Keyword density (if focus keyword provided)
		let keywordDensity = 0;
		if (focusKeyword && words.length > 0) {
			const keywordCount = content.toLowerCase().split(focusKeyword.toLowerCase()).length - 1;
			keywordDensity = (keywordCount / words.length) * 100;

			if (keywordDensity < 0.5) {
				issues.push({
					type: 'warning',
					category: 'keywords',
					message: 'Focus keyword density is too low',
					impact: 'medium'
				});
			} else if (keywordDensity > 3) {
				issues.push({
					type: 'warning',
					category: 'keywords',
					message: 'Focus keyword density is too high (keyword stuffing)',
					impact: 'medium'
				});
			}
		}

		// Readability (Flesch-Kincaid approximation)
		const avgWordsPerSentence = sentences.length > 0 ? words.length / sentences.length : 0;
		const avgSyllablesPerWord = 1.5; // Simplified
		const readabilityScore = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

		let readabilityGrade = 'Easy';
		if (readabilityScore < 30) readabilityGrade = 'Very Difficult';
		else if (readabilityScore < 50) readabilityGrade = 'Difficult';
		else if (readabilityScore < 60) readabilityGrade = 'Fairly Difficult';
		else if (readabilityScore < 70) readabilityGrade = 'Standard';
		else if (readabilityScore < 80) readabilityGrade = 'Fairly Easy';

		// Calculate overall score
		const errorCount = issues.filter((i) => i.type === 'error').length;
		const warningCount = issues.filter((i) => i.type === 'warning').length;
		let score = 100 - errorCount * 20 - warningCount * 5;
		score = Math.max(0, Math.min(100, score));

		let grade: SEOAnalysis['grade'] = 'A';
		if (score < 60) grade = 'F';
		else if (score < 70) grade = 'D';
		else if (score < 80) grade = 'C';
		else if (score < 90) grade = 'B';

		return {
			score,
			grade,
			issues,
			suggestions,
			keywordDensity,
			readabilityScore: readabilityGrade,
			readabilityGrade: Math.round(readabilityScore),
			wordCount: words.length,
			estimatedReadTime: readTime,
			readingTime: readTime,
			headingStructure: [],
			linksCount: { internal: 0, external: 0 },
			imagesWithoutAlt
		};
	}

	// Helpers

	function calculateWordCount(blocks: Block[]): number {
		return blocks.reduce((count, block) => {
			const text = block.content.text || block.content.html || '';
			const plainText = text.replace(/<[^>]*>/g, '');
			return count + plainText.split(/\s+/).filter((w) => w.length > 0).length;
		}, 0);
	}

	function getPlainTextContent(blocks: Block[]): string {
		return blocks
			.map((block) => {
				const text = block.content.text || block.content.html || '';
				return text.replace(/<[^>]*>/g, '');
			})
			.join(' ');
	}

	function formatLastSaved(iso: string | null): string {
		if (!iso) return 'Not saved';
		const date = new Date(iso);
		const now = new Date();
		const diff = now.getTime() - date.getTime();

		if (diff < 60000) return 'Just now';
		if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
		return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	}

	function getDeviceWidth(): string {
		switch (editorState.devicePreview) {
			case 'mobile':
				return '375px';
			case 'tablet':
				return '768px';
			default:
				return '100%';
		}
	}
</script>

<div
	{@attach captureEditorContainer}
	class={[
		'block-editor',
		{
			fullscreen: editorState.isFullscreen,
			'preview-mode': editorState.viewMode === 'preview'
		}
	]}
>
	<!-- Top Toolbar -->
	<header class="editor-header">
		<div class="header-left">
			<UndoRedoControls {canUndo} {canRedo} onUndo={undo} onRedo={redo} />

			<div class="block-info">
				<span class="block-count">{blockCount} blocks</span>
				<span class="word-count">{wordCount} words</span>
				<span class="read-time">{readTime} min read</span>
			</div>
		</div>

		<div class="header-center">
			<DevicePreviewToggle device={editorState.devicePreview} onChange={setDevicePreview} />

			<ViewModeToggle mode={editorState.viewMode} onChange={(m) => (editorState.viewMode = m)} />
		</div>

		<div class="header-right">
			<SaveStatusIndicator
				{isSaving}
				{saveError}
				hasUnsavedChanges={editorState.hasUnsavedChanges}
				lastSavedLabel={formatLastSaved(editorState.lastSaved)}
			/>
			{#if seoAnalysis && seoAnalysis.grade}
				<div class="seo-score" title="SEO Score: {seoAnalysis.score}/100">
					<span class={['grade', `grade-${seoAnalysis.grade.toLowerCase()}`]}>
						{seoAnalysis.grade}
					</span>
				</div>
			{/if}

			<div class="header-actions" role="group" aria-label="Editor actions">
				<button
					type="button"
					class="toolbar-btn"
					onclick={() => (showScheduling = true)}
					title="Schedule Content"
					aria-label="Schedule content publish/unpublish"
				>
					<IconCalendar size={18} aria-hidden="true" />
				</button>
				<button
					type="button"
					class="toolbar-btn"
					onclick={() => (showRevisions = true)}
					title="Revision History"
					aria-label="View revision history"
				>
					<IconHistory size={18} aria-hidden="true" />
				</button>
				<button
					type="button"
					class="toolbar-btn"
					onclick={() => (showKeyboardHelp = true)}
					title="Keyboard Shortcuts"
					aria-label="Show keyboard shortcuts"
					aria-keyshortcuts="Control+/"
				>
					<IconKeyboard size={18} aria-hidden="true" />
				</button>
				<button
					type="button"
					class="toolbar-btn"
					onclick={toggleFullscreen}
					title="Toggle Fullscreen"
					aria-label={editorState.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
					aria-pressed={editorState.isFullscreen}
				>
					{#if editorState.isFullscreen}
						<IconMinimize size={18} aria-hidden="true" />
					{:else}
						<IconMaximize size={18} aria-hidden="true" />
					{/if}
				</button>
			</div>

			<button
				type="button"
				class="btn-save"
				onclick={handleSave}
				disabled={isSaving || !editorState.hasUnsavedChanges}
				aria-label="Save draft"
				aria-keyshortcuts="Control+S"
			>
				<IconDeviceFloppy size={18} aria-hidden="true" />
				Save Draft
			</button>
			<button
				type="button"
				class="btn-publish"
				onclick={handlePublish}
				disabled={isSaving}
				aria-label="Publish post"
			>
				<IconCloudUpload size={18} aria-hidden="true" />
				Publish
			</button>
		</div>
	</header>

	<div class="editor-body">
		<!-- Sidebar -->
		<aside class="editor-sidebar" aria-label="Editor sidebar">
			<div class="sidebar-tabs" role="tablist" aria-label="Editor panels">
				<button
					type="button"
					class={['tab-btn', { active: editorState.sidebarTab === 'blocks' }]}
					onclick={() => (editorState.sidebarTab = 'blocks')}
					title="Add Blocks"
					role="tab"
					aria-selected={editorState.sidebarTab === 'blocks'}
					aria-controls="panel-blocks"
					aria-label="Add blocks panel"
				>
					<IconPlus size={20} aria-hidden="true" />
				</button>
				<button
					type="button"
					class={['tab-btn', { active: editorState.sidebarTab === 'settings' }]}
					onclick={() => (editorState.sidebarTab = 'settings')}
					title="Block Settings"
					role="tab"
					aria-selected={editorState.sidebarTab === 'settings'}
					aria-controls="panel-settings"
					aria-label="Block settings panel"
				>
					<IconSettings size={20} aria-hidden="true" />
				</button>
				<button
					type="button"
					class={['tab-btn', { active: editorState.sidebarTab === 'layers' }]}
					onclick={() => (editorState.sidebarTab = 'layers')}
					title="Block Layers"
					role="tab"
					aria-selected={editorState.sidebarTab === 'layers'}
					aria-controls="panel-layers"
					aria-label="Block layers panel"
				>
					<IconStack2 size={20} aria-hidden="true" />
				</button>
				<button
					type="button"
					class={['tab-btn', { active: editorState.sidebarTab === 'ai' }]}
					onclick={() => (editorState.sidebarTab = 'ai')}
					title="AI Assistant"
					role="tab"
					aria-selected={editorState.sidebarTab === 'ai'}
					aria-controls="panel-ai"
					aria-label="AI assistant panel"
				>
					<IconRobot size={20} aria-hidden="true" />
				</button>
				<button
					type="button"
					class={['tab-btn', { active: editorState.sidebarTab === 'seo' }]}
					onclick={() => (editorState.sidebarTab = 'seo')}
					title="SEO Analysis"
					role="tab"
					aria-selected={editorState.sidebarTab === 'seo'}
					aria-controls="panel-seo"
					aria-label="SEO analysis panel"
				>
					<IconSeo size={20} aria-hidden="true" />
				</button>
			</div>

			<div class="sidebar-content">
				{#if editorState.sidebarTab === 'blocks'}
					<div class="panel-header" id="panel-blocks" role="tabpanel" aria-labelledby="tab-blocks">
						<h3>Add Block</h3>
					</div>
					<div class="block-search">
						<IconSearch size={16} aria-hidden="true" />
						<input
							type="text"
							id="search-blocks"
							name="search"
							placeholder="Search blocks..."
							bind:value={searchQuery}
							aria-label="Search for blocks"
						/>
					</div>
					<BlockInserter {searchQuery} oninsert={handleBlockInsert} />
				{:else if editorState.sidebarTab === 'settings'}
					<div id="panel-settings" role="tabpanel" aria-labelledby="tab-settings">
						{#if selectedBlock}
							{#key selectedBlock.id}
								<BlockSettingsPanel
									block={selectedBlock}
									onupdate={(updates) => updateBlock(selectedBlock.id, updates)}
								/>
							{/key}
						{:else}
							<div class="empty-panel">
								<IconSettings size={48} stroke={1} aria-hidden="true" />
								<p>Select a block to edit its settings</p>
							</div>
						{/if}
					</div>
				{:else if editorState.sidebarTab === 'layers'}
					<BlockLayersPanel
						blocks={editorState.blocks}
						selectedBlockId={editorState.selectedBlockId}
						onSelectBlock={(id) => (editorState.selectedBlockId = id)}
					/>
				{:else if editorState.sidebarTab === 'ai'}
					<div id="panel-ai" role="tabpanel" aria-labelledby="tab-ai">
						<AIAssistant
							{editorState}
							onapply={(content) => {
								// Handle AI content insertion
								if (editorState.selectedBlockId) {
									updateBlock(editorState.selectedBlockId, {
										content: { ...selectedBlock?.content, text: content }
									});
								} else {
									const newBlock = createBlock('paragraph');
									newBlock.content.text = content;
									commitBlocks([...editorState.blocks, newBlock]);
								}
							}}
						/>
					</div>
				{:else if editorState.sidebarTab === 'seo'}
					<div id="panel-seo" role="tabpanel" aria-labelledby="tab-seo">
						<SEOAnalyzer
							title={postTitle}
							content={getPlainTextContent(editorState.blocks)}
							{metaDescription}
							{focusKeyword}
							slug={postSlug}
						/>
					</div>
				{/if}
			</div>
		</aside>

		<!-- Main Canvas -->
		<main
			class="editor-canvas"
			style:--device-width={getDeviceWidth()}
			style:--zoom={editorState.zoom / 100}
		>
			<div class="canvas-wrapper">
				{#if editorState.blocks.length === 0}
					<!-- Empty State -->
					<EmptyEditorState onAddBlock={() => openBlockInserter(0)} />
				{:else}
					<!-- Block List -->
					<div
						class={['blocks-container', { 'drag-active': editorState.isDragging }]}
						role="listbox"
						aria-label="Content blocks"
						aria-describedby="drag-instructions"
						aria-multiselectable="true"
					>
						<!-- Hidden instructions for screen readers -->
						<div id="drag-instructions" class="sr-only">
							Use Shift or Cmd/Ctrl click to select multiple blocks. Press Alt plus Arrow Up or
							Arrow Down to reorder selected blocks. Drag blocks to reorder them visually.
						</div>
						{#each editorState.blocks as block, index (block.id)}
							{const isMultiSelected = $derived(editorState.selectedBlockIds.includes(block.id))}
							{const isDragTarget = $derived(editorState.draggedBlockIds.includes(block.id))}
							{const isDropBefore = $derived(
								index === editorState.dropTargetIndex && editorState.dropPosition === 'before'
							)}
							{const isDropAfter = $derived(
								index === editorState.dropTargetIndex && editorState.dropPosition === 'after'
							)}
							<div
								class={[
									'block-wrapper',
									{
										selected: block.id === editorState.selectedBlockId,
										'multi-selected': isMultiSelected && editorState.selectedBlockIds.length > 1,
										hovered: block.id === editorState.hoveredBlockId,
										dragging: isDragTarget,
										'drop-target': index === editorState.dropTargetIndex,
										'drop-before': isDropBefore && editorState.isDragging,
										'drop-after': isDropAfter && editorState.isDragging
									}
								]}
								data-block-id={block.id}
								data-block-index={index}
								draggable={!readOnly && editorState.viewMode === 'edit'}
								ondragstart={(e: DragEvent) => handleDragStart(e, block.id)}
								ondragover={(e: DragEvent) => handleDragOver(e, index)}
								ondragend={handleDragEnd}
								ondrop={(e: DragEvent) => handleDrop(e, index)}
								onclick={(e: MouseEvent) => {
									const addToSelection = e.shiftKey || e.metaKey || e.ctrlKey;
									if (e.shiftKey && editorState.selectedBlockId) {
										selectBlockRange(editorState.selectedBlockId, block.id);
									} else {
										toggleBlockSelection(block.id, addToSelection);
									}
								}}
								onkeydown={(e: KeyboardEvent) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										editorState.selectedBlockId = block.id;
									}
									handleKeyboardReorder(e, block.id);
								}}
								onmouseenter={() => (editorState.hoveredBlockId = block.id)}
								onmouseleave={() => (editorState.hoveredBlockId = null)}
								ontouchstart={(e: TouchEvent) => handleTouchStart(e, block.id)}
								ontouchmove={handleTouchMove}
								ontouchend={handleTouchEnd}
								ontouchcancel={cancelTouchDrag}
								tabindex="0"
								role="option"
								aria-grabbed={isDragTarget}
								aria-dropeffect={editorState.isDragging && !isDragTarget ? 'move' : 'none'}
								aria-selected={block.id === editorState.selectedBlockId || isMultiSelected}
								aria-label={`${BLOCK_DEFINITIONS[block.type]?.name || block.type} block, position ${index + 1} of ${editorState.blocks.length}${isMultiSelected ? ', selected' : ''}`}
								style:touch-action={editorState.isDragging ? 'none' : 'pan-y'}
								style:will-change={editorState.isDragging ? 'transform, opacity' : 'auto'}
								animate:flip={{ duration: 300, easing: quintOut }}
							>
								<!-- Block Toolbar (on hover/select) -->
								{#if
									(block.id === editorState.selectedBlockId ||
										block.id === editorState.hoveredBlockId) &&
									editorState.viewMode === 'edit'
								}
									<div class="block-toolbar" transition:fade={{ duration: 150 }}>
										<button
											type="button"
											class="block-tool"
											draggable="true"
											title="Drag to reorder"
										>
											<IconGripVertical size={16} />
										</button>
										<button
											type="button"
											class="block-tool"
											onclick={(e: MouseEvent) => {
												e.stopPropagation();
												moveBlock(block.id, 'up');
											}}
											disabled={index === 0}
											title="Move up"
										>
											<IconChevronUp size={16} />
										</button>
										<button
											type="button"
											class="block-tool"
											onclick={(e: MouseEvent) => {
												e.stopPropagation();
												moveBlock(block.id, 'down');
											}}
											disabled={index === editorState.blocks.length - 1}
											title="Move down"
										>
											<IconChevronDown size={16} />
										</button>
										<div class="tool-divider"></div>
										<button
											type="button"
											class="block-tool"
											onclick={(e: MouseEvent) => {
												e.stopPropagation();
												duplicateBlock(block.id);
											}}
											title="Duplicate"
										>
											<IconCopy size={16} />
										</button>
										<button
											type="button"
											class="block-tool danger"
											onclick={(e: MouseEvent) => {
												e.stopPropagation();
												deleteBlock(block.id);
											}}
											title="Delete"
										>
											<IconTrash size={16} />
										</button>
									</div>
								{/if}

								<!-- Block Content -->
								<BlockRenderer
									block={block as unknown as CMSBlock}
									isSelected={block.id === editorState.selectedBlockId}
									isEditing={editorState.viewMode === 'edit'}
									onUpdate={(updates) => updateBlock(block.id, updates as Partial<Block>)}
								/>

								<!-- Add Block Between Button -->
								{#if editorState.viewMode === 'edit'}
									<button
										type="button"
										class="add-between-btn"
										onclick={(e: MouseEvent) => {
											e.stopPropagation();
											openBlockInserter(index + 1, e);
										}}
										title="Add block"
									>
										<IconPlus size={16} />
									</button>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</main>
	</div>
</div>

<!-- Screen Reader Live Region for Drag-Drop Announcements -->
<AnnouncementsLiveRegion {announcements} />

<!-- Drop Indicator (visible during drag operations) -->
{#if dragVisuals.dropIndicatorVisible && editorState.isDragging}
	<DropIndicator y={dragVisuals.dropIndicatorY} />
{/if}

<!-- Multi-Selection Count Badge -->
{#if editorState.selectedBlockIds.length > 1 && !editorState.isDragging}
	<MultiSelectionBadge
		count={editorState.selectedBlockIds.length}
		onClear={() => {
			editorState.selectedBlockIds = [];
		}}
	/>
{/if}

<!-- Block Inserter Modal -->
{#if showBlockInserter}
	<BlockInserter
		isModal={true}
		position={inserterPosition}
		{searchQuery}
		oninsert={(type) => {
			addBlock(type, inserterIndex);
			showBlockInserter = false;
		}}
		onclose={() => (showBlockInserter = false)}
	/>
{/if}

<!-- Keyboard Shortcuts Modal -->
{#if showKeyboardHelp}
	<KeyboardShortcuts isOpen={showKeyboardHelp} onClose={() => (showKeyboardHelp = false)} />
{/if}

<!-- Revision History Modal -->
{#if showRevisions}
	<RevisionHistory
		currentBlocks={editorState.blocks}
		{revisions}
		onRestore={(revision) => {
			pushToHistory();
			commitBlocks(revision.blocks);
			showRevisions = false;
		}}
	/>
{/if}

<!-- Scheduling Panel Modal -->
{#if showScheduling}
	<SchedulingPanel
		{contentId}
		contentTitle={postTitle}
		isOpen={showScheduling}
		onClose={() => (showScheduling = false)}
		onScheduleCreated={(schedule) => {
			// STUB (audit 2026-05-17): SchedulingPanel emits the created
			// schedule but the editor only logs it — no state update / UI
			// refresh / toast. Logged at info until wired; tracked in audit.
			console.info('Schedule created:', schedule);
		}}
	/>
{/if}

<style>
	.block-editor {
		display: flex;
		flex-direction: column;
		height: 100vh;
		background: var(--bg-base, #0d1117);
		color: var(--text-primary, #f0f6fc);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}

	.block-editor.fullscreen {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 9999;
	}

	/* Header */
	.editor-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		border-bottom: 1px solid var(--border-default, #30363d);
		gap: 1rem;
	}

	.header-left,
	.header-center,
	.header-right {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.toolbar-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border: none;
		background: transparent;
		border-radius: 6px;
		cursor: pointer;
		color: var(--text-secondary, #8b949e);
		transition: all 0.15s;
	}

	.toolbar-btn:hover:not(:disabled) {
		background: var(--bg-hover, #252b33);
		color: var(--text-primary, #f0f6fc);
	}

	.toolbar-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	/* Focus visible styles for keyboard navigation - WCAG 2.1 AA */
	.toolbar-btn:focus-visible,
	.tab-btn:focus-visible,
	.btn-save:focus-visible,
	.btn-publish:focus-visible,
	.block-tool:focus-visible,
	.add-between-btn:focus-visible {
		outline: 2px solid var(--primary-500, #e6b800);
		outline-offset: 2px;
	}

	.block-wrapper:focus-visible {
		outline: 2px solid var(--primary-500, #e6b800);
		outline-offset: 4px;
	}

	/* Screen reader only class */
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.block-info {
		display: flex;
		gap: 1rem;
		font-size: 0.8125rem;
		color: var(--text-secondary, #8b949e);
	}

	.header-actions {
		display: flex;
		gap: 0.25rem;
	}

	.btn-save,
	.btn-publish {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1rem;
		border: none;
		border-radius: 6px;
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.15s;
	}

	.btn-save {
		background: var(--bg-hover, #252b33);
		color: var(--text-primary, #f0f6fc);
	}

	.btn-save:hover:not(:disabled) {
		background: var(--border-default, #30363d);
	}

	.btn-publish {
		background: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
	}

	.btn-publish:hover:not(:disabled) {
		background: var(--primary-500, #e6b800);
	}

	.btn-save:disabled,
	.btn-publish:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	/* Editor Body */
	.editor-body {
		display: flex;
		flex: 1;
		overflow: hidden;
	}

	/* Sidebar */
	.editor-sidebar {
		width: 320px;
		background: var(--bg-elevated, #161b22);
		border-right: 1px solid var(--border-default, #30363d);
		display: flex;
		flex-direction: column;
	}

	.sidebar-tabs {
		display: flex;
		border-bottom: 1px solid var(--border-default, #30363d);
		padding: 0.5rem;
		gap: 0.25rem;
	}

	.tab-btn {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.625rem;
		border: none;
		background: transparent;
		border-radius: 6px;
		cursor: pointer;
		color: var(--text-secondary, #8b949e);
		transition: all 0.15s;
	}

	.tab-btn:hover {
		background: var(--bg-hover, #252b33);
		color: var(--text-primary, #f0f6fc);
	}

	.tab-btn.active {
		background: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
	}

	.sidebar-content {
		flex: 1;
		overflow-y: auto;
		padding: 1rem;
	}

	.panel-header {
		margin-bottom: 1rem;
	}

	.panel-header h3 {
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.block-search {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.75rem;
		background: var(--bg-hover, #252b33);
		border-radius: 8px;
		margin-bottom: 1rem;
	}

	.block-search input {
		flex: 1;
		border: none;
		background: transparent;
		font-size: 0.875rem;
		outline: none;
	}

	.block-search input::placeholder {
		color: var(--text-tertiary, #6e7681);
	}

	.empty-panel {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 200px;
		color: var(--text-tertiary, #6e7681);
		text-align: center;
	}

	.empty-panel p {
		margin-top: 0.75rem;
		font-size: 0.875rem;
	}

	/* Canvas */
	.editor-canvas {
		flex: 1;
		overflow: auto;
		padding: 2rem;
		display: flex;
		justify-content: center;
	}

	.canvas-wrapper {
		width: var(--device-width, 100%);
		max-width: 900px;
		background: var(--bg-elevated, #161b22);
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
		padding: 2rem;
		min-height: 600px;
		transform: scale(var(--zoom, 1));
		transform-origin: top center;
		transition: width 0.3s ease;
	}

	/* Block Wrapper */
	.blocks-container {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.block-wrapper {
		position: relative;
		border-radius: 4px;
		transition: all 0.15s;
		outline: none;
	}

	.block-wrapper:focus {
		outline: none;
	}

	.block-wrapper.hovered {
		outline: 2px dashed var(--border-default, #30363d);
		outline-offset: 2px;
	}

	.block-wrapper.selected {
		outline: 2px solid var(--primary-500, #e6b800);
		outline-offset: 2px;
	}

	.block-wrapper.dragging {
		opacity: 0.5;
	}

	.block-wrapper.drop-target::before {
		content: '';
		position: absolute;
		top: -4px;
		left: 0;
		right: 0;
		height: 4px;
		background: var(--primary-500, #e6b800);
		border-radius: 2px;
	}

	/* Block Toolbar */
	.block-toolbar {
		position: absolute;
		left: -48px;
		top: 0;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.25rem;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.block-tool {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border: none;
		background: transparent;
		border-radius: 4px;
		cursor: pointer;
		color: var(--text-secondary, #8b949e);
		transition: all 0.15s;
	}

	.block-tool:hover:not(:disabled) {
		background: var(--bg-hover, #252b33);
		color: var(--text-primary, #f0f6fc);
	}

	.block-tool:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.block-tool.danger:hover {
		background: var(--error-soft, rgba(248, 81, 73, 0.15));
		color: var(--error-emphasis, #f85149);
	}

	.tool-divider {
		height: 1px;
		background: var(--border-default, #30363d);
		margin: 0.25rem 0;
	}

	/* Add Between Button */
	.add-between-btn {
		position: absolute;
		bottom: -16px;
		left: 50%;
		transform: translateX(-50%);
		width: 24px;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-elevated, #161b22);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 50%;
		cursor: pointer;
		color: var(--text-tertiary, #6e7681);
		opacity: 0;
		transition: all 0.15s;
		z-index: 10;
	}

	.block-wrapper:hover .add-between-btn {
		opacity: 1;
	}

	.add-between-btn:hover {
		background: var(--primary-500, #e6b800);
		border-color: var(--primary-500, #e6b800);
		color: var(--bg-base, #0d1117);
	}

	/* Preview Mode */
	.preview-mode .block-toolbar,
	.preview-mode .add-between-btn {
		display: none;
	}

	.preview-mode .block-wrapper {
		outline: none;
	}

	/* Animations */
	:global(.spin) {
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

	/* Responsive */
	@media (max-width: 1023.98px) {
		.editor-sidebar {
			width: 280px;
		}

		.block-info {
			display: none;
		}
	}

	@media (max-width: 767.98px) {
		.editor-header {
			flex-wrap: wrap;
		}

		.editor-sidebar {
			position: fixed;
			left: 0;
			top: 60px;
			bottom: 0;
			z-index: 100;
			transform: translateX(-100%);
			transition: transform 0.3s ease;
		}
	}

	/* ==========================================================================
	   ENHANCED DRAG-AND-DROP STYLES (Apple Principal Engineer Grade)
	   ========================================================================== */

	/* Screen Reader Only - Hidden visually but accessible */
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	/* Multi-selection visual feedback */
	.block-wrapper.multi-selected {
		outline: 2px solid var(--primary-500, #e6b800);
		outline-offset: 2px;
		background: rgba(230, 184, 0, 0.05);
	}

	.block-wrapper.multi-selected::before {
		content: '';
		position: absolute;
		top: -2px;
		left: -6px;
		width: 4px;
		height: calc(100% + 4px);
		background: var(--primary-500, #e6b800);
		border-radius: 2px;
		opacity: 0.8;
	}

	/* Enhanced dragging state with GPU acceleration */
	.block-wrapper.dragging {
		opacity: 0.4;
		transform: scale(0.98);
		outline: 2px dashed var(--primary-500, #e6b800);
		outline-offset: 4px;
		background: repeating-linear-gradient(
			45deg,
			transparent,
			transparent 10px,
			rgba(230, 184, 0, 0.03) 10px,
			rgba(230, 184, 0, 0.03) 20px
		);
		transition:
			opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1),
			transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
		will-change: transform, opacity;
	}

	/* Enhanced drop target indicator - before position */
	.block-wrapper.drop-before::before {
		content: '';
		position: absolute;
		top: -4px;
		left: 0;
		right: 0;
		height: 4px;
		background: var(--primary-500, #e6b800);
		border-radius: 2px;

		animation: dropIndicatorPulse 1s ease-in-out infinite;
	}

	/* Enhanced drop target indicator - after position */
	.block-wrapper.drop-after::after {
		content: '';
		position: absolute;
		bottom: -4px;
		left: 0;
		right: 0;
		height: 4px;
		background: var(--primary-500, #e6b800);
		border-radius: 2px;

		animation: dropIndicatorPulse 1s ease-in-out infinite;
	}

	@keyframes dropIndicatorPulse {
		0%,
		100% {
			opacity: 1;
			transform: scaleX(1);
		}
		50% {
			opacity: 0.7;
			transform: scaleX(0.98);
		}
	}

	/* Drop feedback animation (haptic-style) */
	.canvas-wrapper.drop-feedback {
		animation: dropFeedback 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}

	@keyframes dropFeedback {
		0% {
			transform: scale(var(--zoom, 1));
		}
		30% {
			transform: scale(calc(var(--zoom, 1) * 0.995));
		}
		100% {
			transform: scale(var(--zoom, 1));
		}
	}

	/* Enhanced block wrapper hover during drag */
	.block-wrapper:not(.dragging):hover {
		transition:
			outline 0.15s ease,
			background 0.15s ease;
	}

	/* Drag handle visual enhancement */
	.block-tool[draggable='true'] {
		cursor: grab;
	}

	.block-tool[draggable='true']:active {
		cursor: grabbing;
	}

	/* Focus ring for keyboard navigation */
	.block-wrapper:focus-visible {
		outline: 2px solid var(--primary-500, #e6b800);
		outline-offset: 2px;
		box-shadow: 0 0 0 4px rgba(230, 184, 0, 0.2);
	}

	/* Touch-friendly drag handle */
	@media (pointer: coarse) {
		.block-tool {
			width: 36px;
			height: 36px;
		}

		.block-toolbar {
			left: -52px;
		}

		.block-wrapper {
			/* Prevent text selection on long-press */
			-webkit-user-select: none;
			user-select: none;
		}
	}

	/* Reduced motion preference */
	@media (prefers-reduced-motion: reduce) {
		.block-wrapper.dragging,
		.block-wrapper.drop-before::before,
		.block-wrapper.drop-after::after,
		.canvas-wrapper.drop-feedback {
			animation: none;
			transition: none;
		}
	}

	/* Spring animation for smooth block reordering */
	.blocks-container {
		perspective: 1000px;
	}

	.block-wrapper {
		transform-style: preserve-3d;
		backface-visibility: hidden;
	}

	/* GPU acceleration hints for drag operations */
	.block-wrapper.dragging,
	.block-wrapper.drop-target {
		will-change: transform, opacity;
		transform: translateZ(0);
	}

	/* Gradient drop zone highlight */
	.blocks-container.drag-active {
		background: rgba(230, 184, 0, 0.02);
	}
</style>
