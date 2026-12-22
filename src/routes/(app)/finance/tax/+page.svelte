<script>
	import FinanceHeader from '#lib/organisms/FinanceHeader.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import AmountRow from '#lib/molecules/AmountRow.svelte'
	import PeriodSwitch from '#lib/molecules/PeriodSwitch.svelte'
	import { euro } from '#lib/utils/format.js'

	const { data } = $props()

	const longDay = (/** @type {string} */ ymd) =>
		new Intl.DateTimeFormat('en-GB', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		}).format(new Date(`${ymd}T12:00:00Z`))
	const percent = (/** @type {number | null} */ share) =>
		share === null ? '' : `${Math.round(share * 100)}%`
</script>

<svelte:head><title>Tax · CRE8</title></svelte:head>

<div class="finance">
	<FinanceHeader current="/finance/tax" />

	<PeriodSwitch label="Quarter" current={data.quarter} previous={data.previous} next={data.next} />

	<p class="quiet">
		Guidance only: you file the aangifte yourself. Check the numbers with the Belastingdienst or
		your accountant.
	</p>

	{#if data.rulesFrom}
		<p class="quiet">Tax rules for {data.year} are not set yet, using {data.rulesFrom}.</p>
	{/if}

	{#if data.usesKor}
		<CalmSection id="tax-kor" heading="Btw with the KOR">
			{#snippet aside()}Due {longDay(data.dueDate)} if you file{/snippet}
			<p class="text">
				With the KOR you charge no btw and you normally do not file a btw return. The exception:
				when btw is shifted to you, for example by a foreign company that puts btw verlegd on its
				factuur. Then you file and pay that btw for {data.quarter}.
			</p>
			<dl>
				<AmountRow
					label="Turnover {data.year}"
					note="Facturen sent or paid, excl. btw"
					value={data.kor?.turnover}
				/>
				{#if data.kor?.limit}
					<AmountRow label="KOR limit" value={data.kor.limit} />
					<AmountRow label="Used" strong>{percent(data.kor.share)}</AmountRow>
				{/if}
			</dl>
			{#if data.kor?.over}
				<p class="warning" role="alert">
					Your turnover is past the KOR limit. From now on you charge btw again. Tell the
					Belastingdienst and turn off the KOR in Settings.
				</p>
			{:else if data.kor?.warn}
				<p class="warning">
					You are close to the KOR limit. Past it you have to charge btw again, so keep an eye on
					your next facturen.
				</p>
			{/if}
		</CalmSection>
	{:else if data.vat}
		<CalmSection id="tax-return" heading="Btw return {data.quarter}">
			{#snippet aside()}Due {longDay(data.dueDate)}{/snippet}
			<dl>
				<AmountRow
					label="1a · Sales at {data.rates.standard}%"
					note="Btw {euro(data.vat.boxes['1a'].vat)}"
					value={data.vat.boxes['1a'].amount}
				/>
				<AmountRow
					label="1b · Sales at {data.rates.reduced}%"
					note="Btw {euro(data.vat.boxes['1b'].vat)}"
					value={data.vat.boxes['1b'].amount}
				/>
				<AmountRow label="1e · Sales at {data.rates.zero}%" value={data.vat.boxes['1e'].amount} />
				<AmountRow
					label="3b · Services to clients in other EU countries"
					note="Btw verlegd. File an opgaaf ICP for these too."
					value={data.vat.boxes['3b'].amount}
				/>
				<AmountRow
					label="5b · Btw on your expenses"
					note="The btw you paid and can reclaim"
					value={data.vat.boxes['5b'].vat}
				/>
				<AmountRow
					label={data.vat.total < 0 ? 'Total to get back' : 'Total to pay'}
					note="Btw charged {euro(data.vat.charged)} minus 5b"
					value={Math.abs(data.vat.total)}
					strong
				/>
			</dl>
			{#if data.vat.outsideEu}
				<dl>
					<AmountRow
						label="Outside the EU, in no box"
						note="Services taxed outside the EU usually do not go in the return."
						value={data.vat.outsideEu}
					/>
				</dl>
			{/if}
			<p class="quiet">
				Subscriptions and services from foreign companies with btw verlegd belong in 4a (outside the
				EU) or 4b (EU). CRE8 does not track these yet, so check them yourself.
			</p>
		</CalmSection>
	{/if}

	<CalmSection id="tax-aside" heading="Set aside for income tax">
		<dl>
			{#if data.reserve === null}
				<AmountRow
					label="Income tax {data.year}"
					note="Choose the part of your profit to keep apart"
				>
					<a href="/settings">Set your % in Settings</a>
				</AmountRow>
			{:else}
				<AmountRow
					label="Income tax {data.year}"
					note="{data.reservePercent}% of the profit so far"
					value={data.reserve}
				/>
			{/if}
		</dl>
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

	.text {
		max-inline-size: var(--size-narrow);
		font-size: var(--font-size-small);
		line-height: 1.6;
	}

	.warning {
		padding: var(--space-s) var(--space-m);
		border: var(--line);
		border-color: var(--color-error);
		border-radius: var(--radius-item);
		color: var(--color-error);
		font-size: var(--font-size-small);
	}
</style>
