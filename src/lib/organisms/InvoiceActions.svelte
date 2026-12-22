<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'

	/** @type {{ status: string, isCredit: boolean }} */
	const { status, isCredit } = $props()

	const askFirst = (/** @type {string} */ question) => (/** @type {SubmitEvent} */ event) => {
		if (!window.confirm(question)) event.preventDefault()
	}
</script>

<CalmSection id="invoice-actions" heading={status === 'draft' ? 'Send' : 'Payment'}>
	<div class="invoice-actions">
		{#if status === 'draft'}
			<form
				method="POST"
				action="?/send"
				onsubmit={askFirst('Send this factuur? It gets a number and is locked after this.')}
			>
				<OutlineButton strong>Send factuur</OutlineButton>
			</form>
			<form method="POST" action="?/delete" onsubmit={askFirst('Delete this draft?')}>
				<OutlineButton class="invoice-actions-danger">Delete draft</OutlineButton>
			</form>
		{:else}
			<form method="POST" action={status === 'sent' ? '?/markPaid' : '?/markUnpaid'}>
				<OutlineButton strong={status === 'sent'}>
					{status === 'sent' ? 'Mark as paid' : 'Mark as unpaid'}
				</OutlineButton>
			</form>
			{#if !isCredit}
				<form
					method="POST"
					action="?/createCredit"
					onsubmit={askFirst('Make a credit factuur for this one?')}
				>
					<OutlineButton>Make a credit factuur</OutlineButton>
				</form>
			{/if}
		{/if}
	</div>
	{#if status !== 'draft' && !isCredit}
		<p class="quiet">A mistake on a sent factuur? Correct it with a credit factuur.</p>
	{/if}
</CalmSection>

<style>
	.invoice-actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-s);
	}

	.invoice-actions :global(.invoice-actions-danger) {
		color: var(--color-error);
	}

	.quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
