<script>
	import { enhance } from '$app/forms'

	/**
	 * The steps of a project in order. A step links to the tab it belongs to,
	 * and can be ticked off or back on.
	 * @type {{
	 *   steps: {
	 *     id: string, label: string, typeLabel: string, status: string,
	 *     href: string | null, current: boolean, completed_at: string | null, step_type: string
	 *   }[],
	 *   editHref: string
	 * }}
	 */
	const { steps, editHref } = $props()
</script>

<section class="workflow-list" aria-labelledby="workflow-list-title">
	<div class="workflow-list-top">
		<h2 id="workflow-list-title">Workflow</h2>
		<a class="workflow-list-edit" href={editHref}>Edit workflow</a>
	</div>
	{#if steps.length}
		<ol>
			{#each steps as step (step.id)}
				<li class:quiet={!step.completed_at && !step.current}>
					<form
						method="POST"
						action="?/toggleStep"
						use:enhance={() =>
							({ update }) =>
								update({ reset: false })}
					>
						<input type="hidden" name="id" value={step.id} />
						<input type="hidden" name="done" value={step.completed_at ? '' : 'on'} />
						<button
							class={['workflow-list-dot', { done: step.completed_at, current: step.current }]}
							aria-label={step.completed_at
								? `Mark ${step.label} as not done`
								: `Mark ${step.label} as done`}
							disabled={step.step_type === 'board_tasks'}
						></button>
					</form>
					<div class="workflow-list-name">
						{#if step.href}
							<a href={step.href}>{step.label}</a>
						{:else}
							<span>{step.label}</span>
						{/if}
						<span class="workflow-list-type">{step.typeLabel}</span>
					</div>
					<span class="workflow-list-status">
						{step.status}{#if step.href}<span aria-hidden="true"> →</span>{/if}
					</span>
				</li>
			{/each}
		</ol>
	{:else}
		<p class="workflow-list-empty">
			No steps yet. <a href={editHref}>Add the steps</a> you follow for a project like this.
		</p>
	{/if}
</section>

<style>
	.workflow-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.workflow-list-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	h2 {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.workflow-list-edit {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-decoration: none;
		text-transform: uppercase;
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--space-m);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	li.quiet {
		color: var(--color-text-calm);
	}

	.workflow-list-dot {
		display: grid;
		place-items: center;
		inline-size: var(--size-touch);
		block-size: var(--size-touch);
		margin: calc(-1 * var(--space-xs));
		border: 0;
		background: transparent;
		cursor: pointer;
	}

	.workflow-list-dot::before {
		content: '';
		inline-size: 1rem;
		block-size: 1rem;
		border: var(--line-quiet);
		border-radius: 50%;
	}

	.workflow-list-dot.current::before {
		border: 0.25rem solid var(--line-color);
	}

	.workflow-list-dot.done::before {
		border-color: var(--line-color);
		background-color: var(--line-color);
	}

	.workflow-list-dot:disabled {
		cursor: default;
	}

	.workflow-list-name {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--space-2xs);
		min-inline-size: 0;
	}

	.workflow-list-name :is(a, span:first-child) {
		color: inherit;
		font-size: var(--font-size-body);
		font-weight: 700;
		text-decoration: none;
	}

	.workflow-list-name a:hover {
		text-decoration: underline;
	}

	.workflow-list-type,
	.workflow-list-status {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.workflow-list-type {
		letter-spacing: var(--letter-spacing-label);
	}

	.workflow-list-status {
		text-align: end;
	}

	.workflow-list-empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}
</style>
