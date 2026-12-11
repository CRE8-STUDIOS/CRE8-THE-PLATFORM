<script>
	import { untrack } from 'svelte'
	import Heading from '#lib/atoms/Heading.svelte'
	import ProjectCard from '#lib/molecules/ProjectCard.svelte'
	import StatusFilter from '#lib/molecules/StatusFilter.svelte'

	/**
	 * @typedef {{
	 *   id: string,
	 *   title: string,
	 *   status: string,
	 *   color: string | null,
	 *   who: string,
	 *   due: string | null,
	 *   progress: { done: number, total: number },
	 *   search: string
	 * }} ListedProject
	 */

	/**
	 * @type {{
	 *   projects: ListedProject[],
	 *   status: string | null,
	 *   counts: Record<string, number>,
	 *   query: string
	 * }}
	 */
	const { projects, status, counts, query } = $props()

	const STATUSES = ['all', 'draft', 'active', 'done', 'archived']
	const filters = $derived(
		STATUSES.map((value) => ({
			href: value === 'all' ? '/projects' : `/projects?status=${value}`,
			text: value,
			count: counts[value] ?? 0,
			current: (status ?? 'all') === value
		}))
	)

	let search = $state(untrack(() => query))
	const term = $derived(search.trim().toLowerCase())
	const shown = $derived(
		term ? projects.filter((project) => project.search.includes(term)) : projects
	)
</script>

<section class="project-list">
	<div class="visually-hidden"><Heading>Your projects</Heading></div>
	<div class="project-list-tools">
		<form method="GET" role="search">
			{#if status}<input type="hidden" name="status" value={status} />{/if}
			<label class="visually-hidden" for="project-search">Search projects and clients</label>
			<input
				id="project-search"
				type="search"
				name="q"
				placeholder="Search projects or clients"
				autocomplete="off"
				bind:value={search}
			/>
		</form>
		<StatusFilter label="Show" options={filters} />
	</div>

	<ul class="project-list-grid">
		{#each shown as project (project.id)}
			<li>
				<ProjectCard
					href="/projects/{project.id}"
					title={project.title}
					status={project.status}
					color={project.color}
					who={project.who}
					progress={project.progress}
					due={project.due}
				/>
			</li>
		{/each}
		{#if !term}
			<li>
				<a class="project-list-new" href="/projects/new">
					<span aria-hidden="true">+</span>
					Start a new project
				</a>
			</li>
		{/if}
	</ul>
	{#if term && !shown.length}
		<p class="project-list-empty">Nothing matches "{search.trim()}".</p>
	{/if}
</section>

<style>
	.project-list {
		display: grid;
		gap: var(--space-m);
	}

	.project-list-tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
	}

	.project-list-tools form {
		flex: 0 1 20rem;
	}

	.project-list-tools input {
		min-block-size: var(--size-touch);
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	.project-list-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--size-grid-l)), 1fr));
		gap: var(--space-m);
		align-items: stretch;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.project-list-new {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--space-xs);
		block-size: 100%;
		min-block-size: 11rem;
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
		font-weight: 700;
		text-decoration: none;
	}

	.project-list-new span {
		font-size: 1.75rem;
		font-weight: 300;
	}

	.project-list-new:hover {
		color: var(--color-text);
	}

	.project-list-empty {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
