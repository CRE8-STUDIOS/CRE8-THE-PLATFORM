<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import DateTime from '#lib/atoms/DateTime.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import CalmField from '#lib/molecules/CalmField.svelte'
	import CalmTextareaField from '#lib/molecules/CalmTextareaField.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import AmountRow from '#lib/molecules/AmountRow.svelte'
	import InvoiceLines from '#lib/organisms/InvoiceLines.svelte'

	const { data, form } = $props()
	const { quote, lines, project, timezone } = $derived(data)
	const isDraft = $derived(quote?.status === 'draft')
	const client = $derived(project.clients?.name ?? 'your client')
	const state = $derived(
		!quote
			? ''
			: quote.status === 'draft'
				? 'Draft, not sent yet'
				: quote.status === 'accepted'
					? 'Accepted'
					: quote.status === 'declined'
						? 'Declined'
						: data.expired
							? 'Sent, but no longer valid'
							: 'Sent, waiting for an answer'
	)
	const askFirst = (/** @type {string} */ question) => (/** @type {SubmitEvent} */ event) => {
		if (!window.confirm(question)) event.preventDefault()
	}
</script>

<svelte:head><title>Quote · {project.title} · CRE8</title></svelte:head>

<FormNotice {form} />

{#if !quote}
	<CalmSection id="quote-new" heading="Quote">
		<p class="quiet">
			{data.hasClient
				? 'Say what you will make and what it costs. Your client can accept it in the portal.'
				: 'Link a client to this project first, then you can make a quote.'}
		</p>
		{#if data.hasClient}
			<form method="POST" action="?/create">
				<OutlineButton strong>Make a quote</OutlineButton>
			</form>
		{/if}
	</CalmSection>
{:else}
	<CalmSection id="quote-details" heading="Quote {quote.quote_number ?? ''}">
		{#snippet aside()}
			<span>{state}</span>
			<a href="/projects/{project.id}/quote/pdf?id={quote.id}" download>
				{isDraft ? 'See it as PDF' : 'Download PDF'}
			</a>
		{/snippet}
		{#if isDraft}
			<form class="quote-form" method="POST" action="?/save">
				<input type="hidden" name="id" value={quote.id} />
				<CalmTextareaField
					label="Text above the lines"
					name="intro"
					rows={4}
					maxlength={4000}
					value={quote.intro ?? ''}
					hint="What is included, how many feedback rounds, when it is ready"
					optional
				/>
				<CalmField
					label="Valid until"
					type="date"
					name="valid_until"
					value={quote.valid_until ?? ''}
					optional
				/>
				<div><OutlineButton>Save</OutlineButton></div>
			</form>
		{:else}
			{#if quote.intro}<p class="intro">{quote.intro}</p>{/if}
			<dl>
				<AmountRow label="Sent"><DateTime value={quote.sent_at} timeZone={timezone} /></AmountRow>
				<AmountRow label="Valid until">{quote.valid_until ?? 'No end date'}</AmountRow>
				{#if quote.status === 'accepted'}
					<AmountRow
						label="Accepted"
						note={quote.signature_data ? 'Signed in the portal' : 'You marked this yourself'}
					>
						<DateTime value={quote.accepted_at} timeZone={timezone} />
					</AmountRow>
				{:else if quote.status === 'declined'}
					<AmountRow label="Declined" note={quote.client_note}>
						<DateTime value={quote.declined_at} timeZone={timezone} />
					</AmountRow>
				{/if}
			</dl>
			{#if quote.signature_data}
				<img
					class="signature"
					src="data:image/svg+xml;utf8,{encodeURIComponent(quote.signature_data)}"
					alt="Signature of the client"
					width="240"
				/>
			{/if}
		{/if}
	</CalmSection>

	<InvoiceLines
		{lines}
		invoice={{
			subtotal: quote.amount_excl_vat,
			vat_total: quote.vat_total,
			total: quote.total,
			vat_treatment: quote.vat_treatment
		}}
		editable={isDraft}
		parentId={quote.id}
		vatRate={data.vatRate}
	/>

	<CalmSection id="quote-next" heading="Next">
		<div class="actions">
			{#if isDraft}
				<form method="POST" action="?/send" onsubmit={askFirst(`Send this quote to ${client}?`)}>
					<OutlineButton strong>Send to {client}</OutlineButton>
				</form>
				<form method="POST" action="?/delete" onsubmit={askFirst('Delete this draft?')}>
					<input type="hidden" name="id" value={quote.id} />
					<OutlineButton>Delete draft</OutlineButton>
				</form>
			{:else}
				{#if quote.status === 'accepted'}
					<form method="POST" action="?/makeInvoice">
						<OutlineButton strong>Make the factuur</OutlineButton>
					</form>
				{:else if quote.status === 'sent'}
					<form method="POST" action="?/withdraw">
						<input type="hidden" name="id" value={quote.id} />
						<OutlineButton>Take back and change</OutlineButton>
					</form>
					{#each [['accepted', 'Mark as accepted'], ['declined', 'Mark as declined']] as [answer, label] (answer)}
						<form
							method="POST"
							action="?/answer"
							onsubmit={askFirst(`${label}? This locks the quote.`)}
						>
							<input type="hidden" name="id" value={quote.id} />
							<input type="hidden" name="answer" value={answer} />
							<OutlineButton>{label}</OutlineButton>
						</form>
					{/each}
				{/if}
				{#if quote.status !== 'sent'}
					<form method="POST" action="?/newVersion">
						<OutlineButton>Make a new version</OutlineButton>
					</form>
				{/if}
			{/if}
		</div>
		{#if quote.status === 'sent'}
			<p class="quiet">Did {client} say yes by email or phone? Mark it here yourself.</p>
		{/if}
	</CalmSection>
{/if}

<style>
	.quote-form {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
	}

	dl {
		margin: 0;
	}

	.intro {
		max-inline-size: var(--size-narrow);
		font-size: var(--font-size-small);
		line-height: 1.6;
		white-space: pre-wrap;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-s);
	}

	.signature {
		border-block-end: var(--line);
	}

	.quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
