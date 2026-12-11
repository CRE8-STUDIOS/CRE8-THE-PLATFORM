<script>
	import { enhance } from '$app/forms'
	import DocumentEditor from '#lib/organisms/document/DocumentEditor.svelte'
	import MascotSays from '#lib/molecules/MascotSays.svelte'
	import ChoiceCard from '#lib/atoms/ChoiceCard.svelte'
	import FeedbackList from '#lib/organisms/document/FeedbackList.svelte'
	import { STATUS_TEXT, sameContent } from '#lib/documents/content.js'

	const { data, form } = $props()
	const doc = $derived(data.doc)
	const editable = $derived(doc?.status === 'draft' && doc?.source === 'written')
	const name = $derived(data.kind === 'briefing' ? 'Briefing' : 'Debriefing')
	const back = $derived(`/projects/${data.project.id}/docs`)

	/** @type {'waiting' | 'saving' | 'saved' | 'error'} */
	let saveState = $state('saved')
	/** @type {string | null} */
	let template = $state(null)
	/** The section a used comment belongs to, so it lights up */
	let highlight = $state(/** @type {string | null} */ (null))
	const debriefing = $derived(data.kind === 'debriefing' && doc?.source === 'written')

	/** True when a debriefing section says something else than the briefing did */
	const changed = (/** @type {import('#lib/documents/content.js').Section} */ section) => {
		const before = data.briefingContent[section.id]
		return Boolean(before) && !sameContent(section.content, before)
	}
	const saveText = $derived(
		{
			waiting: 'Changes not saved yet',
			saving: 'Saving...',
			saved: '✓ Saved',
			error: 'Not saved, check your connection'
		}[saveState]
	)
</script>

<svelte:head><title>{name} · {data.project.title} · CRE8</title></svelte:head>

<div class="doc-screen" style:--mascot-color={data.project.color ?? undefined}>
	<header class="doc-top">
		<div class="doc-top-left">
			<a class="doc-button quiet" href={back}>← {data.project.title}</a>
			<div class="doc-top-title">
				<h1>{name}</h1>
				{#if doc}
					<p aria-live="polite">
						{[STATUS_TEXT[doc.status], `version ${doc.version}`, editable ? saveText : null]
							.filter(Boolean)
							.join(' · ')}
					</p>
				{/if}
			</div>
		</div>
		{#if doc}
			<div class="doc-top-actions">
				<a class="doc-button" href="/projects/{data.project.id}/docs/{data.kind}/pdf" download>
					Download PDF
				</a>
				{#if doc.status === 'draft' && data.canSend}
					<form method="POST" action="?/send" use:enhance>
						<button class="doc-button strong">
							{data.kind === 'debriefing'
								? `Send to ${data.project.client ?? 'client'} to approve`
								: `Send to ${data.project.client ?? 'client'}`}
						</button>
					</form>
				{/if}
				{#if editable}
					<form method="POST" action="?/discard" use:enhance>
						<button class="doc-button quiet">Throw away draft</button>
					</form>
				{:else}
					<form method="POST" action="?/newVersion" use:enhance>
						<button class="doc-button">Make a new version</button>
					</form>
				{/if}
			</div>
		{/if}
	</header>

	{#if form?.message}
		<p class="doc-error" role="alert">
			{form.message}
			{#if form && 'needsPortal' in form}<a href="/projects/{data.project.id}/portal">
					Invite them to the portal
				</a>{/if}
		</p>
	{/if}
	{#if form?.sent}
		<p class="doc-note" role="status">
			Sent. {data.project.client ?? 'Your client'} can now read it in the portal{data.kind ===
			'briefing'
				? ' and comment per section'
				: ' and approve it or ask for changes'}. Email is not connected yet, so let them know.
		</p>
	{/if}

	{#if !doc}
		<section class="doc-start" aria-labelledby="doc-start-title">
			<MascotSays big>
				<p id="doc-start-title">
					{data.kind === 'briefing'
						? "Let's write the briefing. Pick a template, I'll put the sections in."
						: data.hasBriefing
							? "Let's make the debriefing. Start from the briefing and the feedback."
							: 'Write the briefing first, the debriefing is made from it.'}
				</p>
			</MascotSays>
			<form class="doc-start-form" method="POST" action="?/create" use:enhance>
				<fieldset>
					<legend>Start from</legend>
					{#if data.kind === 'debriefing'}
						{#if data.hasBriefing}
							<ChoiceCard
								name="template"
								value="from-briefing"
								title="The briefing"
								text="Its sections, plus a section for what you agreed"
								bind:group={template}
							/>
						{/if}
					{:else}
						{#each data.templates as option (option.id)}
							<ChoiceCard
								name="template"
								value={option.id}
								title={option.name}
								text={option.titles.join(' · ')}
								bind:group={template}
							/>
						{/each}
					{/if}
					<ChoiceCard
						name="template"
						value="blank"
						title="Empty page"
						text="One section, you add the rest"
						bind:group={template}
					/>
				</fieldset>
				<button class="doc-button strong" disabled={!template}>Start writing</button>
			</form>
			<form
				class="doc-upload"
				method="POST"
				action="?/upload"
				enctype="multipart/form-data"
				use:enhance
			>
				<label for="doc-pdf">Or use a PDF you got from the client</label>
				<input id="doc-pdf" type="file" name="file" accept="application/pdf" required />
				<button class="doc-button">Upload PDF</button>
			</form>
		</section>
	{:else if doc.source === 'uploaded'}
		<section class="doc-uploaded" aria-label="Uploaded PDF">
			{#if data.fileUrl}
				<object data={data.fileUrl} type="application/pdf" title="{name} PDF">
					<a href={data.fileUrl}>Open the PDF</a>
				</object>
			{:else}
				<p>The PDF could not be loaded.</p>
			{/if}
		</section>
	{:else}
		{#if doc.clientNote}
			<p class="doc-note" role="note"><strong>Asked for changes:</strong> {doc.clientNote}</p>
		{/if}
		{#if !editable}
			<p class="doc-note" role="note">
				This version is {STATUS_TEXT[doc.status].toLowerCase()} and stays as it was. To change something,
				make a new version.
			</p>
		{/if}
		<div class={['doc-work', { 'with-feedback': debriefing }]}>
			{#if debriefing}
				<aside class="doc-feedback">
					<FeedbackList
						client={data.project.client ?? 'your client'}
						comments={data.feedback}
						projectId={data.project.id}
						requestMade={Boolean(form && 'requestMade' in form)}
						onuse={(section) => {
							highlight = section
							document
								.getElementById(`section-${section}`)
								?.scrollIntoView({ behavior: 'smooth', block: 'center' })
						}}
					/>
				</aside>
			{/if}
			{#key `${doc.id}-${editable}`}
				<DocumentEditor
					{doc}
					kind={data.kind}
					project={data.project}
					fromText={data.fromText}
					pictures={data.pictures}
					{editable}
					{highlight}
					onsave={(state) => (saveState = state)}
				>
					{#snippet extra(section)}
						{#if debriefing && changed(section)}
							<span class="doc-changed">Changed after feedback</span>
						{/if}
						{#if debriefing}
							{#each data.feedback.filter((comment) => comment.section === section.id && comment.used) as comment (comment.id)}
								<blockquote class="doc-quote">{comment.body}</blockquote>
							{/each}
						{/if}
					{/snippet}
				</DocumentEditor>
			{/key}
		</div>
		{#if editable && data.kind === 'briefing'}
			<form class="doc-template" method="POST" action="?/saveTemplate" use:enhance>
				<label for="template-name">Save these sections as a template</label>
				<input id="template-name" name="name" placeholder="e.g. My shoot briefing" required />
				<button class="doc-button">Save as template</button>
				{#if form?.templateSaved}<span role="status">
						Saved. It shows up when you start a new briefing.
					</span>{/if}
			</form>
		{/if}
	{/if}
</div>

<style>
	.doc-screen {
		display: flex;
		flex-direction: column;
		gap: var(--space-l);
		inline-size: min(100%, 78rem);
		align-self: start;
	}

	.doc-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block-end: var(--space-m);
		border-block-end: var(--line-quiet);
	}

	.doc-top-left,
	.doc-top-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-m);
	}

	.doc-top-actions {
		gap: var(--space-xs);
	}

	h1 {
		font-size: 1.125rem;
		text-transform: uppercase;
	}

	.doc-top-title p {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.doc-button {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--color-text);
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-decoration: none;
		text-transform: uppercase;
		white-space: nowrap;
		cursor: pointer;
	}

	.doc-button.quiet {
		border: var(--line-quiet);
	}

	.doc-button.strong {
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
	}

	.doc-button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.doc-error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.doc-note {
		padding: var(--space-s) var(--space-m);
		border: var(--line);
		border-radius: var(--radius-item);
		font-size: var(--font-size-small);
	}

	.doc-start {
		display: flex;
		flex-direction: column;
		gap: var(--space-l);
		max-inline-size: 48rem;
	}

	.doc-start-form .doc-button.strong {
		align-self: flex-start;
	}

	.doc-start-form {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
	}

	fieldset {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--space-s);
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-block-end: var(--space-xs);
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
	}

	.doc-upload,
	.doc-template {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-xs) var(--space-s);
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.doc-upload label,
	.doc-template label {
		inline-size: 100%;
		color: var(--color-text);
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.doc-template input {
		flex: 1 1 14rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	.doc-work.with-feedback {
		display: grid;
		grid-template-columns: minmax(14rem, 18rem) minmax(0, 1fr);
		gap: var(--space-xl);
		align-items: start;
	}

	.doc-feedback {
		position: sticky;
		inset-block-start: var(--space-m);
		max-block-size: calc(100dvh - 2 * var(--space-m));
		overflow-y: auto;
	}

	.doc-changed {
		position: absolute;
		inset-block-start: -0.6rem;
		inset-inline-end: var(--space-s);
		padding-inline: var(--space-xs);
		background-color: #fffef8;
		color: #2e64b8;
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.doc-quote {
		margin: 0;
		padding: var(--space-xs) var(--space-s);
		border-inline-start: var(--line-width-strong) solid #2e64b8;
		color: #5e584e;
		font-size: 0.8125rem;
	}

	@media (width < 72rem) {
		.doc-work.with-feedback {
			grid-template-columns: minmax(0, 1fr);
		}

		.doc-feedback {
			position: static;
			max-block-size: none;
		}
	}

	.doc-uploaded object {
		inline-size: 100%;
		block-size: 80dvh;
		border: var(--line-quiet);
		border-radius: var(--radius-item);
	}
</style>
