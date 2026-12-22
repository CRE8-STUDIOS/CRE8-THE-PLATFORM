<script>
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import CalmField from '#lib/molecules/CalmField.svelte'
	import CalmSelectField from '#lib/molecules/CalmSelectField.svelte'
	import { VAT_RATES } from '#lib/utils/constants.js'

	/** @type {{ projects: { value: string, label: string }[] }} */
	const { projects } = $props()

	const vatRates = VAT_RATES.map((rate) => ({ value: String(rate), label: `${rate}%` }))
</script>

<CalmSection id="expense-form" heading="Add expense">
	<form class="expense-form" method="POST" action="?/add" enctype="multipart/form-data">
		<CalmField label="Supplier" name="supplier" optional />
		<CalmField label="Date" type="date" name="date" hint="Empty is today" optional />
		<CalmField label="Amount excl. btw (€)" name="amount_excl_vat" inputmode="decimal" required />
		<CalmSelectField
			label="Btw rate"
			name="vat_rate"
			options={vatRates}
			value={vatRates[0].value}
			empty="No btw"
		/>
		<CalmField
			label="Btw amount (€)"
			name="vat_amount"
			inputmode="decimal"
			hint="Empty is calculated from the rate"
			optional
		/>
		<CalmField
			label="Category"
			name="category"
			placeholder="e.g. equipment, travel, software"
			optional
		/>
		<CalmSelectField label="Project" name="project_id" options={projects} empty="None" optional />
		<CalmField
			label="Receipt"
			type="file"
			name="receipt"
			accept="image/*,application/pdf"
			hint="Image or PDF, max 10 MB"
			optional
		/>
		<CalmField label="Note" name="note" optional />
		<div class="expense-form-end"><OutlineButton strong>Add expense</OutlineButton></div>
	</form>
</CalmSection>

<style>
	.expense-form {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--space-m) var(--space-s);
	}

	.expense-form-end {
		grid-column: 1 / -1;
	}
</style>
