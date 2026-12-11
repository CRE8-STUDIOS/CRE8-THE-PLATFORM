<script>
	/**
	 * The buttons above the document. They work on the section you are typing in.
	 * @type {{
	 *   editor: import('@tiptap/core').Editor | null,
	 *   onimage: () => void,
	 *   onmoodboard: () => void
	 * }}
	 */
	const { editor, onimage, onmoodboard } = $props()

	// Tiptap is not reactive by itself: listen to it and count the changes
	let changes = $state(0)
	$effect(() => {
		if (!editor) return
		const bump = () => changes++
		editor.on('transaction', bump)
		return () => {
			editor.off('transaction', bump)
		}
	})

	const is = (/** @type {string} */ name, /** @type {Record<string, unknown>} */ attrs = {}) =>
		changes >= 0 && Boolean(editor?.isActive(name, attrs))

	const buttons = $derived([
		{
			label: 'Heading',
			short: 'H',
			name: 'heading',
			attrs: { level: 2 },
			run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run()
		},
		{
			label: 'Bold',
			short: 'B',
			name: 'bold',
			run: () => editor?.chain().focus().toggleBold().run()
		},
		{
			label: 'Italic',
			short: 'I',
			name: 'italic',
			run: () => editor?.chain().focus().toggleItalic().run()
		},
		{
			label: 'Bullet list',
			short: '• List',
			name: 'bulletList',
			run: () => editor?.chain().focus().toggleBulletList().run()
		},
		{
			label: 'Numbered list',
			short: '1. List',
			name: 'orderedList',
			run: () => editor?.chain().focus().toggleOrderedList().run()
		}
	])
</script>

<!-- Pressing a button must not take the cursor out of the text -->
<div
	class="editor-toolbar"
	role="toolbar"
	aria-label="Text style"
	tabindex="-1"
	onmousedown={(event) => event.preventDefault()}
>
	{#each buttons as button (button.name)}
		<button
			type="button"
			aria-label={button.label}
			aria-pressed={is(button.name, button.attrs)}
			disabled={!editor}
			class:italic={button.name === 'italic'}
			onclick={button.run}
		>
			{button.short}
		</button>
	{/each}
	<span class="editor-toolbar-line" aria-hidden="true"></span>
	<button type="button" disabled={!editor} onclick={onimage}>Image</button>
	<button type="button" disabled={!editor} onclick={onmoodboard}>From moodboard</button>
	<button
		type="button"
		disabled={!editor}
		onclick={() => editor?.chain().focus().setHorizontalRule().run()}
	>
		Divider
	</button>
</div>

<style>
	.editor-toolbar {
		position: sticky;
		inset-block-start: var(--space-s);
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		align-self: center;
		padding: 0.375rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background-color: var(--color-background);
	}

	button {
		min-block-size: 2.5rem;
		padding-inline: 0.75rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
		cursor: pointer;
	}

	button[aria-pressed='true'] {
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
	}

	button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.italic {
		font-style: italic;
	}

	.editor-toolbar-line {
		inline-size: var(--line-width);
		block-size: 1.25rem;
		margin-inline: 0.25rem;
		background-color: var(--line-color-quiet);
	}
</style>
