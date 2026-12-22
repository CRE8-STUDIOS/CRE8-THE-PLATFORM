<script>
	import FinanceHeader from '#lib/organisms/FinanceHeader.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import ExpenseForm from '#lib/organisms/ExpenseForm.svelte'
	import ExpenseList from '#lib/organisms/ExpenseList.svelte'

	const { data, form } = $props()
	const { expenses, projects } = $derived(data)
</script>

<svelte:head><title>Expenses · CRE8</title></svelte:head>

<div class="finance">
	<FinanceHeader current="/finance/expenses" />
	<FormNotice {form} />
	<ExpenseList {expenses} />
	<ExpenseForm {projects} />
</div>

<style>
	.finance {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-inline-size: 60rem;
	}
</style>
