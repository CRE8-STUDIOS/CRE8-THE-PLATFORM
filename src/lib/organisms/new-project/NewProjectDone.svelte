<script>
	import MascotSays from '#lib/molecules/MascotSays.svelte'

	/**
	 * The end of the new project flow: what is next on the project page.
	 * @type {{ id: string, title: string, projectType: string, collabName?: string | null, priceUndecided?: boolean }}
	 */
	const { id, title, projectType, collabName = null, priceUndecided = false } = $props()

	const steps = $derived(
		projectType === 'client'
			? [
					{ label: 'Briefing', text: 'what the client asks for' },
					{ label: 'Debriefing', text: 'your version back, so you both agree' },
					{ label: 'Quote', text: priceUndecided ? 'set the price here' : 'price is ready' },
					{ label: 'Contract', text: 'client signs in the portal' },
					{ label: 'Invoice', text: 'when the work is delivered' },
					{ label: 'Moodboard and inspo', text: 'optional' },
					{ label: 'Notes', text: 'everything else about this project' }
				]
			: projectType === 'collab'
				? [
						{ label: 'Briefing', text: 'the idea you make together' },
						{ label: 'Agreements', text: 'who does what, who may use the result' },
						{ label: 'Moodboard and inspo', text: `share it with ${collabName ?? 'your collab'}` },
						{ label: 'Notes', text: 'everything else about this project' }
					]
				: [
						{ label: 'Briefing for yourself', text: 'what you want to make and why' },
						{ label: 'Moodboard and inspo', text: 'collect the vibe' },
						{ label: 'Notes', text: 'everything else about this project' }
					]
	)
</script>

<section class="project-done" aria-labelledby="project-done-title">
	<MascotSays big size="4.5rem"><p>Boom. Project made.</p></MascotSays>
	<h1 id="project-done-title">{title} is made.</h1>
	<p class="project-done-intro">
		Saved as Draft. Start with the briefing now, or later from the project page. This is what comes
		next:
	</p>
	<ul>
		{#each steps as step (step.label)}
			<li>
				<span class="project-done-circle" aria-hidden="true"></span>
				<span class="project-done-label">{step.label}</span>
				<span class="project-done-text">{step.text}</span>
			</li>
		{/each}
	</ul>
	<div class="project-done-actions">
		<a class="button button-secondary" href="/projects/{id}">Open project</a>
		<a class="button button-primary" href="/projects/{id}/docs/briefing">Write the briefing</a>
	</div>
</section>

<style>
	.project-done {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		inline-size: min(100%, 48rem);
	}

	h1 {
		font-size: clamp(1.75rem, 1.4rem + 1.6vw, 2.25rem);
	}

	.project-done-intro,
	.project-done-text {
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}

	ul {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		border: var(--line);
		border-radius: var(--radius-item);
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		padding: var(--space-s) var(--space-m);
		border-block-end: var(--line-quiet);
	}

	li:last-child {
		border-block-end: 0;
	}

	.project-done-circle {
		flex: none;
		inline-size: 1.125rem;
		block-size: 1.125rem;
		border: var(--line);
		border-radius: 50%;
	}

	.project-done-label {
		flex: 1;
		font-size: var(--font-size-body);
		font-weight: 600;
	}

	.project-done-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--space-s);
	}
</style>
