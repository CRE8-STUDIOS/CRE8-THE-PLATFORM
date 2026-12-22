<script>
	import { euro } from '#lib/utils/format.js'

	/**
	 * One line of a calm amount list: a label on the left, the amount on the right.
	 * Put it in a dl. Without a value the children are shown instead.
	 * @type {{ label: string, value?: number | null, note?: string | null, strong?: boolean, children?: import('svelte').Snippet }}
	 */
	const { label, value = null, note = null, strong = false, children } = $props()
</script>

<div class="amount-row" class:strong>
	<dt>
		{label}
		{#if note}<span class="amount-row-note">{note}</span>{/if}
	</dt>
	<dd>
		{#if children}{@render children()}{:else}{euro(value)}{/if}
	</dd>
</div>

<style>
	.amount-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-xs) var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
		font-size: var(--font-size-small);
	}

	dt {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.amount-row-note {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 500;
	}

	dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}

	.strong {
		font-weight: 700;
	}
</style>
