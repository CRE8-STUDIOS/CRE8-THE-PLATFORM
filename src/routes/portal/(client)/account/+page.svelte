<script>
	import PageHeader from '#lib/molecules/PageHeader.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import AccountForm from '#lib/organisms/AccountForm.svelte'
	import DeleteAccount from '#lib/organisms/DeleteAccount.svelte'

	const { data, form } = $props()
	const { account } = $derived(data)
</script>

<PageHeader title="My account" />
<FormNotice {form} />
{#if account}<AccountForm {account} />{/if}
<DeleteAccount kind="client" open={Boolean(form && 'deleting' in form)} />
<p><a href="/privacy">Privacy</a> and <a href="/terms">terms</a></p>
