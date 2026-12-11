<script>
	import PageHeader from '#lib/molecules/PageHeader.svelte'
	import ProjectList from '#lib/organisms/ProjectList.svelte'

	const { data } = $props()
	const { projects, status, counts, query } = $derived(data)
</script>

<svelte:head><title>Projects · CRE8</title></svelte:head>

<PageHeader title="Projects">
	{#snippet actions()}
		<a class="button button-primary" href="/projects/new">+ New project</a>
	{/snippet}
</PageHeader>
<div data-tour="list"><ProjectList {projects} {status} {counts} {query} /></div>
