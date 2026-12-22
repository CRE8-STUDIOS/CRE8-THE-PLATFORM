<script>
	import { enhance } from '$app/forms'
	import CalmSection from '#lib/molecules/CalmSection.svelte'

	const { data, form } = $props()
	const project = $derived(data.project)
	const paid = $derived(project.project_type === 'client')
	const base = $derived(`/projects/${project.id}`)
	const keep =
		() =>
		(/** @type {any} */ { update }) =>
			update({ reset: false })
	const overLimit = $derived(project.feedback_rounds_used > project.feedback_rounds_included)
</script>

<svelte:head><title>Docs · {project.title} · CRE8</title></svelte:head>

{#if form?.message}<p class="docs-error" role="alert">{form.message}</p>{/if}

<CalmSection id="docs-documents" heading="Documents">
	<div class="docs-row">
		<div>
			<p class="docs-name">Briefing</p>
			<p class="docs-quiet">
				{data.documents.briefing?.line ??
					(paid
						? 'What the client asks for. You send it, they comment.'
						: 'What you want to make and why.')}
			</p>
		</div>
		<a class="docs-button" href="{base}/docs/briefing">
			{data.documents.briefing ? 'Open' : 'Write'}
		</a>
	</div>
	{#if project.project_type !== 'personal'}
		<div class="docs-row">
			<div>
				<p class="docs-name">Debriefing</p>
				<p class="docs-quiet">
					{data.documents.debriefing?.line ??
						(data.documents.briefing
							? 'Your version back, made from the feedback on the briefing.'
							: 'Comes after the briefing.')}
				</p>
			</div>
			{#if data.documents.debriefing}
				<a class="docs-button" href="{base}/docs/debriefing">Open</a>
			{:else if data.documents.briefing}
				<a class="docs-button" href="{base}/docs/debriefing">Make the debriefing</a>
			{:else}
				<span class="docs-quiet">After the briefing</span>
			{/if}
		</div>
	{/if}
	{#if paid}
		<div class="docs-row">
			<div>
				<p class="docs-name">Contract</p>
				<p class="docs-quiet">{data.contract?.line ?? 'Not made yet'}</p>
			</div>
			<a class="docs-button" href="{base}/contract">
				{data.contract ? 'Open contract' : 'Make contract'}
			</a>
		</div>
	{/if}
	{#if paid && !data.quotes.length}
		<div class="docs-row">
			<div>
				<p class="docs-name">Quote</p>
				<p class="docs-quiet">Not made yet</p>
			</div>
			<a class="docs-button" href="{base}/quote">Make quote</a>
		</div>
	{/if}
	{#each data.quotes as quote, index (quote.id)}
		<div class="docs-row">
			<div>
				<p class="docs-name">Quote</p>
				<p class="docs-quiet">{quote.line}</p>
			</div>
			{#if index === data.quotes.length - 1}
				<a class="docs-button" href="{base}/quote">Open quote</a>
			{:else}
				<a class="docs-button" href="{base}/quote/pdf?id={quote.id}" download>Older version</a>
			{/if}
		</div>
	{/each}
	{#each data.invoices as invoice (invoice.id)}
		<div class="docs-row">
			<div>
				<p class="docs-name">{invoice.name}</p>
				<p class="docs-quiet">{invoice.line}</p>
			</div>
			<a class="docs-button" href="/finance/invoices/{invoice.id}">Open factuur</a>
		</div>
	{/each}
</CalmSection>

<CalmSection id="docs-agreements" heading={paid ? 'Agreements' : 'Agreements together'}>
	<form class="docs-row" method="POST" action="?/rounds" use:enhance={keep}>
		<div>
			<p class="docs-name">Feedback rounds</p>
			<p class="docs-quiet">
				{overLimit
					? 'Past the limit: make the next round a paid request.'
					: 'A round past the limit becomes a paid request.'}
			</p>
		</div>
		<div class="docs-rounds">
			<label for="rounds-used" class="visually-hidden">Rounds used</label>
			<input
				id="rounds-used"
				name="feedback_rounds_used"
				type="number"
				min="0"
				value={project.feedback_rounds_used}
			/>
			<span>of</span>
			<label for="rounds-included" class="visually-hidden">Rounds included</label>
			<input
				id="rounds-included"
				name="feedback_rounds_included"
				type="number"
				min="0"
				value={project.feedback_rounds_included}
			/>
			<span>used</span>
			<button>Save</button>
		</div>
	</form>

	<div class="docs-rights">
		<p class="docs-name">Usage rights</p>
		<p class="docs-quiet">
			Where the work may be used and for how long. CRE8 reminds you before it ends.
		</p>
		{#each data.rights as right (right.id)}
			<form class="docs-row" method="POST" action="?/deleteRight" use:enhance>
				<div>
					<p>{right.description}</p>
					{#if right.channels}<p class="docs-quiet">{right.channels}</p>{/if}
				</div>
				<span class="docs-quiet">{right.until}</span>
				<input type="hidden" name="id" value={right.id} />
				<button aria-label="Remove {right.description}">×</button>
			</form>
		{/each}
		<form class="docs-add" method="POST" action="?/addRight" use:enhance>
			<label class="visually-hidden" for="right-description">What may be used</label>
			<input id="right-description" name="description" placeholder="e.g. Product photos" required />
			<label class="visually-hidden" for="right-channels">Where</label>
			<input id="right-channels" name="channels" placeholder="Website and social" />
			<label class="visually-hidden" for="right-until">Until</label>
			<input id="right-until" name="valid_until" type="date" />
			<button>+ Rights</button>
		</form>
	</div>
</CalmSection>

<style>
	.docs-error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.docs-name {
		font-size: var(--font-size-body);
		font-weight: 700;
	}

	.docs-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	button,
	.docs-button {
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
		white-space: nowrap;
		cursor: pointer;
	}

	.docs-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	.docs-row > div:first-child {
		flex: 1 1 14rem;
	}

	.docs-rounds {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-small);
	}

	.docs-rounds input {
		inline-size: 4.5rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
		text-align: center;
	}

	.docs-rights {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding-block-start: var(--space-s);
	}

	.docs-add {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		padding-block-start: var(--space-xs);
	}

	.docs-add input {
		flex: 1 1 10rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}
</style>
