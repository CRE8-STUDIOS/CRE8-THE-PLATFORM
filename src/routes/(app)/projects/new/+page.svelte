<script>
	import NewProjectFlow from '#lib/organisms/new-project/NewProjectFlow.svelte'
	import NewProjectDone from '#lib/organisms/new-project/NewProjectDone.svelte'

	const { data, form } = $props()
</script>

<svelte:head><title>New project · CRE8</title></svelte:head>

{#if form?.created}
	<NewProjectDone
		id={form.created.id}
		title={form.created.title}
		projectType={form.created.projectType}
		collabName={form.created.collabName}
		priceUndecided={form.created.priceUndecided}
	/>
{:else}
	<NewProjectFlow
		clients={data.clients}
		deadlines={data.deadlines}
		settings={data.settings}
		error={form?.message ?? null}
	/>
{/if}
