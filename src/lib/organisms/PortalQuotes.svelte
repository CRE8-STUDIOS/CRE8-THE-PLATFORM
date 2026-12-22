<script>
	import Heading from '#lib/atoms/Heading.svelte'
	import Button from '#lib/atoms/Button.svelte'
	import Input from '#lib/atoms/Input.svelte'
	import Money from '#lib/atoms/Money.svelte'
	import StatusLabel from '#lib/atoms/StatusLabel.svelte'
	import SignatureField from '#lib/molecules/SignatureField.svelte'
	import TextareaField from '#lib/molecules/TextareaField.svelte'

	/**
	 * The quotes of a project. The client signs the one that waits for an answer.
	 * @type {{
	 *   projectId: string,
	 *   quotes: { id: string, quote_number: string | null, status: string, intro: string | null, valid_until: string | null, expired: boolean, amount_excl_vat: number | null, vat_total: number, total: number,
	 *     lines: { id: string, description: string, quantity: number, unit_price: number }[] }[]
	 * }}
	 */
	const { projectId, quotes } = $props()
</script>

{#if quotes.length}
	<section
		class="portal-quotes card rough-edge span-full"
		class:card-highlight={quotes.some((quote) => quote.status === 'sent' && !quote.expired)}
	>
		<Heading>Quote</Heading>
		{#each quotes as quote (quote.id)}
			<article class="portal-quote">
				<Heading level={3}>Quote {quote.quote_number}</Heading>
				<p>
					<StatusLabel
						status={quote.status === 'sent'
							? quote.expired
								? 'no longer valid'
								: 'waiting for your answer'
							: quote.status}
					/>
					{#if quote.valid_until && quote.status === 'sent'}valid until {quote.valid_until}{/if}
				</p>
				{#if quote.intro}<p class="portal-quote-intro">{quote.intro}</p>{/if}
				<ul>
					{#each quote.lines as line (line.id)}
						<li>
							<span>{line.description}</span>
							<span>{line.quantity} × <Money value={line.unit_price} /></span>
						</li>
					{/each}
				</ul>
				<p>
					Excl. btw <Money value={quote.amount_excl_vat} />, btw <Money value={quote.vat_total} />,
					<strong>total <Money value={quote.total} /></strong>
				</p>
				<a
					class="button button-secondary"
					href="/portal/{projectId}/quotes/{quote.id}/pdf"
					download
				>
					Download PDF
				</a>
				{#if quote.status === 'sent' && !quote.expired}
					<form class="portal-quote-sign" method="POST" action="?/acceptQuote">
						<Input type="hidden" name="quote_id" value={quote.id} />
						<SignatureField label="Draw your signature to accept" />
						<Button variant="primary">Accept and sign</Button>
					</form>
					<details>
						<summary>Not right yet?</summary>
						<form class="portal-quote-sign" method="POST" action="?/declineQuote">
							<Input type="hidden" name="quote_id" value={quote.id} />
							<TextareaField label="What should change? (optional)" name="note" rows={3} />
							<Button>Decline this quote</Button>
						</form>
					</details>
				{:else if quote.expired && quote.status === 'sent'}
					<p>This quote is no longer valid. Ask for a new one.</p>
				{/if}
			</article>
		{/each}
	</section>
{/if}

<style>
	.portal-quote {
		display: grid;
		gap: var(--space-s);
		justify-items: start;
	}

	.portal-quote-intro {
		max-inline-size: var(--size-narrow);
		white-space: pre-wrap;
	}

	ul {
		inline-size: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--space-xs) var(--space-s);
		padding-block: var(--space-xs);
		border-block-end: var(--line-quiet);
	}

	.portal-quote-sign {
		display: grid;
		gap: var(--space-s);
		justify-items: start;
	}

	summary {
		min-block-size: var(--size-touch);
		align-content: center;
		cursor: pointer;
	}
</style>
