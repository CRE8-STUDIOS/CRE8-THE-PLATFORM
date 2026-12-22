<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import PageHeader from '#lib/molecules/PageHeader.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import InvoiceSettings from '#lib/organisms/InvoiceSettings.svelte'
	import InvoiceDetails from '#lib/organisms/InvoiceDetails.svelte'
	import InvoiceLines from '#lib/organisms/InvoiceLines.svelte'
	import InvoiceActions from '#lib/organisms/InvoiceActions.svelte'

	const { data, form } = $props()
	const { invoice, lines, project, clients, openRequests, timezone } = $derived(data)
	const isDraft = $derived(invoice.status === 'draft')
	const title = $derived(
		`Factuur ${invoice.invoice_number ?? '(draft)'}${invoice.credits_invoice_id ? ' · credit factuur' : ''}`
	)
</script>

<svelte:head><title>{title} · CRE8</title></svelte:head>

<div class="finance">
	<PageHeader {title} back={{ href: '/finance', text: 'Facturen' }}>
		{#snippet actions()}
			<OutlineButton href="/finance/invoices/{invoice.id}/pdf" download>
				{isDraft ? 'See it as PDF' : 'Download PDF'}
			</OutlineButton>
		{/snippet}
	</PageHeader>
	<FormNotice {form} />
	{#if isDraft}
		<InvoiceSettings {invoice} {clients} />
	{:else}
		<InvoiceDetails {invoice} {project} timeZone={timezone} />
	{/if}
	<InvoiceLines {lines} {invoice} editable={isDraft} {openRequests} />
	<InvoiceActions
		status={invoice.status ?? 'draft'}
		isCredit={Boolean(invoice.credits_invoice_id)}
	/>
</div>

<style>
	.finance {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-inline-size: 60rem;
	}
</style>
