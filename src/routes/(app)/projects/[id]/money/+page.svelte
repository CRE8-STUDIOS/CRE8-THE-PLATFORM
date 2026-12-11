<script>
	import { enhance } from '$app/forms'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import { euro } from '#lib/utils/format.js'

	const { data, form } = $props()
	const project = $derived(data.project)
	const keep =
		() =>
		(/** @type {any} */ { update }) =>
			update({ reset: false })
	const aboveTarget = $derived(
		data.lines.perHour !== null && data.target !== null ? data.lines.perHour >= data.target : null
	)
</script>

<svelte:head><title>Money · {project.title} · CRE8</title></svelte:head>

<!-- Amounts are hidden until you show them, in case the screen is open in public.
     A checkbox does it, so it also works without JavaScript. -->
<div class="money">
	<div class="money-top">
		<p class="money-quiet">Amounts are hidden in case your screen is open in public.</p>
		<input id="show-money" class="visually-hidden" type="checkbox" />
		<label class="money-toggle" for="show-money">
			<span class="money-show">Show €</span><span class="money-hide">Hide €</span>
		</label>
	</div>

	{#if form?.message}<p class="money-error" role="alert">{form.message}</p>{/if}

	<CalmSection id="money-quote" heading="Quote">
		<form class="money-quote" method="POST" action="?/quote" use:enhance={keep}>
			{#if data.quote}<input type="hidden" name="quote_id" value={data.quote.id} />{/if}
			<label for="quote-amount">Amount excl. btw</label>
			<input
				id="quote-amount"
				class="money-secret-input"
				name="amount_excl_vat"
				inputmode="decimal"
				value={data.quote?.amount_excl_vat ?? project.price ?? ''}
			/>
			<label for="quote-status">Status</label>
			<select id="quote-status" name="status">
				{#each ['draft', 'sent', 'accepted', 'declined'] as status (status)}
					<option value={status} selected={(data.quote?.status ?? 'draft') === status}>
						{status}
					</option>
				{/each}
			</select>
			<button>{data.quote ? 'Save quote' : 'Make quote'}</button>
		</form>
		{#if data.quoteTotal !== null}
			<p class="money-quiet">
				Client pays <span class="money-amount" data-amount={euro(data.quoteTotal)}></span> incl. btw.
			</p>
		{/if}
	</CalmSection>

	<CalmSection id="money-numbers" heading="Hours and rate">
		<dl>
			<div>
				<dt>Hours</dt>
				<dd>{data.hours}{data.estimatedHours ? ` of ${data.estimatedHours} planned` : ''}</dd>
			</div>
			<div>
				<dt>Price excl. btw</dt>
				<dd>
					{#if data.lines.total === null}Not decided yet{:else}<span
							class="money-amount"
							data-amount={euro(data.lines.total)}
						></span>{/if}
				</dd>
			</div>
			<div class="money-strong">
				<dt>You earn per hour</dt>
				<dd>
					{#if data.lines.perHour === null}
						Starts when you clock in
					{:else}
						<span class="money-amount" data-amount={euro(data.lines.perHour)}></span>
						{#if data.target !== null}
							· target <span class="money-amount" data-amount={euro(data.target)}></span>
						{/if}
					{/if}
				</dd>
			</div>
			{#if aboveTarget !== null}
				<p class="money-quiet">
					{aboveTarget
						? 'Still at or above your target rate.'
						: 'Below your target rate. Worth a look at the hours or the price next time.'}
				</p>
			{/if}
		</dl>
	</CalmSection>

	<CalmSection id="money-aside" heading="Put aside when paid">
		<dl>
			<div>
				<dt>
					{data.settings.usesKor ? 'No btw (KOR)' : `Btw ${data.settings.vatRate}% to pay back`}
				</dt>
				<dd>
					{#if data.lines.vat === null}-{:else}<span
							class="money-amount"
							data-amount={euro(data.lines.vat)}
						></span>{/if}
				</dd>
			</div>
			<div>
				<dt>Income tax reserve</dt>
				<dd>
					{#if data.lines.reserve === null}
						<a href="/settings">Set your % in Settings</a>
					{:else}
						<span class="money-amount" data-amount={euro(data.lines.reserve)}></span>
					{/if}
				</dd>
			</div>
		</dl>
	</CalmSection>

	<CalmSection id="money-invoice" heading="Invoice">
		{#snippet aside()}<a href="/finance?project={project.id}">Invoices</a>{/snippet}
		<p class="money-quiet">
			{data.invoice
				? `Latest invoice: ${data.invoice.status}.`
				: 'No invoice yet. Make it when the work is delivered.'}
		</p>
	</CalmSection>
</div>

<style>
	.money {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
	}

	.money-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.money-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.money-error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.money-toggle,
	button {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
		cursor: pointer;
	}

	#show-money:focus-visible + .money-toggle {
		outline: var(--focus-outline);
		outline-offset: var(--focus-offset);
	}

	.money-hide,
	.money:has(#show-money:checked) .money-show {
		display: none;
	}

	.money:has(#show-money:checked) .money-hide {
		display: inline;
	}

	/* The amount sits in an attribute and is drawn only when shown */
	.money-amount::after {
		content: '€ ••••';
	}

	.money:has(#show-money:checked) .money-amount::after {
		content: attr(data-amount);
	}

	.money-secret-input {
		-webkit-text-security: disc;
	}

	.money:has(#show-money:checked) .money-secret-input {
		-webkit-text-security: none;
	}

	.money-quote {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-xs) var(--space-s);
	}

	.money-quote label {
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
	}

	.money-quote input,
	.money-quote select {
		inline-size: auto;
		flex: 0 1 10rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	dl {
		margin: 0;
	}

	dl div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--space-xs) var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
		font-size: var(--font-size-small);
	}

	dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}

	.money-strong {
		font-weight: 700;
	}
</style>
