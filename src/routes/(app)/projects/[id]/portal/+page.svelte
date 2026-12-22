<script>
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import PortalAccess from '#lib/organisms/PortalAccess.svelte'

	const { data, form } = $props()
	const { access, signupLink, mails, project, timezone } = $derived(data)
</script>

<FormNotice {form} />
<PortalAccess
	{access}
	{signupLink}
	{mails}
	clientEmail={project.clients?.email ?? ''}
	timeZone={timezone}
/>
