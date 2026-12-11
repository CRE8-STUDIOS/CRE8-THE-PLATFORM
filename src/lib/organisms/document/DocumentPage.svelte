<script>
	import RichText from '#lib/molecules/RichText.svelte'
	import { toHtml } from '#lib/documents/content.js'

	/**
	 * A briefing or debriefing as a page: the header with who it is for and
	 * from whom, then every section. Editable for the freelancer, read only
	 * in the portal. Extra things per section (comments, labels) come in
	 * through the `extra` snippet.
	 * @type {{
	 *   kind: string,
	 *   version: number,
	 *   project: string,
	 *   forText: string,
	 *   fromText: string,
	 *   date: string,
	 *   color?: string | null,
	 *   sections: import('#lib/documents/content.js').Section[],
	 *   editable?: boolean,
	 *   onfocus?: (editor: import('@tiptap/core').Editor, sectionId: string) => void,
	 *   extra?: import('svelte').Snippet<[import('#lib/documents/content.js').Section]>,
	 *   highlight?: string | null
	 * }}
	 */
	let {
		kind,
		version,
		project,
		forText,
		fromText,
		date,
		color = null,
		sections = $bindable(),
		editable = false,
		onfocus,
		extra,
		highlight = null
	} = $props()
</script>

<article class="document-page" aria-label="{kind} for {project}">
	<header class="document-page-head" style:--doc-color={color ?? 'var(--line-color)'}>
		<div>
			<p class="document-page-kind">{kind} · version {version}</p>
			<h2>{project}</h2>
			<p class="document-page-meta">{forText} · from {fromText} · {date}</p>
		</div>
		<span class="document-page-dot" aria-hidden="true"></span>
	</header>

	{#each sections as section, index (section.id)}
		<section
			id="section-{section.id}"
			class="document-page-section"
			class:highlight={highlight === section.id}
			aria-labelledby="title-{section.id}"
		>
			{#if editable}
				<label class="visually-hidden" for="title-{section.id}">Title of section {index + 1}</label>
				<input
					id="title-{section.id}"
					class="document-page-title"
					bind:value={sections[index].title}
					maxlength="120"
				/>
				<RichText
					content={section.content}
					label={section.title}
					onchange={(content) => (sections[index].content = content)}
					onfocus={(editor) => onfocus?.(editor, section.id)}
				/>
			{:else}
				<h3 id="title-{section.id}" class="document-page-title">{section.title}</h3>
				<div class="document-page-body">
					<!-- toHtml escapes all text, so this is safe to show as html -->
					{@html toHtml(section.content, (src) => src)}
				</div>
			{/if}
			{@render extra?.(section)}
		</section>
	{/each}
</article>

<style>
	.document-page {
		--font-document: 'Inter', system-ui, sans-serif;

		display: flex;
		flex-direction: column;
		gap: var(--space-2xs);
		inline-size: 100%;
		max-inline-size: 44rem;
		margin-inline: auto;
		padding: var(--space-xl) var(--space-m);
		border-radius: 0.25rem;
		background-color: #fffef8;
		box-shadow:
			0 1px 0 var(--line-color-quiet),
			0 12px 40px rgb(0 0 0 / 0.06);
		color: #141414;
	}

	.document-page-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-s);
		margin-block-end: var(--space-s);
		padding: 0 var(--space-m) var(--space-m);
		border-block-end: var(--line-width-strong) solid var(--doc-color);
	}

	.document-page-head h2 {
		margin-block: 0.25rem;
		font-size: 1.625rem;
	}

	.document-page-kind {
		color: #5e584e;
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.document-page-meta {
		color: #5e584e;
		font-family: var(--font-document);
		font-size: 0.8125rem;
	}

	.document-page-dot {
		flex: none;
		inline-size: 0.875rem;
		block-size: 0.875rem;
		margin-block-start: 0.4rem;
		border-radius: 50%;
		background-color: var(--doc-color);
	}

	.document-page-section {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-s) var(--space-m);
		border: var(--line-width) solid transparent;
		border-radius: var(--radius-item-small);
		scroll-margin-block-start: 6rem;
	}

	.document-page-section:focus-within,
	.document-page-section.highlight {
		border-color: #141414;
	}

	.document-page-title {
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font-family: var(--font-family-display);
		font-size: 0.9375rem;
		font-weight: 700;
		text-transform: none;
	}

	.document-page-body {
		font-family: var(--font-document);
		font-size: 0.9375rem;
		line-height: 1.65;
	}

	.document-page-body :global(> * + *) {
		margin-block-start: 0.6em;
	}

	.document-page-body :global(:is(ul, ol)) {
		padding-inline-start: 1.25rem;
	}

	.document-page-body :global(img) {
		display: block;
		max-inline-size: 100%;
		border-radius: var(--radius-item-small);
	}

	.document-page-body :global(hr) {
		border: 0;
		border-block-start: var(--line-quiet);
	}
</style>
