<script>
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import { euro } from '#lib/utils/format.js'

	/** @type {{ invoices: { id: string | null, invoice_number: string | null, status: string | null, total: number | null, is_overdue: boolean | null, days_overdue: number | null, credits_invoice_id: string | null, clientName: string }[] }} */
	const { invoices } = $props()

	const state = (/** @type {(typeof invoices)[number]} */ invoice) =>
		invoice.is_overdue
			? `${invoice.days_overdue} ${invoice.days_overdue === 1 ? 'day' : 'days'} overdue`
			: invoice.status === 'paid'
				? 'Paid'
				: invoice.status === 'sent'
					? 'Sent, not paid yet'
					: 'Draft'
</script>

<CalmSection id="invoice-list" heading="Facturen">
	{#snippet aside()}{invoices.length || ''}{/snippet}
	{#if invoices.length}
		<ul class="invoice-list">
			{#each invoices as invoice (invoice.id)}
				<li>
					<a href="/finance/invoices/{invoice.id}">
						<span class="invoice-list-title">
							{invoice.invoice_number ?? 'Draft'} · {invoice.clientName}
						</span>
						<span class="invoice-list-line" class:overdue={invoice.is_overdue}>
							{state(invoice)}{#if invoice.credits_invoice_id}{' '}· credit factuur{/if}
						</span>
					</a>
					<span class="invoice-list-amount">{euro(invoice.total)}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="invoice-list-empty">No facturen yet. Make your first one below.</p>
	{/if}
</CalmSection>

<style>
	.invoice-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	a {
		display: flex;
		flex-direction: column;
		gap: 2px;
		color: var(--color-text);
		text-decoration: none;
	}

	a:hover .invoice-list-title {
		text-decoration: underline;
	}

	.invoice-list-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.invoice-list-line {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.overdue {
		color: var(--color-error);
	}

	.invoice-list-amount {
		font-size: var(--font-size-small);
		font-variant-numeric: tabular-nums;
	}

	.invoice-list-empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}
</style>
