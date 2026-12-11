<script>
	/**
	 * How far a project is: a big percentage and one block per step.
	 * A block fills for a done step, half for the current one, and the
	 * board step fills with the share of done tasks.
	 * @type {{
	 *   percent: number,
	 *   parts: number[],
	 *   done: number,
	 *   total: number,
	 *   tasks: { done: number, total: number },
	 *   daysLeft: number | null
	 * }}
	 */
	const { percent, parts, done, total, tasks, daysLeft } = $props()

	const days = $derived(
		daysLeft === null
			? 'no deadline'
			: daysLeft < 0
				? `${-daysLeft} ${daysLeft === -1 ? 'day' : 'days'} past the deadline`
				: daysLeft === 0
					? 'due today'
					: `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`
	)
</script>

<section class="workflow-progress" aria-labelledby="workflow-progress-title">
	<div class="workflow-progress-top">
		<h2 id="workflow-progress-title">Progress</h2>
		<p>{done} of {total} steps · {tasks.done} of {tasks.total} tasks · {days}</p>
	</div>
	<p class="workflow-progress-percent">{percent}%</p>
	<div class="workflow-progress-bar" aria-hidden="true">
		{#each parts as part, index (index)}
			<span class:started={part > 0} style:--part="{part}%"></span>
		{/each}
	</div>
</section>

<style>
	.workflow-progress {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	.workflow-progress-top {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-xs);
	}

	h2 {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.workflow-progress-top p {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.workflow-progress-percent {
		font-size: clamp(2.5rem, 2rem + 2.5vw, 3.5rem);
		font-weight: 800;
		line-height: 1;
	}

	.workflow-progress-bar {
		display: flex;
		gap: 0.375rem;
	}

	.workflow-progress-bar span {
		flex: 1;
		block-size: 0.75rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: linear-gradient(90deg, var(--line-color) var(--part), transparent var(--part));
	}

	.workflow-progress-bar span.started {
		border: var(--line);
	}
</style>
