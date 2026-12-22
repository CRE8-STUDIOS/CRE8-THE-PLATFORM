<script>
	import FinanceHeader from '#lib/organisms/FinanceHeader.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import AmountRow from '#lib/molecules/AmountRow.svelte'
	import { euro } from '#lib/utils/format.js'
	import { invoiceState } from '#lib/finance/helpers.js'

	const { data } = $props()
	const selected = $derived(data.selected)
</script>

<svelte:head><title>Contacts · CRE8</title></svelte:head>

<div class="finance">
	<FinanceHeader current="/finance/contacts" />

	{#if data.clients.length}
		<div class="contacts">
			<CalmSection id="contacts-list" heading="Clients">
				{#snippet aside()}<a href="/clients">Manage</a>{/snippet}
				<ul class="rows">
					{#each data.clients as client (client.id)}
						<li>
							<a
								href="?client={client.id}"
								aria-current={selected?.id === client.id ? 'true' : undefined}
							>
								<span class="row-title">{client.company || client.name}</span>
								{#if client.company}<span class="row-quiet">{client.name}</span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			</CalmSection>

			{#if selected}
				<CalmSection id="contacts-selected" heading={selected.company || selected.name}>
					{#snippet aside()}<a href="/clients/{selected.id}">Client page</a>{/snippet}
					<dl>
						<AmountRow label="Email">
							{#if selected.email}<a href="mailto:{selected.email}">{selected.email}</a>{:else}Not
								filled in{/if}
						</AmountRow>
						<AmountRow label="Phone">{selected.phone ?? 'Not filled in'}</AmountRow>
						<AmountRow label="Address">
							{[selected.address, selected.country].filter(Boolean).join(', ') || 'Not filled in'}
						</AmountRow>
						<AmountRow label="Btw number">{selected.btw_number ?? 'None'}</AmountRow>
						<AmountRow
							label="Open"
							note="Facturen sent and not paid yet"
							value={selected.open}
							strong
						/>
					</dl>

					{#if selected.invoices.length}
						<ul class="rows">
							{#each selected.invoices as invoice (invoice.id)}
								<li class="invoice">
									<a href="/finance/invoices/{invoice.id}">
										<span class="row-title">{invoice.invoice_number ?? 'Draft'}</span>
										<span class="row-quiet" class:overdue={invoice.is_overdue}>
											{invoiceState(invoice)}{#if invoice.credits_invoice_id}{' '}· credit factuur{/if}
										</span>
									</a>
									<span class="row-amount">{euro(invoice.total)}</span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="empty">No facturen for this client yet.</p>
					{/if}
				</CalmSection>
			{:else}
				<p class="empty">Choose a client to see their details and facturen.</p>
			{/if}
		</div>
	{:else}
		<p class="empty">
			No clients yet. Add one under <a href="/clients">Clients</a> and they show up here with their facturen.
		</p>
	{/if}
</div>

<style>
	.finance {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-inline-size: 60rem;
	}

	.contacts {
		display: grid;
		gap: var(--space-xl);
		align-items: start;
	}

	@media (width >= 48rem) {
		.contacts {
			grid-template-columns: minmax(14rem, 1fr) 2fr;
		}
	}

	dl {
		margin: 0;
	}

	.rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rows li {
		border-block-end: var(--line-quiet);
	}

	.rows a {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding-block: var(--space-s);
		color: var(--color-text);
		text-decoration: none;
	}

	.rows a:hover .row-title,
	.rows a[aria-current] .row-title {
		text-decoration: underline;
	}

	.rows a[aria-current] .row-title {
		font-weight: 800;
	}

	.invoice {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.row-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.row-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.overdue {
		color: var(--color-error);
	}

	.row-amount {
		font-size: var(--font-size-small);
		font-variant-numeric: tabular-nums;
	}

	.empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}
</style>
