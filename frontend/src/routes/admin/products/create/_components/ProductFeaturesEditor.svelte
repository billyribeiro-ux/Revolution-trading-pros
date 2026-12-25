<script lang="ts">
	/**
	 * R24-C extraction (2026-05-20): features list with add / remove. Discrete
	 * callbacks (R8-C style): `onAdd`, `onUpdate(index, value)`, `onRemove(index)`.
	 * The parent owns the array and the mutation helpers (so the empty-state
	 * "always keep at least one row" rule lives in one place).
	 */
	import { IconPlus, IconTag, IconX } from '#lib/icons/index.js';

	interface Props {
		features: string[];
		onAdd: () => void;
		onUpdate: (index: number, value: string) => void;
		onRemove: (index: number) => void;
	}

	let { features, onAdd, onUpdate, onRemove }: Props = $props();
</script>

<div class="features-section">
	<div class="section-header">
		<h4>
			<IconTag size={18} />
			Features
		</h4>
		<button type="button" class="add-feature-btn" onclick={onAdd}>
			<IconPlus size={16} />
			Add Feature
		</button>
	</div>

	{#each features as feature, index (index)}
		<div class="feature-row">
			<input
				autocomplete="off"
				id="feature-{index}"
				name="feature-{index}"
				type="text"
				value={feature}
				oninput={(e) => onUpdate(index, e.currentTarget.value)}
				placeholder="Feature description"
			/>
			{#if features.length > 1}
				<button type="button" class="remove-feature-btn" onclick={() => onRemove(index)}>
					<IconX size={16} />
				</button>
			{/if}
		</div>
	{/each}
</div>

<style>
	/* Features Section */
	.features-section {
		margin: 1.5rem 0;
		padding: 1.5rem;
		background: rgba(88, 166, 255, 0.05);
		border-radius: 12px;
		border: 1px solid rgba(88, 166, 255, 0.15);
	}

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1rem;
	}

	.section-header h4 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary, #f0f6fc);
		margin: 0;
	}

	.add-feature-btn {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		background: rgba(88, 166, 255, 0.1);
		border: 1px solid rgba(88, 166, 255, 0.3);
		border-radius: 6px;
		color: var(--info-emphasis, #58a6ff);
		font-weight: 500;
		font-size: 0.875rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.add-feature-btn:hover {
		background: rgba(88, 166, 255, 0.2);
	}

	.feature-row {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
	}

	.feature-row input {
		flex: 1;
		padding: 0.625rem 0.875rem;
		background: var(--bg-base, #0d1117);
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.875rem;
	}

	.feature-row input:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
		box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
	}

	.remove-feature-btn {
		background: rgba(248, 81, 73, 0.1);
		border: 1px solid rgba(248, 81, 73, 0.3);
		color: var(--error-emphasis, #f85149);
		width: 36px;
		height: 36px;
		border-radius: 6px;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		transition: all 0.2s;
		flex-shrink: 0;
	}

	.remove-feature-btn:hover {
		background: rgba(248, 81, 73, 0.2);
	}
</style>
