<script>
	import { euro } from '#lib/utils/format.js'
	import { withVat } from '#lib/projects/helpers.js'

	/**
	 * What the client pays: excl. btw, the btw and the total.
	 * @type {{ amount: number, title: string, vatRate: number, usesKor: boolean }}
	 */
	const { amount, title, vatRate, usesKor } = $props()
	const lines = $derived(withVat(amount, { vatRate, usesKor }))
</script>

<div class="price-box" aria-live="polite">
	<span class="price-box-title">{title}</span>
	<div class="price-box-row"><span>Excl. btw</span><span>{euro(lines.excl)}</span></div>
	<div class="price-box-row price-box-quiet">
		<span>{usesKor ? 'No btw (KOR)' : `Btw ${lines.vatRate}%`}</span><span>{euro(lines.vat)}</span>
	</div>
	<div class="price-box-row price-box-total">
		<span>Client pays</span><span>{euro(lines.incl)}</span>
	</div>
	<span class="price-box-note">The btw rate comes from your settings.</span>
</div>

<style>
	.price-box {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-m);
		border: var(--line);
		border-radius: var(--radius-item);
		font-size: var(--font-size-small);
	}

	.price-box-title,
	.price-box-note {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.price-box-note {
		font-weight: 400;
		text-transform: none;
	}

	.price-box-row {
		display: flex;
		justify-content: space-between;
		gap: var(--space-s);
		font-variant-numeric: tabular-nums;
	}

	.price-box-quiet {
		color: var(--color-text-calm);
	}

	.price-box-total {
		padding-block-start: var(--space-xs);
		border-block-start: var(--line);
		font-weight: 700;
	}
</style>
