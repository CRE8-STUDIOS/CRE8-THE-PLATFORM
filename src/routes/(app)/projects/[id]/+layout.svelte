<script>
	import { page } from '$app/state'
	import ProjectHeader from '#lib/organisms/ProjectHeader.svelte'
	import AutoClockIn from '#lib/molecules/AutoClockIn.svelte'
	import ProjectTabs from '#lib/molecules/ProjectTabs.svelte'
	import HelpBubble from '#lib/molecules/HelpBubble.svelte'

	const { data, children } = $props()
	const { project, projectTabs, projectWho, projectDeadline, profile, clock } = $derived(data)
	/** The pages of the new project design are calm lists, the older ones stay cards */
	const calm = $derived(Boolean(page.data.calm))
</script>

<div class="project-page" style:--mascot-color={project.color ?? undefined}>
	<ProjectHeader
		{project}
		who={projectWho}
		deadline={projectDeadline}
		{clock}
		saved={Boolean(page.form?.success)}
		current={page.url.pathname}
	/>
	<ProjectTabs tabs={projectTabs} current={page.url.pathname}>
		{#snippet help(text)}<HelpBubble {text} label="What is this tab for?" />{/snippet}
	</ProjectTabs>
</div>

{#if project.status !== 'archived' && profile?.clock_in_mode === 'auto'}
	<AutoClockIn
		projectId={project.id}
		running={clock?.project_id === project.id}
		redirectTo={page.url.pathname}
	/>
{/if}

<div
	class={['project-content', { 'card-grid': !calm, calm }]}
	style:--mascot-color={project.color ?? undefined}
>
	{@render children()}
</div>

<style>
	.project-page {
		display: flex;
		flex-direction: column;
		gap: var(--space-l);
	}

	.project-content {
		--grid-min: var(--size-grid-xl);
	}

	.calm {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-inline-size: 60rem;
	}
</style>
