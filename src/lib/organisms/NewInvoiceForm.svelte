<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import CalmSelectField from '#lib/molecules/CalmSelectField.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'

	/** @type {{ clients: { value: string, label: string }[], projects: { value: string, label: string }[], projectId: string | null, form: { message?: string } | null | undefined, id?: string }} */
	const { clients, projects, projectId, form, id = 'new-factuur' } = $props()
</script>

<CalmSection {id} heading="New factuur">
	<FormNotice {form} />
	<form class="new-invoice-form" method="POST" action="?/createInvoice">
		<CalmSelectField
			label="Project"
			name="project_id"
			options={projects}
			value={projectId}
			empty="No project"
			optional
		/>
		<CalmSelectField
			label="Client"
			name="client_id"
			options={clients}
			empty="Take the client from the project"
		/>
		<OutlineButton strong>Create draft factuur</OutlineButton>
	</form>
</CalmSection>

<style>
	.new-invoice-form {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		align-items: end;
		gap: var(--space-s);
	}
</style>
