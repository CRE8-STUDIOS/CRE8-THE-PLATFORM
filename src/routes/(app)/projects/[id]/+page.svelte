<script>
	import WorkflowProgress from '#lib/molecules/WorkflowProgress.svelte'
	import NextStep from '#lib/molecules/NextStep.svelte'
	import UndoToast from '#lib/molecules/UndoToast.svelte'
	import WorkflowList from '#lib/organisms/project/WorkflowList.svelte'
	import WorkflowEditor from '#lib/organisms/project/WorkflowEditor.svelte'
	import ProjectForm from '#lib/organisms/ProjectForm.svelte'
	import StatusForm from '#lib/organisms/StatusForm.svelte'
	import ArchiveOrDelete from '#lib/organisms/ArchiveOrDelete.svelte'

	const { data, form } = $props()
	const base = $derived(`/projects/${data.project.id}`)
</script>

<svelte:head><title>{data.project.title} · CRE8</title></svelte:head>

<div class="overview-start">
	<WorkflowProgress
		percent={data.progress.percent}
		parts={data.progress.parts}
		done={data.progress.done}
		total={data.progress.total}
		tasks={data.tasks}
		daysLeft={data.daysLeft}
	/>

	<NextStep kicker={data.message.kicker} text={data.message.text} action={data.message.action} />
</div>

{#if data.editing}
	<WorkflowEditor
		steps={data.steps}
		types={data.stepTypes}
		doneHref={base}
		defaultSaved={Boolean(form?.defaultSaved)}
	/>
{:else}
	<WorkflowList steps={data.steps} editHref="{base}?edit" />
{/if}

{#if form?.message}<p class="overview-error" role="alert">{form.message}</p>{/if}

{#if data.project.description}
	<p class="overview-description">{data.project.description}</p>
{/if}

<details class="overview-details">
	<summary>Project details, status and delete</summary>
	<div class="card-grid">
		<ProjectForm
			title="Details"
			action="?/update"
			submitLabel="Save"
			project={data.project}
			clients={data.clients}
			{form}
		/>
		<StatusForm status={data.project.status} options={data.statusOptions} />
		<ArchiveOrDelete
			what="project"
			note="Only draft projects without a signed contract or sent invoice can be deleted. Otherwise, set the status to archived."
		/>
	</div>
</details>

{#if form?.removed}
	{#key form.removed}
		<UndoToast
			text={`"${form.removed.label}" removed`}
			action="?/restoreStep"
			fields={{
				label: form.removed.label,
				step_type: form.removed.step_type,
				position: form.removed.position,
				completed_at: form.removed.completed_at
			}}
		/>
	{/key}
{/if}

<style>
	/* The progress line belongs to the next step, so they sit closer together */
	.overview-start {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
	}

	.overview-description {
		max-inline-size: 40rem;
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
		line-height: 1.6;
	}

	.overview-error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.overview-details summary {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
		text-transform: uppercase;
		cursor: pointer;
	}

	.overview-details[open] summary {
		margin-block-end: var(--space-m);
		color: var(--color-text);
	}
</style>
