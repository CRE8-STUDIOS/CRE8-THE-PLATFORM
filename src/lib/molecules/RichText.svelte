<script>
	import { onMount } from 'svelte'

	/**
	 * One block of rich text, made with Tiptap. The rest of the app only sees
	 * this component and the JSON it gives back, never Tiptap itself.
	 * @type {{
	 *   content: import('#lib/documents/content.js').Node,
	 *   label: string,
	 *   editable?: boolean,
	 *   onchange?: (content: import('#lib/documents/content.js').Node) => void,
	 *   onfocus?: (editor: import('@tiptap/core').Editor) => void
	 * }}
	 */
	const { content, label, editable = true, onchange, onfocus } = $props()

	/** @type {HTMLDivElement | undefined} */
	let element = $state()

	onMount(() => {
		/** @type {import('@tiptap/core').Editor | undefined} */
		let editor
		let gone = false

		// Tiptap needs the browser, so it loads here and not on the server
		Promise.all([
			import('@tiptap/core'),
			import('@tiptap/starter-kit'),
			import('@tiptap/extension-image')
		]).then(([{ Editor }, { default: StarterKit }, { default: Image }]) => {
			if (gone || !element) return
			editor = new Editor({
				element,
				editable,
				content,
				extensions: [
					StarterKit.configure({
						heading: { levels: [2, 3] },
						blockquote: false,
						code: false,
						codeBlock: false,
						strike: false,
						underline: false,
						link: false
					}),
					Image.configure({ allowBase64: false })
				],
				editorProps: {
					attributes: { 'aria-label': label, 'aria-multiline': 'true', role: 'textbox' }
				},
				onUpdate: ({ editor: current }) => onchange?.(/** @type {any} */ (current.getJSON())),
				onFocus: ({ editor: current }) => onfocus?.(current)
			})
		})

		return () => {
			gone = true
			editor?.destroy()
		}
	})
</script>

<div class="rich-text" bind:this={element}></div>

<style>
	.rich-text :global(.ProseMirror) {
		min-block-size: 2.5rem;
		outline: none;
		font-family: var(--font-document, inherit);
		font-size: 0.9375rem;
		line-height: 1.65;
	}

	.rich-text :global(.ProseMirror > * + *) {
		margin-block-start: 0.6em;
	}

	.rich-text :global(.ProseMirror :is(ul, ol)) {
		padding-inline-start: 1.25rem;
	}

	.rich-text :global(.ProseMirror h2) {
		font-size: 1.0625rem;
	}

	.rich-text :global(.ProseMirror h3) {
		font-size: 0.9375rem;
	}

	.rich-text :global(.ProseMirror img) {
		display: block;
		max-inline-size: 100%;
		border-radius: var(--radius-item-small);
	}

	.rich-text :global(.ProseMirror img.ProseMirror-selectednode) {
		outline: var(--focus-outline);
	}

	.rich-text :global(.ProseMirror hr) {
		border: 0;
		border-block-start: var(--line-quiet);
	}
</style>
