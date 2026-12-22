<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import CalmField from '#lib/molecules/CalmField.svelte'
	import CalmSelectField from '#lib/molecules/CalmSelectField.svelte'
	import { euro } from '#lib/utils/format.js'
	import { VAT_RATES } from '#lib/utils/constants.js'

	/**
	 * @type {{
	 *   lines: { id: string, description: string, quantity: number, unit_price: number, vat_rate: number, amount: number }[],
	 *   invoice: { subtotal: number | null, vat_total: number | null, total: number | null, vat_treatment: string | null },
	 *   editable: boolean,
	 *   parentId?: string, vatRate?: number,
	 *   openRequests?: { id: string, title: string, price: number | null }[]
	 * }}
	 */
	const { lines, invoice, editable, openRequests = [], parentId, vatRate = VAT_RATES[0] } = $props()

	const vatRates = VAT_RATES.map((rate) => ({ value: String(rate), label: `${rate}%` }))
</script>

<CalmSection id="invoice-lines" heading="Lines">
	<div class="table-scroll">
		<table class="invoice-lines">
			<thead>
				<tr>
					<th scope="col">Description</th>
					<th scope="col" class="number">Qty</th>
					<th scope="col" class="number">Price</th>
					<th scope="col" class="number">Btw</th>
					<th scope="col" class="number">Amount</th>
					{#if editable}<th scope="col"><span class="visually-hidden">Remove</span></th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each lines as line (line.id)}
					<tr>
						<td>{line.description}</td>
						<td class="number">{line.quantity}</td>
						<td class="number">{euro(line.unit_price)}</td>
						<td class="number">{line.vat_rate}%</td>
						<td class="number">{euro(line.amount)}</td>
						{#if editable}
							<td class="number">
								<form method="POST" action="?/removeLine">
									<input type="hidden" name="id" value={line.id} />
									<OutlineButton round aria-label="Remove {line.description}">×</OutlineButton>
								</form>
							</td>
						{/if}
					</tr>
				{:else}
					<tr><td colspan={editable ? 6 : 5} class="quiet">No lines yet.</td></tr>
				{/each}
			</tbody>
			<tfoot>
				<tr>
					<th scope="row" colspan="4">Subtotal</th>
					<td class="number">{euro(invoice.subtotal)}</td>
				</tr>
				<tr>
					<th scope="row" colspan="4">
						Btw{#if invoice.vat_treatment !== 'standard'}
							({invoice.vat_treatment?.replaceAll('_', ' ')}){/if}
					</th>
					<td class="number">{euro(invoice.vat_total)}</td>
				</tr>
				<tr class="strong">
					<th scope="row" colspan="4">Total</th>
					<td class="number">{euro(invoice.total)}</td>
				</tr>
			</tfoot>
		</table>
	</div>

	{#if editable}
		<form class="invoice-lines-add" method="POST" action="?/addLine">
			{#if parentId}<input type="hidden" name="id" value={parentId} />{/if}
			<div class="invoice-lines-wide">
				<CalmField label="Description" name="description" required />
			</div>
			<CalmField label="Quantity" name="quantity" value="1" inputmode="decimal" />
			<CalmField label="Price excl. btw (€)" name="unit_price" inputmode="decimal" required />
			<CalmSelectField
				label="Btw rate"
				name="vat_rate"
				options={vatRates}
				value={String(vatRate)}
			/>
			<div class="invoice-lines-wide"><OutlineButton>+ Line</OutlineButton></div>
		</form>

		{#if openRequests.length}
			<div class="invoice-lines-requests">
				<p class="label">Approved requests not billed yet</p>
				<ul>
					{#each openRequests as request (request.id)}
						<li>
							<span>{request.title} · {euro(request.price)}</span>
							<form method="POST" action="?/addRequestLine">
								<input type="hidden" name="request_id" value={request.id} />
								<OutlineButton>Add as line</OutlineButton>
							</form>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	{/if}
</CalmSection>

<style>
	.invoice-lines {
		inline-size: 100%;
		border-collapse: collapse;
		font-size: var(--font-size-small);
	}

	th,
	td {
		padding-block: var(--space-xs);
		padding-inline-end: var(--space-s);
		border-block-end: var(--line-quiet);
		text-align: start;
		font-variant-numeric: tabular-nums;
		vertical-align: middle;
	}

	thead th {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		text-transform: uppercase;
	}

	tfoot th {
		font-weight: 500;
		text-align: end;
	}

	.number {
		text-align: end;
	}

	.strong th,
	.strong td {
		border-block-end: var(--line);
		font-weight: 700;
	}

	.quiet {
		color: var(--color-text-calm);
	}

	.invoice-lines-add {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
		gap: var(--space-m) var(--space-s);
	}

	.invoice-lines-wide {
		grid-column: 1 / -1;
	}

	.label {
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
	}

	.invoice-lines-requests ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.invoice-lines-requests li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-xs);
		border-block-end: var(--line-quiet);
		font-size: var(--font-size-small);
	}
</style>
