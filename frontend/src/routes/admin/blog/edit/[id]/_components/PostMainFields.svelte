<script lang="ts">
	import type { PostState } from './types';

	type Props = {
		post: PostState;
		onGenerateSlug: () => void;
	};

	let { post = $bindable(), onGenerateSlug }: Props = $props();
</script>

<div class="form-group">
	<input
		autocomplete="off"
		id="page-post-title"
		name="page-post-title"
		type="text"
		bind:value={post.title}
		placeholder="Post Title"
		class="title-input"
	/>
</div>

<div class="form-group">
	<label for="slug">URL Slug</label>
	<div class="slug-input">
		<span class="slug-prefix">your-site.com/blog/</span>
		<input
			autocomplete="off"
			id="slug"
			name="slug"
			type="text"
			bind:value={post.slug}
			placeholder="post-url-slug"
		/>
		<button type="button" class="btn-regenerate" onclick={onGenerateSlug}>Regenerate</button>
	</div>
</div>

<div class="form-group">
	<label for="blog-excerpt">Excerpt</label>
	<textarea
		id="excerpt"
		bind:value={post.excerpt}
		placeholder="Brief description of the post..."
		rows="3"
	></textarea>
</div>

<style>
	.form-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.form-group label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 500;
		color: var(--text-primary, #f0f6fc);
		font-size: 0.95rem;
	}

	.title-input {
		width: 100%;
		padding: 1rem;
		font-size: 2rem;
		font-weight: 700;
		border: none;
		border-radius: 8px;
		background: var(--bg-elevated, #161b22);
		color: var(--text-primary, #f0f6fc);
		outline: none;
	}

	.title-input:focus {
		box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
	}

	.slug-input {
		display: flex;
		align-items: center;
		background: var(--bg-elevated, #161b22);
		border-radius: 6px;
		overflow: hidden;
		border: 1px solid var(--border-default, #30363d);
	}

	.slug-prefix {
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		color: var(--text-tertiary, #6e7681);
		font-size: 0.9rem;
		white-space: nowrap;
	}

	.slug-input input {
		flex: 1;
		padding: 0.75rem 1rem;
		border: none;
		outline: none;
		font-size: 0.95rem;
		color: var(--text-primary, #f0f6fc);
		background: var(--bg-elevated, #161b22);
	}

	.btn-regenerate {
		padding: 0.75rem 1rem;
		background: var(--bg-elevated, #161b22);
		border: none;
		border-left: 1px solid var(--border-default, #30363d);
		color: var(--text-secondary, #8b949e);
		font-size: 0.85rem;
		cursor: pointer;
		white-space: nowrap;
	}

	.btn-regenerate:hover {
		background: var(--bg-hover, #252b33);
		color: var(--text-primary, #f0f6fc);
	}

	textarea {
		width: 100%;
		padding: 0.75rem;
		border: 1px solid var(--border-default, #30363d);
		border-radius: 6px;
		font-size: 0.95rem;
		font-family: inherit;
		resize: vertical;
		background: var(--bg-elevated, #161b22);
		color: var(--text-primary, #f0f6fc);
	}

	textarea:focus {
		outline: none;
		border-color: var(--primary-500, #e6b800);
	}
</style>
