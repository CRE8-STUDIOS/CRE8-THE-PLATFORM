<script>
	import FinanceHeader from '#lib/organisms/FinanceHeader.svelte'
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import InvoiceList from '#lib/organisms/InvoiceList.svelte'
	import NewInvoiceForm from '#lib/organisms/NewInvoiceForm.svelte'

	const { data, form } = $props()
	const { projectId, invoices, clients, projects } = $derived(data)
</script>

<svelte:head><title>Facturen · CRE8</title></svelte:head>

<div class="finance">
	<FinanceHeader
		current="/finance"
		back={projectId ? { href: `/projects/${projectId}`, text: 'the project' } : undefined}
	>
		{#snippet actions()}
			<OutlineButton href="#new-factuur" strong>+ New factuur</OutlineButton>
		{/snippet}
	</FinanceHeader>

	<div data-tour="invoices"><InvoiceList {invoices} /></div>

	{#if !projectId}
		<CalmSection id="finance-more" heading="Costs and tax">
			<ul class="more">
				<li data-tour="costs">
					<a href="/finance/expenses">
						<span class="more-title">Expenses</span>
						<span class="more-line">
							Receipts and incoming facturen. Their btw counts for your aangifte.
						</span>
					</a>
				</li>
				<li data-tour="tax">
					<a href="/finance/tax">
						<span class="more-title">Tax</span>
						<span class="more-line">Your btw return per quarter and what to set aside.</span>
					</a>
				</li>
			</ul>
		</CalmSection>
	{/if}

	<NewInvoiceForm id="new-factuur" {clients} {projects} {projectId} {form} />
</div>

<style>
	.finance {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-inline-size: 60rem;
	}

	.more {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.more a {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
		color: var(--color-text);
		text-decoration: none;
	}

	.more a:hover .more-title {
		text-decoration: underline;
	}

	.more-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.more-line {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
