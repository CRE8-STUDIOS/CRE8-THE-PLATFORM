<script>
	import PageHeader from '#lib/molecules/PageHeader.svelte'
	import Card from '#lib/molecules/Card.svelte'
	import DateTime from '#lib/atoms/DateTime.svelte'

	const { data } = $props()
</script>

<svelte:head><title>Tools · CRE8</title></svelte:head>

<PageHeader title="Tools" intro="Moodboards and notes, loose or for a project" />

<ul class="card-grid tool-grid">
	{#each data.tools as { name, line, count, href } (name)}
		<li class="tool-card card rough-edge">
			<p class="card-title"><a class="tool-link" {href}>{name}</a></p>
			<p>{line}</p>
			<p class="text-muted">{count}</p>
		</li>
	{/each}
</ul>

<Card title="Recent">
	<ul class="card-list">
		{#each data.recent as { id, title, kind, project, edited, href } (id)}
			<li>
				<a class="recent-title" {href}>{title}</a>
				<span class="text-muted">{[kind, project].filter(Boolean).join(', ')}</span>
				<span class="list-end text-small text-muted"><DateTime value={edited} /></span>
			</li>
		{:else}
			<li>Nothing yet. Your moodboards and notes show up here.</li>
		{/each}
	</ul>
</Card>

<style>
	.tool-grid {
		--grid-min: var(--size-grid-m);
		padding: 0;
		list-style: none;
	}

	.tool-card {
		position: relative;
	}

	.tool-link {
		text-decoration: none;
	}

	.tool-link::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.tool-card:hover .tool-link {
		text-decoration-line: underline;
	}

	.tool-card:focus-within {
		outline: var(--focus-outline);
		outline-offset: var(--focus-offset);
	}

	.recent-title {
		font-family: var(--font-family-display);
		font-size: var(--font-size-label);
		letter-spacing: var(--letter-spacing-display);
		text-transform: uppercase;
	}
</style>
