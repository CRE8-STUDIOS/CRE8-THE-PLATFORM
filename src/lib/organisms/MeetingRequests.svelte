<script>
	import ActionButton from '#lib/molecules/ActionButton.svelte'

	/**
	 * Meeting requests from clients that wait for an answer, oldest first.
	 * Accepting puts the meeting in the agenda.
	 * @type {{ requests: { id: string, when: string, who: string, message: string | null }[] }}
	 */
	const { requests } = $props()
</script>

{#if requests.length}
	<section class="meeting-requests" aria-labelledby="meeting-requests-heading">
		<h2 id="meeting-requests-heading">
			Meeting requests <span>{requests.length}</span>
		</h2>
		<ul>
			{#each requests as request (request.id)}
				<li>
					<span class="meeting-request-when">{request.when}</span>
					<span class="meeting-request-who">{request.who}</span>
					{#if request.message}<p class="meeting-request-message">{request.message}</p>{/if}
					<span class="meeting-request-answer">
						<ActionButton
							action="?/answerMeeting"
							label="Accept"
							variant="primary"
							fields={{ id: request.id, accept: true }}
						/>
						<ActionButton
							action="?/answerMeeting"
							label="Decline"
							variant="text"
							fields={{ id: request.id, accept: false }}
						/>
					</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.meeting-requests {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		max-inline-size: var(--agenda-max-width);
	}

	h2 {
		display: flex;
		align-items: baseline;
		gap: var(--space-xs);
		padding-block-end: var(--space-xs);
		border-block-end: var(--line-strong);
		font-size: var(--font-size-small);
		text-transform: uppercase;
	}

	h2 span {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding-block: var(--space-xs);
		border-block-end: var(--line-quiet);
	}

	.meeting-request-when {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.meeting-request-who {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.meeting-request-message {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		line-height: 1.5;
	}

	.meeting-request-answer {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		margin-block-start: var(--space-xs);
	}
</style>
