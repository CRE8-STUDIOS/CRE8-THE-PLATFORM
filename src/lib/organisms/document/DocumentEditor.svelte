<script>
	import { untrack } from 'svelte'
	import SectionList from '#lib/organisms/document/SectionList.svelte'
	import DocumentPage from '#lib/organisms/document/DocumentPage.svelte'
	import EditorToolbar from '#lib/molecules/EditorToolbar.svelte'
	import MoodboardPicker from '#lib/molecules/MoodboardPicker.svelte'

	/**
	 * Writing a briefing or debriefing: sections on the left, the page in the
	 * middle, saved by itself a second after you stop typing.
	 * @type {{
	 *   doc: { id: string, version: number, date: string, sections: import('#lib/documents/content.js').Section[] },
	 *   kind: string,
	 *   project: { id: string, title: string, color: string | null, forText: string },
	 *   fromText: string,
	 *   pictures: { id: string, url: string, board: string }[],
	 *   editable: boolean,
	 *   onsave?: (state: 'waiting' | 'saving' | 'saved' | 'error') => void,
	 *   extra?: import('svelte').Snippet<[import('#lib/documents/content.js').Section]>,
	 *   highlight?: string | null
	 * }}
	 */
	const {
		doc,
		kind,
		project,
		fromText,
		pictures,
		editable,
		onsave,
		extra,
		highlight = null
	} = $props()

	let sections = $state(untrack(() => structuredClone(doc.sections)))
	/** @type {import('@tiptap/core').Editor | null} */
	let editor = $state.raw(null)
	/** @type {string | null} */
	let current = $state(null)
	let picking = $state(false)
	/** @type {HTMLInputElement | undefined} */
	let fileInput = $state()
	let problem = $state('')

	const base = $derived(`/projects/${project.id}/docs/${kind}`)
	let saved = untrack(() => JSON.stringify(doc.sections))

	$effect(() => {
		const snapshot = JSON.stringify(sections)
		if (!editable || snapshot === saved) return
		onsave?.('waiting')
		const timer = setTimeout(async () => {
			onsave?.('saving')
			const response = await fetch(`${base}/save`, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id: doc.id, sections: JSON.parse(snapshot) })
			}).catch(() => null)
			if (response?.ok) {
				saved = snapshot
				onsave?.('saved')
			} else onsave?.('error')
		}, 1000)
		return () => clearTimeout(timer)
	})

	/** Sends a picture to the server and puts the link it gets back in the text */
	const addPicture = async (/** @type {FormData} */ body) => {
		problem = ''
		const target = editor
		const response = await fetch(`${base}/image`, { method: 'POST', body }).catch(() => null)
		const result = response?.ok ? await response.json() : null
		if (!result?.src) {
			problem = 'The picture could not be added. Try a JPG or PNG under 10 MB.'
			return
		}
		target?.chain().focus().setImage({ src: result.src }).run()
	}
</script>

<div class="document-editor">
	<aside class="document-editor-sections">
		<SectionList bind:sections {editable} {current} />
	</aside>

	<div class="document-editor-page">
		{#if editable}
			<EditorToolbar
				{editor}
				onimage={() => fileInput?.click()}
				onmoodboard={() => (picking = true)}
			/>
			<input
				class="visually-hidden"
				type="file"
				accept="image/jpeg,image/png,image/webp,image/gif"
				tabindex="-1"
				aria-hidden="true"
				bind:this={fileInput}
				onchange={(event) => {
					const chosen = event.currentTarget.files?.[0]
					if (!chosen) return
					const body = new FormData()
					body.set('file', chosen)
					addPicture(body)
					event.currentTarget.value = ''
				}}
			/>
		{/if}
		{#if problem}<p class="document-editor-problem" role="alert">{problem}</p>{/if}
		<DocumentPage
			{kind}
			version={doc.version}
			project={project.title}
			forText={project.forText}
			{fromText}
			date={doc.date}
			color={project.color}
			bind:sections
			{editable}
			{extra}
			{highlight}
			onfocus={(active, id) => {
				editor = active
				current = id
			}}
		/>
	</div>
</div>

<MoodboardPicker
	images={pictures}
	open={picking}
	onclose={() => (picking = false)}
	onpick={(id) => {
		picking = false
		const body = new FormData()
		body.set('moodboard_item', id)
		addPicture(body)
	}}
/>

<style>
	.document-editor {
		display: grid;
		grid-template-columns: minmax(12rem, 15rem) minmax(0, 1fr);
		gap: var(--space-xl);
		align-items: start;
	}

	.document-editor-sections {
		position: sticky;
		inset-block-start: var(--space-m);
	}

	.document-editor-page {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		min-inline-size: 0;
	}

	.document-editor-problem {
		align-self: center;
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	@media (width < 52rem) {
		.document-editor {
			grid-template-columns: minmax(0, 1fr);
		}

		.document-editor-sections {
			position: static;
		}
	}
</style>
