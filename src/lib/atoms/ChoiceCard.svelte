<script>
	/**
	 * A radio as a big outlined card with a title and one line under it.
	 * The chosen card gets the strong line.
	 * @type {{
	 *   name: string,
	 *   value: string,
	 *   title: string,
	 *   text?: string,
	 *   group?: string | null
	 * }}
	 */
	let { name, value, title, text, group = $bindable(null) } = $props()
</script>

<label class="choice-card">
	<input class="visually-hidden" type="radio" {name} {value} bind:group />
	<span class="choice-card-title">{title}</span>
	{#if text}<span class="choice-card-text">{text}</span>{/if}
</label>

<style>
	.choice-card {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		min-block-size: 7.5rem;
		padding: var(--space-m);
		border: var(--line-quiet);
		border-radius: var(--radius-item);
		cursor: pointer;
	}

	.choice-card:has(input:checked) {
		border: var(--line-strong);
	}

	.choice-card:has(input:focus-visible) {
		outline: var(--focus-outline);
		outline-offset: var(--focus-offset);
	}

	.choice-card-title {
		font-size: var(--font-size-body);
		font-weight: 700;
	}

	.choice-card-text {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		line-height: 1.5;
	}
</style>
