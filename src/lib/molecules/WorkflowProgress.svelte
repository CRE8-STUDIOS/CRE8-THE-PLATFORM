<script>
	/**
	 * How far a project is, on one quiet line, with one block per step.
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
		<h2 id="workflow-progress-title">Progress <span>{percent}%</span></h2>
		<p>{done} of {total} steps · {tasks.done} of {tasks.total} tasks · {days}</p>
	</div>
	<div class="workflow-progress-bar" aria-hidden="true">
		{#each parts as part, index (index)}
			<span style:--part="{part}%"></span>
		{/each}
	</div>
</section>

<style>
	.workflow-progress {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.workflow-progress-top {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-xs);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	h2 {
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	h2 span {
		margin-inline-start: var(--space-xs);
		color: var(--color-text);
		font-size: var(--font-size-agenda-meta);
		letter-spacing: normal;
	}

	.workflow-progress-bar {
		display: flex;
		gap: var(--space-2xs);
	}

	.workflow-progress-bar span {
		flex: 1;
		block-size: var(--space-2xs);
		background: linear-gradient(
			90deg,
			var(--line-color) var(--part),
			var(--line-color-quiet) var(--part)
		);
	}
</style>
