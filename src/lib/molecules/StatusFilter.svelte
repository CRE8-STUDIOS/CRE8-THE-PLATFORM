<script>
	/**
	 * One button that folds open a short list of filters, instead of a row of pills.
	 * Built on details and summary, so it also works without JavaScript.
	 * With JavaScript it closes on Escape, on a click outside and after a choice.
	 * @type {{
	 *   label: string,
	 *   options: { href: string, text: string, count: number, current: boolean }[]
	 * }}
	 */
	const { label, options } = $props()
	const chosen = $derived(options.find((option) => option.current) ?? options[0])

	/** @type {HTMLDetailsElement | undefined} */
	let details = $state()

	$effect(() => {
		if (!details) return
		const element = details

		const onClick = (/** @type {MouseEvent} */ event) => {
			if (element.open && !element.contains(/** @type {Node} */ (event.target)))
				element.open = false
		}
		const onKey = (/** @type {KeyboardEvent} */ event) => {
			if (event.key !== 'Escape' || !element.open) return
			element.open = false
			element.querySelector('summary')?.focus()
		}

		document.addEventListener('click', onClick)
		element.addEventListener('keydown', onKey)
		return () => {
			document.removeEventListener('click', onClick)
			element.removeEventListener('keydown', onKey)
		}
	})
</script>

<details class="status-filter" bind:this={details}>
	<summary aria-label="{label}: {chosen.text}">
		<span>{chosen.text}</span>
		<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
			<path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" />
		</svg>
	</summary>
	<ul>
		{#each options as option (option.href)}
			<li>
				<a
					href={option.href}
					aria-current={option.current ? 'page' : undefined}
					onclick={() => details && (details.open = false)}
				>
					<span>{option.text}</span>
					<span class="status-filter-count">{option.count}</span>
				</a>
			</li>
		{/each}
	</ul>
</details>

<style>
	.status-filter {
		position: relative;
		z-index: 2;
	}

	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		min-inline-size: 10rem;
		min-block-size: var(--size-touch);
		padding-inline: 1.25rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		font-size: var(--font-size-small);
		font-weight: 700;
		letter-spacing: var(--letter-spacing-display);
		text-transform: uppercase;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	svg {
		transition: transform var(--duration-fast) var(--easing-standard);
	}

	[open] svg {
		transform: rotate(180deg);
	}

	ul {
		position: absolute;
		inset-block-start: calc(100% + var(--space-xs));
		inset-inline-start: 0;
		display: flex;
		flex-direction: column;
		min-inline-size: 100%;
		margin: 0;
		padding: var(--space-2xs);
		border: var(--line);
		border-radius: var(--radius-item);
		background-color: var(--color-background);
		list-style: none;
	}

	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-m);
		min-block-size: var(--size-touch);
		padding-inline: var(--space-s);
		border-radius: var(--radius-item-small);
		color: var(--color-text);
		font-size: var(--font-size-small);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}

	a:hover {
		text-decoration: underline;
	}

	a[aria-current='page'] {
		outline: var(--line);
	}

	.status-filter-count {
		color: var(--color-text-calm);
		font-weight: 400;
	}
</style>
