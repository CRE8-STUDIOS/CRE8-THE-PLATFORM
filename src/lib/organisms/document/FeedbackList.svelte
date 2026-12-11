<script>
	import { enhance } from '$app/forms'
	import Mascot from '#lib/atoms/Mascot.svelte'

	/**
	 * What the client said about the briefing, next to the debriefing you write.
	 * "Use in debriefing" jumps to that part and marks the comment as used.
	 * @type {{
	 *   client: string,
	 *   comments: { id: string, section: string, sectionTitle: string, body: string, when: string, used: boolean }[],
	 *   onuse: (section: string) => void,
	 *   requestMade?: boolean,
	 *   projectId: string
	 * }}
	 */
	const { client, comments, onuse, requestMade = false, projectId } = $props()
</script>

<section class="feedback-list" aria-labelledby="feedback-list-title">
	<h2 id="feedback-list-title">Feedback from {client} on the briefing</h2>
	{#each comments as comment (comment.id)}
		<article class={['feedback-list-card', { used: comment.used }]}>
			<span class="feedback-list-section">{comment.sectionTitle}</span>
			<p>"{comment.body}"</p>
			<div class="feedback-list-bottom">
				<span>{comment.when}</span>
				{#if comment.used}
					<span>✓ Used</span>
				{:else}
					<form
						method="POST"
						action="?/useComment"
						use:enhance={() => {
							onuse(comment.section)
							return ({ update }) => update({ reset: false })
						}}
					>
						<input type="hidden" name="id" value={comment.id} />
						<button>Use in debriefing →</button>
					</form>
				{/if}
			</div>
			<form class="feedback-list-request" method="POST" action="?/makeRequest" use:enhance>
				<input type="hidden" name="id" value={comment.id} />
				<button>Outside the deal? Make it a request</button>
			</form>
		</article>
	{:else}
		<p class="feedback-list-empty">
			No comments on the briefing. Everything was clear, or the feedback came by phone.
		</p>
	{/each}
	{#if requestMade}
		<div class="feedback-list-tip" role="status">
			<span aria-hidden="true"><Mascot size="2.25rem" animate={false} /></span>
			<p>
				Request made as a draft. <a href="/projects/{projectId}/requests">Add the price</a> and send it.
			</p>
		</div>
	{/if}
</section>

<style>
	.feedback-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	h2 {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.feedback-list-card {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-s);
		border: var(--line);
		border-radius: var(--radius-item);
	}

	.feedback-list-card.used {
		border: var(--line-quiet);
		color: var(--color-text-calm);
	}

	.feedback-list-section {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		text-transform: uppercase;
	}

	p {
		font-size: var(--font-size-small);
		line-height: 1.5;
	}

	.feedback-list-bottom {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
	}

	button {
		min-block-size: 2rem;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-text);
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		cursor: pointer;
	}

	.feedback-list-request button {
		color: var(--color-text-calm);
		font-weight: 400;
		text-decoration: underline;
	}

	.feedback-list-empty {
		padding: var(--space-s);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
	}

	.feedback-list-tip {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}
</style>
