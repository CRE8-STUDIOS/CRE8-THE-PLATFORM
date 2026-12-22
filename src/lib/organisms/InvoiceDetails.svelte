<script>
	import DateTime from '#lib/atoms/DateTime.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import AmountRow from '#lib/molecules/AmountRow.svelte'
	import { invoiceState } from '#lib/finance/helpers.js'

	/**
	 * @type {{
	 *   invoice: { status: string | null, is_overdue: boolean | null, days_overdue: number | null, issue_date: string | null, due_date: string | null, delivered_on: string | null, sent_at: string | null, paid_at: string | null, notes: string | null, credits_invoice_id: string | null, issuer_details: unknown, client_details: unknown },
	 *   project: { id: string, title: string } | null,
	 *   timeZone: string
	 * }}
	 */
	const { invoice, project, timeZone } = $props()

	/** @type {Record<string, string | null>} */
	const from = $derived(/** @type {any} */ (invoice.issuer_details) ?? {})
	/** @type {Record<string, string | null>} */
	const to = $derived(/** @type {any} */ (invoice.client_details) ?? {})
	const address = (/** @type {Record<string, string | null>} */ who) =>
		[who.street, [who.postal_code, who.city].filter(Boolean).join(' '), who.country]
			.filter(Boolean)
			.join(', ')
</script>

<CalmSection id="invoice-details" heading="Details">
	{#snippet aside()}
		<span class:overdue={invoice.is_overdue}>{invoiceState(invoice)}</span>
	{/snippet}
	<dl>
		{#if project}
			<AmountRow label="Project"><a href="/projects/{project.id}">{project.title}</a></AmountRow>
		{/if}
		{#if invoice.credits_invoice_id}
			<AmountRow label="Corrects">
				<a href="/finance/invoices/{invoice.credits_invoice_id}">the original factuur</a>
			</AmountRow>
		{/if}
		<AmountRow
			label="From"
			note="KvK {from.kvk_number ?? 'none'} · Btw {from.btw_number ?? 'none'} · IBAN {from.iban ??
				'none'}"
		>
			<span class="who">
				{from.business_name ?? from.name}
				<span class="quiet">{address(from)}</span>
			</span>
		</AmountRow>
		<AmountRow label="To" note={to.btw_number ? `Btw ${to.btw_number}` : null}>
			<span class="who">
				{to.company ?? to.name}
				<span class="quiet">{address(to)}</span>
			</span>
		</AmountRow>
		<AmountRow label="Issued">{invoice.issue_date ?? 'Not yet'}</AmountRow>
		<AmountRow label="Delivered">
			{invoice.delivered_on ?? invoice.issue_date ?? 'Not set'}
		</AmountRow>
		<AmountRow label="Due">{invoice.due_date ?? 'Not set'}</AmountRow>
		<AmountRow label="Sent"><DateTime value={invoice.sent_at} {timeZone} /></AmountRow>
		{#if invoice.paid_at}
			<AmountRow label="Paid"><DateTime value={invoice.paid_at} {timeZone} /></AmountRow>
		{/if}
	</dl>
	{#if invoice.notes}<p class="notes">{invoice.notes}</p>{/if}
</CalmSection>

<style>
	dl {
		margin: 0;
	}

	.who {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		text-align: end;
	}

	.quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.overdue {
		color: var(--color-error);
	}

	.notes {
		font-size: var(--font-size-small);
		line-height: 1.6;
		white-space: pre-wrap;
	}
</style>
