<script>
	import FinanceHeader from '#lib/organisms/FinanceHeader.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import AmountRow from '#lib/molecules/AmountRow.svelte'
	import PeriodSwitch from '#lib/molecules/PeriodSwitch.svelte'
	import { euro } from '#lib/utils/format.js'

	const { data } = $props()

	const monthName = (/** @type {number} */ month, /** @type {'short' | 'long'} */ length) =>
		new Intl.DateTimeFormat('en-GB', { month: length, timeZone: 'UTC' }).format(
			new Date(Date.UTC(2000, month - 1, 15))
		)
	const highest = $derived(
		Math.max(1, ...data.months.flatMap(({ income, costs }) => [income, costs]))
	)
	const height = (/** @type {number} */ amount) => `${(Math.max(0, amount) / highest) * 100}%`
	const day = (/** @type {string | null} */ ymd) =>
		ymd
			? new Intl.DateTimeFormat('en-GB', {
					day: 'numeric',
					month: 'short',
					timeZone: 'UTC'
				}).format(new Date(`${ymd}T12:00:00Z`))
			: 'no due date'
</script>

<svelte:head><title>Finance overview · CRE8</title></svelte:head>

<div class="finance">
	<FinanceHeader current="/finance/overview" />

	<PeriodSwitch
		label="Year"
		current={String(data.year)}
		previous={{ href: `?year=${data.year - 1}`, text: String(data.year - 1) }}
		next={data.year < data.thisYear
			? { href: `?year=${data.year + 1}`, text: String(data.year + 1) }
			: null}
	/>

	<CalmSection
		id="finance-year"
		heading={data.year === data.thisYear ? 'This year so far' : String(data.year)}
	>
		<dl>
			<AmountRow
				label="Income"
				note="Facturen sent or paid, excl. btw"
				value={data.totals.income}
			/>
			<AmountRow
				label="Costs"
				note={data.usesKor ? 'Incl. btw: with the KOR you cannot reclaim it' : 'Excl. btw'}
				value={data.totals.costs}
			/>
			<AmountRow label="Profit" value={data.totals.profit} strong />
		</dl>
	</CalmSection>

	<CalmSection id="finance-aside" heading="Set aside for tax">
		{#snippet aside()}<a href="/finance/tax">Tax</a>{/snippet}
		<dl>
			<AmountRow
				label="Btw"
				note={data.usesKor
					? 'No btw to pay with the KOR'
					: `Still to pay for ${data.setAside.vatQuarter}`}
				value={data.setAside.vat}
			/>
			{#if data.setAside.reserve === null}
				<AmountRow label="Income tax" note="Choose the part of your profit to keep apart">
					<a href="/settings">Set your % in Settings</a>
				</AmountRow>
			{:else}
				<AmountRow
					label="Income tax"
					note="{data.setAside.reservePercent}% of the profit"
					value={data.setAside.reserve}
				/>
			{/if}
		</dl>
		{#if data.rulesFrom}
			<p class="quiet">
				Tax rules for {data.rulesYear} are not set yet, using {data.rulesFrom}.
			</p>
		{/if}
	</CalmSection>

	<CalmSection id="finance-months" heading="Per month">
		{#snippet aside()}
			<span class="chart-key chart-key-income">Income</span>
			<span class="chart-key chart-key-costs">Costs</span>
		{/snippet}
		<!-- The table below has the same numbers for screen readers -->
		<ol class="chart" aria-hidden="true">
			{#each data.months as { month, income, costs } (month)}
				<li>
					<span class="chart-bars">
						<span class="chart-bar chart-bar-income" style:block-size={height(income)}></span>
						<span class="chart-bar chart-bar-costs" style:block-size={height(costs)}></span>
					</span>
					<span class="chart-month">{monthName(month, 'short').slice(0, 1)}</span>
				</li>
			{/each}
		</ol>
		<div class="table-scroll">
			<table class="months">
				<caption class="visually-hidden">Income and costs per month in {data.year}</caption>
				<thead>
					<tr>
						<th scope="col">Month</th>
						<th scope="col">Income</th>
						<th scope="col">Costs</th>
					</tr>
				</thead>
				<tbody>
					{#each data.months as { month, income, costs } (month)}
						<tr>
							<th scope="row">{monthName(month, 'long')}</th>
							<td>{euro(income)}</td>
							<td>{euro(costs)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</CalmSection>

	<CalmSection id="finance-open" heading="Open facturen">
		{#snippet aside()}<a href="/finance">All facturen</a>{/snippet}
		{#if data.open.length}
			<ul class="rows">
				{#each data.open as invoice (invoice.id)}
					<li>
						<a href="/finance/invoices/{invoice.id}">
							<span class="row-title">
								{invoice.invoice_number ?? 'Factuur'} · {invoice.client}
							</span>
							<span class="row-quiet" class:overdue={invoice.is_overdue}>
								{invoice.is_overdue
									? `${invoice.days_overdue} ${invoice.days_overdue === 1 ? 'day' : 'days'} overdue`
									: `due ${day(invoice.due_date)}`}
							</span>
						</a>
						<span class="row-amount">{euro(invoice.total)}</span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="empty">Nothing open. Every factuur you sent is paid.</p>
		{/if}
	</CalmSection>
</div>

<style>
	.finance {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-inline-size: 60rem;
	}

	dl {
		margin: 0;
	}

	.quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		line-height: 1.5;
	}

	.chart-key {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2xs);
	}

	.chart-key::before {
		content: '';
		inline-size: 0.75rem;
		block-size: 0.75rem;
		border: var(--line-strong);
	}

	.chart-key-costs::before {
		border: var(--line-dashed);
	}

	.chart {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: var(--space-xs);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chart li {
		display: grid;
		gap: var(--space-2xs);
		justify-items: center;
	}

	.chart-bars {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 2px;
		inline-size: 100%;
		block-size: 8rem;
		border-block-end: var(--line);
	}

	.chart-bar {
		flex: 1 1 0;
		max-inline-size: 0.875rem;
		border: var(--line-strong);
		border-block-end: 0;
	}

	.chart-bar-costs {
		border: var(--line-dashed);
		border-block-end: 0;
	}

	.chart-month {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
	}

	.months {
		inline-size: 100%;
		border-collapse: collapse;
		font-size: var(--font-size-small);
	}

	.months th,
	.months td {
		padding-block: var(--space-xs);
		border-block-end: var(--line-quiet);
		text-align: start;
		font-variant-numeric: tabular-nums;
	}

	.months td,
	.months thead th:not(:first-child) {
		text-align: end;
	}

	.months thead th {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		text-transform: uppercase;
	}

	.months tbody th {
		font-weight: 500;
	}

	.rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rows li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	.rows a {
		display: flex;
		flex-direction: column;
		gap: 2px;
		color: var(--color-text);
		text-decoration: none;
	}

	.rows a:hover .row-title {
		text-decoration: underline;
	}

	.row-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.row-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.overdue {
		color: var(--color-error);
	}

	.row-amount {
		font-size: var(--font-size-small);
		font-variant-numeric: tabular-nums;
	}

	.empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}
</style>
