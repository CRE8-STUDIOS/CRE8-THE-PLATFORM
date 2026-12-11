<script>
	import { hasContent, newSection } from '#lib/documents/content.js'

	/**
	 * The sections of a document on the left: a tick when written, jump to it,
	 * move it up or down, add one, remove one with Undo.
	 * @type {{
	 *   sections: import('#lib/documents/content.js').Section[],
	 *   editable?: boolean,
	 *   current?: string | null
	 * }}
	 */
	let { sections = $bindable(), editable = false, current = null } = $props()

	/** @type {{ section: import('#lib/documents/content.js').Section, index: number } | null} */
	let removed = $state(null)
	let newTitle = $state('')

	// The undo bar goes away by itself after six seconds
	$effect(() => {
		if (!removed) return
		const timer = setTimeout(() => (removed = null), 6000)
		return () => clearTimeout(timer)
	})

	const move = (/** @type {number} */ from, /** @type {number} */ to) => {
		if (to < 0 || to >= sections.length) return
		const next = [...sections]
		const [item] = next.splice(from, 1)
		next.splice(to, 0, item)
		sections = next
	}

	const remove = (/** @type {number} */ index) => {
		removed = { section: sections[index], index }
		sections = sections.filter((_, i) => i !== index)
	}

	const undo = () => {
		if (!removed) return
		const next = [...sections]
		next.splice(removed.index, 0, removed.section)
		sections = next
		removed = null
	}

	const add = () => {
		const title = newTitle.trim()
		if (!title) return
		sections = [...sections, newSection(title)]
		newTitle = ''
	}
</script>

<nav class="section-list" aria-label="Sections">
	<h2>Sections</h2>
	<ol>
		{#each sections as section, index (section.id)}
			<li class:current={current === section.id}>
				<a href="#section-{section.id}">
					<span>{section.title}</span>
					{#if hasContent(section.content)}<span aria-label="written">✓</span>{/if}
				</a>
				{#if editable}
					<span class="section-list-tools">
						<button
							type="button"
							onclick={() => move(index, index - 1)}
							disabled={index === 0}
							aria-label="Move {section.title} up"
						>
							↑
						</button>
						<button
							type="button"
							onclick={() => move(index, index + 1)}
							disabled={index === sections.length - 1}
							aria-label="Move {section.title} down"
						>
							↓
						</button>
						<button type="button" onclick={() => remove(index)} aria-label="Remove {section.title}">
							×
						</button>
					</span>
				{/if}
			</li>
		{/each}
	</ol>
	{#if editable}
		<form
			class="section-list-add"
			onsubmit={(event) => {
				event.preventDefault()
				add()
			}}
		>
			<label class="visually-hidden" for="new-section">New section</label>
			<input id="new-section" placeholder="New section" maxlength="120" bind:value={newTitle} />
			<button aria-label="Add section">+</button>
		</form>
	{/if}
</nav>

{#if removed}
	{#key removed}
		<div class="section-list-undo">
			<span role="status">"{removed.section.title}" removed</span>
			<button type="button" onclick={undo}>Undo</button>
		</div>
	{/key}
{/if}

<style>
	.section-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	h2 {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--space-2xs);
		border-block-end: var(--line-quiet);
	}

	li.current a {
		font-weight: 700;
	}

	a {
		display: flex;
		flex: 1;
		justify-content: space-between;
		gap: var(--space-xs);
		min-inline-size: 0;
		padding-block: 0.75rem;
		color: inherit;
		font-size: var(--font-size-agenda-meta);
		text-decoration: none;
	}

	a:hover {
		text-decoration: underline;
	}

	.section-list-tools {
		display: flex;
		opacity: 0.35;
	}

	li:hover .section-list-tools,
	li:focus-within .section-list-tools {
		opacity: 1;
	}

	.section-list-tools button,
	.section-list-add button {
		inline-size: 2rem;
		block-size: 2rem;
		border: 0;
		border-radius: 50%;
		background: transparent;
		font-size: var(--font-size-small);
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.3;
		cursor: default;
	}

	.section-list-add {
		display: flex;
		gap: var(--space-2xs);
	}

	.section-list-add input {
		flex: 1;
		min-inline-size: 0;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-agenda-meta);
	}

	.section-list-add button {
		inline-size: var(--size-touch);
		block-size: var(--size-touch);
		border: var(--line);
	}

	.section-list-undo {
		position: fixed;
		inset-block-end: var(--space-l);
		inset-inline-start: 50%;
		z-index: var(--layer-modal);
		display: flex;
		align-items: center;
		gap: var(--space-m);
		padding: var(--space-xs) var(--space-xs) var(--space-xs) var(--space-m);
		border-radius: var(--radius-pill);
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
		font-size: var(--font-size-small);
		transform: translateX(-50%);
	}

	.section-list-undo button {
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line-width) solid currentColor;
		border-radius: var(--radius-pill);
		background: transparent;
		color: inherit;
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
		cursor: pointer;
	}
</style>
