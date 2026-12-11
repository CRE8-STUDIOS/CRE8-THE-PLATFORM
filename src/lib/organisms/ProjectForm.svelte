<script>
	import Heading from '#lib/atoms/Heading.svelte'
	import Button from '#lib/atoms/Button.svelte'
	import TextField from '#lib/molecules/TextField.svelte'
	import SelectField from '#lib/molecules/SelectField.svelte'
	import TextareaField from '#lib/molecules/TextareaField.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'

	/**
	 * @type {{
	 *   title: string, action: string, submitLabel: string,
	 *   clients: { value: string, label: string }[],
	 *   clientId?: string | null,
	 *   project?: { title: string, description?: string | null, project_type?: string, client_id: string | null, price_type: string, price: number | null, start_date: string | null, deadline: string | null, color: string | null },
	 *   form: { message?: string, success?: string } | null | undefined,
	 *   id?: string
	 * }}
	 */
	const { title, action, submitLabel, clients, clientId, project, form, id } = $props()

	const priceTypes = [
		{ value: 'fixed', label: 'Fixed price' },
		{ value: 'hourly', label: 'Hourly' },
		{ value: 'undecided', label: 'Not decided yet' }
	]
</script>

<section class="project-form card rough-edge" {id}>
	<Heading>{title}</Heading>
	<FormNotice {form} />
	<form method="POST" {action}>
		<TextField label="Name" name="title" value={project?.title ?? ''} required />
		<TextareaField
			label="Description"
			name="description"
			rows={3}
			maxlength={240}
			value={project?.description ?? ''}
		/>
		{#if (project?.project_type ?? 'client') === 'client'}
			<SelectField
				label="Client"
				name="client_id"
				options={clients}
				value={project?.client_id ?? clientId}
				empty="No client yet"
				hint="New client? Add them under Clients."
			/>
			<SelectField
				label="Price type"
				name="price_type"
				options={priceTypes}
				value={project?.price_type ?? 'fixed'}
			/>
			<TextField
				label="Price or hourly rate (€)"
				name="price"
				inputmode="decimal"
				value={project?.price ?? ''}
			/>
		{/if}
		<TextField label="Start date" name="start_date" type="date" value={project?.start_date ?? ''} />
		<TextField label="Deadline" name="deadline" type="date" value={project?.deadline ?? ''} />
		<TextField label="Colour" name="color" type="color" value={project?.color ?? '#888888'} />
		<Button variant="primary">{submitLabel}</Button>
	</form>
</section>
