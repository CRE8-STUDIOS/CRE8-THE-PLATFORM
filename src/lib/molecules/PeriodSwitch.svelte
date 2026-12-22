<script>
	/**
	 * A calm switch between periods, like years or quarters: the current one
	 * in the middle, links to the one before and after. Plain links, so it
	 * also works without JavaScript.
	 * @type {{ label: string, current: string, previous: { href: string, text: string }, next?: { href: string, text: string } | null }}
	 */
	const { label, current, previous, next = null } = $props()
</script>

<nav class="period-switch" aria-label={label}>
	<a href={previous.href} aria-label="Previous: {previous.text}">‹ {previous.text}</a>
	<span aria-current="page">{current}</span>
	{#if next}<a href={next.href} aria-label="Next: {next.text}">{next.text} ›</a>{/if}
</nav>

<style>
	.period-switch {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-m);
	}

	a {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}

	a:hover {
		color: var(--color-text);
		text-decoration: underline;
	}

	span {
		font-size: var(--font-size-small);
		font-weight: 800;
		text-transform: uppercase;
	}
</style>
