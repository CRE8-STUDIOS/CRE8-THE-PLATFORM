<script>
	import { LEGAL_DATE, OWNER } from '#lib/legal.js'

	/** @type {{ title: string, intro: string, parts: import('#lib/legal.js').Part[] }} */
	const { title, intro, parts } = $props()
</script>

<svelte:head><title>{title} · CRE8</title></svelte:head>

<main id="content" class="legal">
	<p><a href="/">Back to CRE8</a></p>
	<h1>{title}</h1>
	<p>{intro}</p>
	{#each parts as part (part.heading)}
		<section>
			<h2>{part.heading}</h2>
			{#each part.text as text (text)}<p>{text}</p>{/each}
		</section>
	{/each}
	<section>
		<h2>Contact</h2>
		<p>
			CRE8 is made by {[OWNER.name, OWNER.address, OWNER.kvk && `KvK ${OWNER.kvk}`]
				.filter(Boolean)
				.join(', ')}.
			{#if OWNER.email}Questions? Email <a href="mailto:{OWNER.email}">{OWNER.email}</a>.{/if}
		</p>
	</section>
	<p class="legal-date">Last changed on {LEGAL_DATE}</p>
</main>

<style>
	.legal {
		display: grid;
		gap: var(--space-l);
		max-inline-size: 42rem;
		margin-inline: auto;
		padding: var(--space-xl) var(--space-m);
		line-height: 1.6;
	}

	section {
		display: grid;
		gap: var(--space-xs);
	}

	h2 {
		font-size: var(--font-size-small);
		text-transform: uppercase;
	}

	.legal-date {
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}
</style>
