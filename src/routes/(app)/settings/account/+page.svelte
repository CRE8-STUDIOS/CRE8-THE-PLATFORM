<script>
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import DeleteAccount from '#lib/organisms/DeleteAccount.svelte'

	const { form } = $props()
</script>

<FormNotice {form} />
<DeleteAccount kind="freelancer" open={Boolean(form)} />
<p><a href="/privacy">Privacy</a> and <a href="/terms">terms</a></p>
