<script>
	import { enhance } from '$app/forms'
	import DocumentPage from '#lib/organisms/document/DocumentPage.svelte'
	import MascotSays from '#lib/molecules/MascotSays.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'

	const { data, form } = $props()
	const doc = $derived(data.doc)
	const name = $derived(doc.kind === 'briefing' ? 'Briefing' : 'Debriefing')
	const open = $derived(doc.status === 'sent')
	const commenting = $derived(open && doc.kind === 'briefing')
	/** The section the comment box is open for */
	let writing = $state(/** @type {string | null} */ (null))

	const mine = (/** @type {string} */ section) =>
		data.comments.filter((comment) => comment.section === section && comment.author === 'client')
	const counts = $derived(
		doc.sections
			.map((section) => ({ title: section.title, count: mine(section.id).length }))
			.filter((row) => row.count > 0)
	)
	const say = $derived(
		!open
			? doc.status === 'approved'
				? `You approved the ${name.toLowerCase()}. Thank you!`
				: `Your answer is with ${data.freelancer}.`
			: doc.kind === 'briefing'
				? `${data.freelancer} sent you the briefing. Click "Comment" at a part to react, then send your feedback.`
				: `${data.freelancer} wrote down what you agreed. Approve it, or ask for changes.`
	)
	const keep =
		() =>
		(/** @type {any} */ { update }) =>
			update({ reset: true })
</script>

<svelte:head><title>{name} · {data.project.title}</title></svelte:head>

<div class="portal-doc" style:--mascot-color={data.project.color ?? undefined}>
	<a class="portal-doc-back" href="/portal/{data.project.id}">← {data.project.title}</a>
	<MascotSays><p>{say}</p></MascotSays>
	<FormNotice {form} />

	<div class="portal-doc-grid">
		<div class="portal-doc-main">
			{#if doc.source === 'uploaded'}
				{#if data.fileUrl}
					<object data={data.fileUrl} type="application/pdf" title="{name} PDF">
						<a href={data.fileUrl}>Open the PDF</a>
					</object>
				{/if}
			{:else}
				<DocumentPage
					kind={doc.kind}
					version={doc.version}
					project={data.project.title}
					forText="Prepared for you"
					fromText={data.freelancer}
					date={doc.date}
					color={data.project.color}
					sections={doc.sections}
					highlight={writing}
				>
					{#snippet extra(section)}
						{#each mine(section.id) as comment (comment.id)}
							<div class="portal-doc-comment">
								<span class="portal-doc-label">Your comment</span>
								<p>{comment.body}</p>
								{#if commenting}
									<form method="POST" action="?/deleteComment" use:enhance>
										<input type="hidden" name="id" value={comment.id} />
										<button class="portal-doc-link">Remove</button>
									</form>
								{/if}
							</div>
						{/each}
						{#if commenting}
							{#if writing === section.id}
								<form
									class="portal-doc-write"
									method="POST"
									action="?/comment"
									use:enhance={() =>
										({ update }) => {
											writing = null
											return update()
										}}
								>
									<input type="hidden" name="document_id" value={doc.id} />
									<input type="hidden" name="section_id" value={section.id} />
									<label class="visually-hidden" for="comment-{section.id}">
										Your comment on {section.title}
									</label>
									<!-- svelte-ignore a11y_autofocus -->
									<textarea
										id="comment-{section.id}"
										name="body"
										rows="3"
										maxlength="2000"
										required
										autofocus></textarea>
									<div class="portal-doc-row">
										<button class="portal-doc-button strong">Save comment</button>
										<button type="button" class="portal-doc-link" onclick={() => (writing = null)}>
											Cancel
										</button>
									</div>
								</form>
							{:else}
								<button type="button" class="portal-doc-add" onclick={() => (writing = section.id)}>
									+ Comment<span class="visually-hidden"> on {section.title}</span>
								</button>
							{/if}
						{/if}
					{/snippet}
				</DocumentPage>
			{/if}
		</div>

		<aside class="portal-doc-side">
			{#if doc.kind === 'briefing'}
				<h2>Your feedback</h2>
				{#if counts.length}
					<ul>
						{#each counts as row (row.title)}
							<li>
								<span>{row.title}</span><span>
									{row.count}
									{row.count === 1 ? 'comment' : 'comments'}
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="portal-doc-quiet">
						{open
							? 'No comments yet. Everything fine? Send it as it is.'
							: 'Thank you for your feedback.'}
					</p>
				{/if}
				{#if open}
					<form method="POST" action="?/sendFeedback" use:enhance={keep}>
						<input type="hidden" name="document_id" value={doc.id} />
						<button class="portal-doc-button strong">Send feedback</button>
					</form>
				{/if}
			{:else if open}
				<h2>Your answer</h2>
				<form method="POST" action="?/respond" use:enhance={keep}>
					<input type="hidden" name="document_id" value={doc.id} />
					<button class="portal-doc-button strong" name="answer" value="approve">Approve</button>
				</form>
				<form class="portal-doc-changes" method="POST" action="?/respond" use:enhance={keep}>
					<input type="hidden" name="document_id" value={doc.id} />
					<label for="changes-note">What would you like changed?</label>
					<textarea id="changes-note" name="note" rows="3" maxlength="2000"></textarea>
					<button class="portal-doc-button" name="answer" value="changes">Ask for changes</button>
				</form>
			{:else}
				<h2>Status</h2>
				<p class="portal-doc-quiet">
					{doc.status === 'approved'
						? 'Approved.'
						: 'You asked for changes. A new version follows.'}
				</p>
			{/if}
			<a
				class="portal-doc-button"
				href="/portal/{data.project.id}/documents/{doc.kind}/pdf"
				download
			>
				Download PDF
			</a>
		</aside>
	</div>
</div>

<style>
	.portal-doc {
		display: flex;
		flex-direction: column;
		gap: var(--space-l);
	}

	.portal-doc-back {
		align-self: flex-start;
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}

	.portal-doc-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(14rem, 18rem);
		gap: var(--space-xl);
		align-items: start;
	}

	.portal-doc-side {
		position: sticky;
		inset-block-start: var(--space-m);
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

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-xs);
		border-block-end: var(--line-quiet);
		font-size: var(--font-size-agenda-meta);
	}

	.portal-doc-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		line-height: 1.6;
	}

	.portal-doc-comment {
		display: flex;
		flex-direction: column;
		gap: var(--space-2xs);
		padding: var(--space-s);
		border: var(--line-quiet);
		border-radius: var(--radius-item-small);
		font-size: var(--font-size-small);
	}

	.portal-doc-label {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		text-transform: uppercase;
	}

	.portal-doc-write,
	.portal-doc-changes {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.portal-doc-changes label {
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
	}

	textarea {
		border: var(--line-quiet);
		border-radius: var(--radius-item-small);
		background: transparent;
	}

	.portal-doc-row {
		display: flex;
		gap: var(--space-s);
		align-items: center;
	}

	.portal-doc-add {
		align-self: flex-end;
		min-block-size: var(--size-touch);
		border: 0;
		background: transparent;
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
		cursor: pointer;
	}

	.portal-doc-add:hover {
		color: var(--color-text);
	}

	.portal-doc-link {
		align-self: flex-start;
		min-block-size: var(--size-touch);
		padding: 0;
		border: 0;
		background: transparent;
		font-size: var(--font-size-agenda-meta);
		text-decoration: underline;
		cursor: pointer;
	}

	.portal-doc-button {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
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
		cursor: pointer;
	}

	.portal-doc-button.strong {
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
	}

	object {
		inline-size: 100%;
		block-size: 80dvh;
		border: var(--line-quiet);
		border-radius: var(--radius-item);
	}

	@media (width < 52rem) {
		.portal-doc-grid {
			grid-template-columns: minmax(0, 1fr);
		}

		.portal-doc-side {
			position: static;
		}
	}
</style>
