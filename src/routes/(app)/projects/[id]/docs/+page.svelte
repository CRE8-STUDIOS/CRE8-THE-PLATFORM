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
	<form class="docs-doc" method="POST" action="?/briefing" use:enhance={keep}>
		<label for="briefing">Briefing</label>
		<p class="docs-quiet">
			{paid ? 'What the client asks for, in their words.' : 'What you want to make and why.'}
		</p>
		<textarea id="briefing" name="briefing" rows="6">{project.briefing ?? ''}</textarea>
		<button>Save briefing</button>
	</form>

	{#if project.project_type !== 'personal'}
		<form class="docs-doc" method="POST" action="?/debriefing" use:enhance={keep}>
			<label for="debriefing">Debriefing</label>
			<p class="docs-quiet">Your version back, so you both agree on what you will make.</p>
			<textarea id="debriefing" name="debriefing" rows="5">{project.debriefing ?? ''}</textarea>
			{#if project.debriefing_approved_at}
				<input type="hidden" name="approved_at" value={project.debriefing_approved_at} />
			{/if}
			<label class="docs-check">
				<input type="checkbox" name="approved" checked={Boolean(project.debriefing_approved_at)} />
				{paid ? 'The client approved it' : 'We both agree on it'}
			</label>
			<button>Save debriefing</button>
		</form>
	{/if}
</CalmSection>

<CalmSection id="docs-agreements" heading={paid ? 'Agreements' : 'Agreements together'}>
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

	.docs-doc {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding-block-end: var(--space-m);
		border-block-end: var(--line-quiet);
	}

	.docs-doc > label:first-child,
	.docs-name {
		font-size: var(--font-size-body);
		font-weight: 700;
	}

	.docs-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	textarea {
		border: var(--line-quiet);
		border-radius: var(--radius-item);
		background: transparent;
		line-height: 1.6;
	}

	.docs-check {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		min-block-size: var(--size-touch);
		font-size: var(--font-size-small);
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
