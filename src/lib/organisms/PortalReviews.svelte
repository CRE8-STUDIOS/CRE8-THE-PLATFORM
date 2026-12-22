<script>
	import Heading from '#lib/atoms/Heading.svelte'
	import Button from '#lib/atoms/Button.svelte'
	import Input from '#lib/atoms/Input.svelte'
	import StatusLabel from '#lib/atoms/StatusLabel.svelte'
	import TextareaField from '#lib/molecules/TextareaField.svelte'

	/**
	 * Work from the project board that is in review: the client approves it or
	 * says what should change.
	 * @type {{ reviews: { id: string, title: string, client_review_status: string, client_feedback: string | null }[] }}
	 */
	const { reviews } = $props()

	const LABELS = /** @type {Record<string, string>} */ ({
		waiting: 'waiting for you',
		approved: 'approved',
		changes_requested: 'changes asked'
	})
</script>

{#if reviews.length}
	<section
		class="portal-reviews card rough-edge span-full"
		class:card-highlight={reviews.some((item) => item.client_review_status === 'waiting')}
	>
		<Heading>To review</Heading>
		{#each reviews as item (item.id)}
			<article>
				<Heading level={3}>{item.title}</Heading>
				<p>
					<StatusLabel status={LABELS[item.client_review_status] ?? item.client_review_status} />
				</p>
				{#if item.client_review_status === 'waiting'}
					<form method="POST" action="?/review">
						<Input type="hidden" name="item_id" value={item.id} />
						<Input type="hidden" name="title" value={item.title} />
						<TextareaField
							label="What should change? (only if it is not right yet)"
							name="feedback"
							id="feedback-{item.id}"
							rows={3}
						/>
						<div class="button-group">
							<Button variant="primary" name="answer" value="approve">Approve</Button>
							<Button name="answer" value="changes">Ask for changes</Button>
						</div>
					</form>
				{:else if item.client_feedback}
					<p>You asked: {item.client_feedback}</p>
				{/if}
			</article>
		{/each}
	</section>
{/if}

<style>
	form {
		display: grid;
		gap: var(--space-s);
	}
</style>
