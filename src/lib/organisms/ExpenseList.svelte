<script>
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import { euro } from '#lib/utils/format.js'

	/** @type {{ expenses: { id: string, date: string, supplier: string | null, amount_excl_vat: number, vat_amount: number, category: string | null, receiptUrl: string | null, projects: { title: string } | null }[] }} */
	const { expenses } = $props()

	const askFirst = (/** @type {SubmitEvent} */ event) => {
		if (!window.confirm('Delete this expense?')) event.preventDefault()
	}
</script>

<CalmSection id="expense-list" heading="All expenses">
	{#snippet aside()}{expenses.length || ''}{/snippet}
	{#if expenses.length}
		<ul class="expense-list">
			{#each expenses as expense (expense.id)}
				<li>
					<span class="expense-text">
						<span class="expense-title">{expense.supplier ?? 'No supplier'}</span>
						<span class="expense-line">
							{expense.date}{#if expense.category}
								· {expense.category}{/if}{#if expense.projects}
								· {expense.projects.title}{/if}{#if expense.receiptUrl}
								· <a href={expense.receiptUrl} target="_blank" rel="noopener">receipt</a>{/if}
						</span>
					</span>
					<span class="expense-amount">
						{euro(expense.amount_excl_vat)}
						<span class="expense-line">btw {euro(expense.vat_amount)}</span>
					</span>
					<form method="POST" action="?/delete" onsubmit={askFirst}>
						<input type="hidden" name="id" value={expense.id} />
						<OutlineButton round aria-label="Delete {expense.supplier ?? 'expense'}">
							×
						</OutlineButton>
					</form>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="expense-empty">No expenses yet. Add a receipt or incoming factuur below.</p>
	{/if}
</CalmSection>

<style>
	.expense-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	.expense-text {
		display: flex;
		flex: 1 1 14rem;
		flex-direction: column;
		gap: 2px;
	}

	.expense-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.expense-line {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.expense-line a {
		color: inherit;
	}

	.expense-amount {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		font-size: var(--font-size-small);
		font-variant-numeric: tabular-nums;
	}

	.expense-empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}
</style>
