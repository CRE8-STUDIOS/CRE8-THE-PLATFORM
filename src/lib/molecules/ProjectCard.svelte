<script>
	import StatusLabel from '#lib/atoms/StatusLabel.svelte'
	import ProgressLine from '#lib/molecules/ProgressLine.svelte'

	/**
	 * One project as a card. The whole card is the link.
	 * Colour, who it is for, task progress and the deadline are optional,
	 * so other lists can keep using the short version with meta.
	 * @type {{
	 *   href: string,
	 *   title: string,
	 *   status?: string,
	 *   meta?: (string | null | undefined)[],
	 *   color?: string | null,
	 *   who?: string | null,
	 *   progress?: { done: number, total: number } | null,
	 *   due?: string | null
	 * }}
	 */
	const {
		href,
		title,
		status,
		meta = [],
		color = null,
		who = null,
		progress = null,
		due = null
	} = $props()
	const details = $derived(meta.filter(Boolean))
</script>

<article class="project-card card rough-edge" class:calm={who !== null || progress !== null}>
	<div class="project-card-top">
		<h3 class="project-card-title">
			{#if color}<span class="project-card-dot" style:background-color={color} aria-hidden="true"
				></span>{/if}
			<a {href}>{title}</a>
		</h3>
		{#if status}<StatusLabel {status} />{/if}
	</div>
	{#if who}<p class="project-card-who">{who}</p>{/if}
	{#if details.length}
		<p class="text-small text-muted">{details.join(' · ')}</p>
	{/if}
	{#if progress || due}
		<div class="project-card-bottom">
			{#if progress && progress.total > 0}
				<ProgressLine done={progress.done} total={progress.total} />
			{:else if progress}
				<span class="project-card-quiet">No tasks yet</span>
			{/if}
			{#if due}<span class="project-card-quiet">{due}</span>{/if}
		</div>
	{/if}
</article>

<style>
	.project-card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		block-size: 100%;
	}

	.project-card.calm {
		min-block-size: 11rem;
		border: var(--line);
		border-radius: var(--radius-item);
		background: transparent;
		box-shadow: none;
		filter: none;
	}

	.project-card-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-xs);
	}

	.project-card-title {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-card-title);
	}

	.project-card-dot {
		flex: none;
		inline-size: 0.75rem;
		block-size: 0.75rem;
		border-radius: 50%;
	}

	.project-card-title a {
		text-decoration: none;
	}

	.project-card-title a::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.project-card:hover .project-card-title a {
		text-decoration-line: underline;
	}

	.project-card:focus-within {
		outline: var(--focus-outline);
		outline-offset: var(--focus-offset);
	}

	.project-card-who,
	.project-card-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.project-card-bottom {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		margin-block-start: auto;
	}
</style>
