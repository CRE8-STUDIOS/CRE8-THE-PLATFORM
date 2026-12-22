<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import CalmField from '#lib/molecules/CalmField.svelte'
	import CalmSelectField from '#lib/molecules/CalmSelectField.svelte'
	import CalmTextareaField from '#lib/molecules/CalmTextareaField.svelte'
	import { VAT_TREATMENTS, toOptions } from '#lib/utils/constants.js'

	/** @type {{ invoice: { client_id: string | null, issue_date: string | null, due_date: string | null, delivered_on: string | null, vat_treatment: string | null, notes: string | null }, clients: { value: string, label: string }[] }} */
	const { invoice, clients } = $props()
</script>

<CalmSection id="invoice-settings" heading="Factuur settings">
	<form class="invoice-settings" method="POST" action="?/update">
		<CalmSelectField label="Client" name="client_id" options={clients} value={invoice.client_id} />
		<CalmSelectField
			label="Btw"
			name="vat_treatment"
			options={toOptions(VAT_TREATMENTS)}
			value={invoice.vat_treatment}
		/>
		<CalmField
			label="Issue date"
			type="date"
			name="issue_date"
			value={invoice.issue_date ?? ''}
			hint="Empty is the day you send it"
			optional
		/>
		<CalmField
			label="Due date"
			type="date"
			name="due_date"
			value={invoice.due_date ?? ''}
			hint="Empty is the issue date plus your payment term"
			optional
		/>
		<CalmField
			label="Delivered on"
			type="date"
			name="delivered_on"
			value={invoice.delivered_on ?? ''}
			hint="When the work was done. Empty is the issue date"
			optional
		/>
		<div class="invoice-settings-wide">
			<CalmTextareaField
				label="Notes on the factuur"
				name="notes"
				rows={2}
				value={invoice.notes ?? ''}
				optional
			/>
		</div>
		<div class="invoice-settings-wide"><OutlineButton strong>Save</OutlineButton></div>
	</form>
</CalmSection>

<style>
	.invoice-settings {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--space-m) var(--space-s);
	}

	.invoice-settings-wide {
		grid-column: 1 / -1;
	}
</style>
