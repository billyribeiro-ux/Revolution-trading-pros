<script lang="ts">
	import RoomIcon from '#lib/components/admin/RoomIcon.svelte';
	/**
	 * Room Selector Component
	 * ═══════════════════════════════════════════════════════════════════════════
	 * Beautiful multi-select room picker with "Select All" functionality
	 * @version 1.0.0 - December 2025
	 */

	import {
		ROOMS,
		ALL_ROOM_IDS,
		getLiveTradingRooms,
		getAlertsOnlyServices,
		isAllRooms,
		type Room
	} from '#lib/config/rooms.js';
	import Icon from '#lib/components/Icon.svelte';

	// Props interface
	interface Props {
		selectedRooms?: string[];
		disabled?: boolean;
	}

	let { selectedRooms = $bindable([]), disabled = false }: Props = $props();

	// State
	let isExpanded = $state(false);

	// Computed
	const liveTradingRooms = getLiveTradingRooms();
	const alertsOnlyServices = getAlertsOnlyServices();
	const allSelected = $derived(isAllRooms(selectedRooms));
	const noneSelected = $derived(selectedRooms.length === 0);

	// Selection text
	const selectionText = $derived.by(() => {
		if (allSelected) return 'All Rooms & Services';
		if (noneSelected) return 'Select rooms...';
		if (selectedRooms.length === 1) {
			const room = ROOMS.find((r) => r.id === selectedRooms[0]);
			return room?.name || selectedRooms[0];
		}
		return `${selectedRooms.length} rooms selected`;
	});

	// Toggle functions
	function toggleRoom(roomId: string) {
		if (disabled) return;
		if (selectedRooms.includes(roomId)) {
			selectedRooms = selectedRooms.filter((id) => id !== roomId);
		} else {
			selectedRooms = [...selectedRooms, roomId];
		}
	}

	function selectAll() {
		if (disabled) return;
		selectedRooms = [...ALL_ROOM_IDS];
	}

	function clearAll() {
		if (disabled) return;
		selectedRooms = [];
	}

	function selectGroup(rooms: Room[]) {
		if (disabled) return;
		const groupIds = rooms.map((r) => r.id);
		const allInGroup = groupIds.every((id) => selectedRooms.includes(id));

		if (allInGroup) {
			// Deselect all in group
			selectedRooms = selectedRooms.filter((id) => !groupIds.includes(id));
		} else {
			// Select all in group
			const newSelection = new Set([...selectedRooms, ...groupIds]);
			selectedRooms = Array.from(newSelection);
		}
	}

	function isGroupSelected(rooms: Room[]): boolean {
		return rooms.every((r) => selectedRooms.includes(r.id));
	}

	function isGroupPartial(rooms: Room[]): boolean {
		const count = rooms.filter((r) => selectedRooms.includes(r.id)).length;
		return count > 0 && count < rooms.length;
	}

	function toggleDropdown() {
		if (!disabled) {
			isExpanded = !isExpanded;
		}
	}

	function closeDropdown() {
		isExpanded = false;
	}
</script>

<div class={['room-selector', { disabled }]}>
	<!-- Trigger Button with accessible label -->
	<button
		type="button"
		class={['selector-trigger', { expanded: isExpanded }]}
		onclick={toggleDropdown}
		{disabled}
	>
		<span class="trigger-text">
			{#if allSelected}
				<span class="all-badge">ALL</span>
			{:else if selectedRooms.length > 0}
				<span class="count-badge">{selectedRooms.length}</span>
			{/if}
			{selectionText}
		</span>
		<Icon name="IconChevronDown" size={20} class={`trigger-icon${isExpanded ? ' rotated' : ''}`} />
	</button>

	<!-- Dropdown Panel -->
	{#if isExpanded}
		<!--
			Button so a screen reader / keyboard user can dismiss the dropdown.
			Visually transparent; aria-label gives the assistive announcement.
		-->
		<button
			type="button"
			class="dropdown-backdrop"
			aria-label="Close dropdown"
			onclick={closeDropdown}
		></button>
		<div class="dropdown-panel">
			<!-- Quick Actions -->
			<div class="quick-actions">
				<button type="button" class="quick-btn" onclick={selectAll} disabled={allSelected}>
					Select All
				</button>
				<button type="button" class="quick-btn" onclick={clearAll} disabled={noneSelected}>
					Clear All
				</button>
			</div>

			<!-- Live Trading Rooms Group -->
			<div class="room-group">
				<button type="button" class="group-header" onclick={() => selectGroup(liveTradingRooms)}>
					<div
						class={[
							'group-checkbox',
							{
								checked: isGroupSelected(liveTradingRooms),
								partial: isGroupPartial(liveTradingRooms)
							}
						]}
					>
						{#if isGroupSelected(liveTradingRooms)}
							<Icon name="IconCheck" size={12} />
						{:else if isGroupPartial(liveTradingRooms)}
							<Icon name="IconMinus" size={12} />
						{/if}
					</div>
					<span class="group-title">Live Trading Rooms</span>
					<span class="group-count">
						{liveTradingRooms.filter((r) => selectedRooms.includes(r.id)).length}/{
							liveTradingRooms.length
						}
					</span>
				</button>
				<div class="room-list">
					{#each liveTradingRooms as room (room.id)}
						<button
							type="button"
							class={['room-item', { selected: selectedRooms.includes(room.id) }]}
							onclick={() => toggleRoom(room.id)}
						>
							<div class={['room-checkbox', { checked: selectedRooms.includes(room.id) }]}>
								{#if selectedRooms.includes(room.id)}
									<Icon name="IconCheck" size={12} />
								{/if}
							</div>
							<span class="room-icon"><RoomIcon id={room.id} /></span>
							<span class="room-name">{room.name}</span>
							<span
								class="room-badge"
								style:background-color={`${room.color}20`}
								style:color={room.color}
							>
								{room.shortName}
							</span>
						</button>
					{/each}
				</div>
			</div>

			<!-- Alerts Only Services Group -->
			<div class="room-group">
				<button type="button" class="group-header" onclick={() => selectGroup(alertsOnlyServices)}>
					<div
						class={[
							'group-checkbox',
							{
								checked: isGroupSelected(alertsOnlyServices),
								partial: isGroupPartial(alertsOnlyServices)
							}
						]}
					>
						{#if isGroupSelected(alertsOnlyServices)}
							<Icon name="IconCheck" size={12} />
						{:else if isGroupPartial(alertsOnlyServices)}
							<Icon name="IconMinus" size={12} />
						{/if}
					</div>
					<span class="group-title">Alerts Only Services</span>
					<span class="group-count">
						{alertsOnlyServices.filter((r) => selectedRooms.includes(r.id)).length}/{
							alertsOnlyServices.length
						}
					</span>
				</button>
				<div class="room-list">
					{#each alertsOnlyServices as room (room.id)}
						<button
							type="button"
							class={['room-item', { selected: selectedRooms.includes(room.id) }]}
							onclick={() => toggleRoom(room.id)}
						>
							<div class={['room-checkbox', { checked: selectedRooms.includes(room.id) }]}>
								{#if selectedRooms.includes(room.id)}
									<Icon name="IconCheck" size={12} />
								{/if}
							</div>
							<span class="room-icon"><RoomIcon id={room.id} /></span>
							<span class="room-name">{room.name}</span>
							<span
								class="room-badge"
								style:background-color={`${room.color}20`}
								style:color={room.color}
							>
								{room.shortName}
							</span>
						</button>
					{/each}
				</div>
			</div>

			<!-- Done Button -->
			<div class="dropdown-footer">
				<button type="button" class="done-btn" onclick={closeDropdown}>Done</button>
			</div>
		</div>
	{/if}

	<!-- Selected Tags (visible when collapsed) -->
	{#if !isExpanded && selectedRooms.length > 0 && selectedRooms.length <= 4 && !allSelected}
		<div class="selected-tags">
			{#each selectedRooms as roomId (roomId)}
				{const room = ROOMS.find((r) => r.id === roomId)}
				{#if room}
					<span
						class="tag"
						style:background-color={`${room.color}20`}
						style:color={room.color}
						style:border-color={`${room.color}40`}
					>
						<RoomIcon id={room.id} size={14} />
						{room.shortName}
					</span>
				{/if}
			{/each}
		</div>
	{/if}
</div>

<style>
	.room-selector {
		position: relative;
		width: 100%;
	}

	.room-selector.disabled {
		opacity: 0.6;
		pointer-events: none;
	}

	/* Trigger Button */
	.selector-trigger {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 12px 16px;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 8px;
		color: var(--text-primary, #f0f6fc);
		font-size: 14px;
		cursor: pointer;
		transition: all 0.2s;
	}

	.selector-trigger:hover:not(:disabled) {
		border-color: #0984ae;
		background: var(--bg-elevated, #161b22);
	}

	.selector-trigger.expanded {
		border-color: #0984ae;
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
	}

	.trigger-text {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.all-badge {
		display: inline-flex;
		align-items: center;
		padding: 2px 8px;
		background: var(--success-base, #2ea043);
		color: #ffffff;
		font-size: 10px;
		font-weight: 700;
		border-radius: 4px;
		text-transform: uppercase;
		letter-spacing: 0.5px;
	}

	.count-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		background: #0984ae;
		color: #ffffff;
		font-size: 11px;
		font-weight: 700;
		border-radius: 50%;
	}

	:global(.trigger-icon) {
		width: 20px;
		height: 20px;
		color: var(--text-tertiary, #6e7681);
		transition: transform 0.2s;
	}

	:global(.trigger-icon.rotated) {
		transform: rotate(180deg);
	}

	/* Dropdown */
	.dropdown-backdrop {
		position: fixed;
		inset: 0;
		z-index: 40;
		background: transparent;
		border: none;
		padding: 0;
		cursor: default;
	}

	.dropdown-panel {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		z-index: 50;
		background: var(--bg-base, #0d1117);
		border: 1px solid #0984ae;
		border-top: none;
		border-radius: 0 0 8px 8px;
		max-height: 400px;
		overflow-y: auto;
		box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
	}

	/* Quick Actions */
	.quick-actions {
		display: flex;
		gap: 8px;
		padding: 12px;
		background: var(--bg-elevated, #161b22);
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.quick-btn {
		flex: 1;
		padding: 8px 12px;
		background: var(--bg-hover, #252b33);
		border: none;
		border-radius: 6px;
		color: var(--text-primary, #f0f6fc);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
	}

	.quick-btn:hover:not(:disabled) {
		background: var(--bg-active, #2d333b);
	}

	.quick-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	/* Room Groups */
	.room-group {
		border-bottom: 1px solid var(--border-default, #30363d);
	}

	.room-group:last-of-type {
		border-bottom: none;
	}

	.group-header {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 16px;
		background: var(--bg-elevated, #161b22);
		border: none;
		color: var(--text-primary, #f0f6fc);
		font-size: 13px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.5px;
		cursor: pointer;
		transition: background 0.2s;
	}

	.group-header:hover {
		background: var(--bg-hover, #252b33);
	}

	.group-checkbox {
		width: 18px;
		height: 18px;
		border: 2px solid var(--border-default, #30363d);
		border-radius: 4px;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s;
	}

	.group-checkbox.checked {
		background: #0984ae;
		border-color: #0984ae;
	}

	.group-checkbox.partial {
		background: var(--bg-active, #2d333b);
		border-color: var(--border-default, #30363d);
	}

	.group-checkbox :global(svg) {
		width: 12px;
		height: 12px;
		color: #ffffff;
	}

	.group-title {
		flex: 1;
		text-align: left;
	}

	.group-count {
		font-size: 11px;
		color: var(--text-tertiary, #6e7681);
		font-weight: 500;
	}

	/* Room Items */
	.room-list {
		padding: 4px 8px;
	}

	.room-item {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 12px;
		background: transparent;
		border: none;
		border-radius: 6px;
		color: var(--text-secondary, #8b949e);
		font-size: 14px;
		cursor: pointer;
		transition: all 0.2s;
	}

	.room-item:hover {
		background: var(--bg-elevated, #161b22);
	}

	.room-item.selected {
		background: rgba(9, 132, 174, 0.15);
	}

	.room-checkbox {
		width: 18px;
		height: 18px;
		border: 2px solid var(--border-default, #30363d);
		border-radius: 4px;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s;
		flex-shrink: 0;
	}

	.room-checkbox.checked {
		background: #0984ae;
		border-color: #0984ae;
	}

	.room-checkbox :global(svg) {
		width: 12px;
		height: 12px;
		color: #ffffff;
	}

	.room-icon {
		display: inline-flex;
		font-size: 18px;
		flex-shrink: 0;
	}

	.room-name {
		flex: 1;
		text-align: left;
		font-weight: 500;
	}

	.room-badge {
		padding: 3px 8px;
		border-radius: 4px;
		font-size: 11px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.3px;
	}

	/* Footer */
	.dropdown-footer {
		padding: 12px;
		background: var(--bg-elevated, #161b22);
		border-top: 1px solid var(--border-default, #30363d);
	}

	.done-btn {
		width: 100%;
		padding: 10px;
		background: #0984ae;
		border: none;
		border-radius: 6px;
		color: #ffffff;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
	}

	.done-btn:hover {
		filter: brightness(1.1);
	}

	/* Selected Tags */
	.selected-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 8px;
	}

	.tag {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 4px 10px;
		border-radius: 20px;
		font-size: 12px;
		font-weight: 600;
		border: 1px solid;
	}
</style>
