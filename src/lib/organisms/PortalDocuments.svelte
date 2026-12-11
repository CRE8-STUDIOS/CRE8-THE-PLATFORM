<script>
	import Heading from '#lib/atoms/Heading.svelte'

	/**
	 * The briefing and debriefing in the client portal, with what the client
	 * should do next.
	 * @type {{
	 *   projectId: string,
	 *   documents: { kind: string, status: string, version: number }[]
	 * }}
	 */
	const { projectId, documents } = $props()

	/** What the status means for the client */
	const TODO = /** @type {Record<string, Record<string, string>>} */ ({
		briefing: {
			sent: 'Waiting for your feedback',
			feedback: 'Feedback sent, thank you',
			approved: 'Approved',
			changes_requested: 'Changes asked'
		},
		debriefing: {
			sent: 'Waiting for your approval',
			feedback: 'Feedback sent',
			approved: 'Approved',
			changes_requested: 'Changes asked, a new version follows'
		}
	})
</script>

{#if documents.length}
	<section
		class="portal-documents card rough-edge span-full"
		class:card-highlight={documents.some((doc) => doc.status === 'sent')}
	>
		<Heading>Documents</Heading>
		<ul>
			{#each documents as doc (doc.kind)}
				<li>
					<div>
						<p class="portal-documents-name">
							{doc.kind === 'briefing' ? 'Briefing' : 'Debriefing'}
						</p>
						<p class="text-small text-muted">
							{TODO[doc.kind]?.[doc.status] ?? doc.status} · version {doc.version}
						</p>
					</div>
					<a
						class="button {doc.status === 'sent' ? 'button-primary' : 'button-secondary'}"
						href="/portal/{projectId}/documents/{doc.kind}"
					>
						{doc.status === 'sent'
							? doc.kind === 'briefing'
								? 'Read and comment'
								: 'Read and approve'
							: 'Open'}
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	li:last-child {
		border-block-end: 0;
	}

	.portal-documents-name {
		font-weight: 700;
	}
</style>
