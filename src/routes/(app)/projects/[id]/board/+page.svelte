<script>
	import { enhance } from '$app/forms'
	import BoardColumn from '#lib/organisms/BoardColumn.svelte'

	const { data, form } = $props()
	const empty = $derived(data.columns.every((column) => column.cards.length === 0))
</script>

<svelte:head><title>Board · {data.project.title} · CRE8</title></svelte:head>

<section class="project-board" aria-labelledby="project-board-title">
	<h2 id="project-board-title" class="visually-hidden">Project board</h2>
	<form class="project-board-add" method="POST" action="?/addTask" use:enhance>
		<label class="visually-hidden" for="task-title">New task</label>
		<input id="task-title" name="title" placeholder="New task, e.g. Homepage layout" required />
		<label class="visually-hidden" for="task-date">Date, optional</label>
		<input id="task-date" type="date" name="due_date" />
		<button>+ Task</button>
	</form>
	{#if form?.message}<p class="project-board-error" role="alert">{form.message}</p>{/if}
	{#if form?.moved}<p class="project-board-note" role="status">{form.success}</p>{/if}
	<p class="project-board-note">
		{empty
			? 'Add your first task. Give it a date and it shows up in your agenda.'
			: 'Tasks with a date land in your agenda. Cards in review are visible to your client in the portal.'}
	</p>
	<div class="project-board-columns">
		{#each data.columns as column (column.heading)}
			<BoardColumn {...column} moveAction="?/move" />
		{/each}
	</div>
</section>

<style>
	.project-board {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
	}

	.project-board-add {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
	}

	.project-board-add input {
		flex: 1 1 14rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	.project-board-add input[type='date'] {
		flex: 0 1 11rem;
	}

	.project-board-add button {
		min-block-size: var(--size-touch);
		padding-inline: 1.25rem;
		border: var(--line-strong);
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
		cursor: pointer;
	}

	.project-board-note {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.project-board-error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.project-board-columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		gap: var(--space-m);
	}
</style>
