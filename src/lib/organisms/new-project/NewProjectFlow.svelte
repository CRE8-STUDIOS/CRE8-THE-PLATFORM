<script>
	import { enhance } from '$app/forms'
	import MascotSays from '#lib/molecules/MascotSays.svelte'
	import ChoiceCard from '#lib/atoms/ChoiceCard.svelte'
	import OutlineButton from '#lib/atoms/OutlineButton.svelte'
	import SwatchPicker from '#lib/molecules/SwatchPicker.svelte'
	import PriceBox from '#lib/molecules/PriceBox.svelte'
	import { PROJECT_COLORS, PROJECT_DESCRIPTION_MAX } from '#lib/utils/constants.js'
	import { daysUntil, shortDate } from '#lib/projects/helpers.js'
	import { euro } from '#lib/utils/format.js'

	/**
	 * Making a new project, one question at a time with the assistant.
	 * Without JavaScript every question shows at once as one long form.
	 * @type {{
	 *   clients: { id: string, name: string, projects: number }[],
	 *   deadlines: { title: string, date: string }[],
	 *   settings: { hourlyRate: number | null, vatRate: number, usesKor: boolean },
	 *   error?: string | null
	 * }}
	 */
	const { clients, deadlines, settings, error = null } = $props()

	let mounted = $state(false)
	$effect(() => {
		mounted = true
	})

	// The answers
	let title = $state('')
	let description = $state('')
	/** @type {string | null} */
	let projectType = $state(null)
	let collabName = $state('')
	/** @type {string | null} */
	let clientKind = $state(null)
	let clientSearch = $state('')
	/** @type {string | null} */
	let clientId = $state(null)
	let newName = $state('')
	let newEmail = $state('')
	let priceType = $state('fixed')
	let price = $state('')
	let hours = $state('')
	let dates = $state('pick')
	let startDate = $state('')
	let deadline = $state('')
	let color = $state(PROJECT_COLORS[0].hex)

	const steps = $derived([
		'name',
		'description',
		'who',
		...(projectType === 'client' ? ['client', 'money'] : []),
		'when',
		'colour',
		'check'
	])
	let current = $state('name')
	const index = $derived(Math.max(0, steps.indexOf(current)))
	const isLast = $derived(current === 'check')

	/** Server and browser render the same first step; without JavaScript the noscript style shows them all */
	const shows = (/** @type {string} */ step) => current === step

	const number = (/** @type {string} */ value) => {
		const parsed = Number(String(value).replace(',', '.'))
		return Number.isFinite(parsed) && value !== '' ? parsed : null
	}

	const chosenClient = $derived(clients.find((client) => client.id === clientId) ?? null)
	const term = $derived(clientSearch.trim().toLowerCase())
	const matches = $derived(
		term ? clients.filter((client) => client.name.toLowerCase().includes(term)) : clients
	)

	const amount = $derived.by(() => {
		const value = number(price) ?? 0
		if (priceType === 'hourly') return value * (number(hours) ?? 1)
		return value
	})

	const sameWeek = $derived(
		deadline
			? (deadlines.find((item) => Math.abs(daysUntil(item.date, deadline)) <= 3) ?? null)
			: null
	)

	/** Why the current step cannot go on yet, or null */
	const blocked = $derived.by(() => {
		if (current === 'name' && !title.trim()) return 'Give the project a name first.'
		if (current === 'who' && !projectType) return 'Pick who it is for.'
		if (current === 'who' && projectType === 'collab' && !collabName.trim())
			return 'Who are you making it with?'
		if (current === 'client' && !clientKind) return 'New client, or someone you worked with?'
		if (current === 'client' && clientKind === 'before' && !clientId) return 'Pick the client.'
		if (current === 'client' && clientKind === 'new' && !newName.trim())
			return 'What is the name of the client?'
		return null
	})

	const say = $derived.by(() => {
		if (current === 'name') return 'Ooh, something new. What are we making?'
		if (current === 'description') return "Nice name. Now tell me in a few words what it's about."
		if (current === 'who') {
			if (projectType === 'personal')
				return "A project just for you. Love that. I'll keep it out of Finance."
			if (projectType === 'collab') return 'A collab! Who are you making it with?'
			return 'Who is it for? Pick what kind of project this is.'
		}
		if (current === 'client') {
			if (clientKind === 'before')
				return "Ah, a returning client. Who is it? I'll fill in the rest."
			if (clientKind === 'new') return 'A new client, nice! Just a name and email for now.'
			return "Is this a new client, or someone you've worked with before?"
		}
		if (current === 'money')
			return "Let's talk money. Always excl. btw, the client pays the btw on top."
		if (current === 'when')
			return 'When does it start, and when is it due? No dates yet is fine too.'
		if (current === 'colour') return "Pick a colour for this project. I'll wear it, just for a sec."
		return "Looks good? Check it once and we're off."
	})

	const go = (/** @type {string} */ step) => (current = step)
	const next = () => {
		if (blocked) return
		current = steps[Math.min(index + 1, steps.length - 1)]
	}
	const back = () => (current = steps[Math.max(index - 1, 0)])

	const forText = $derived(
		projectType === 'personal'
			? 'Just for me'
			: projectType === 'collab'
				? `Collab with ${collabName}`
				: clientKind === 'before'
					? (chosenClient?.name ?? '')
					: `${newName} (new client)`
	)
	const priceText = $derived(
		priceType === 'undecided'
			? 'Not decided yet'
			: priceType === 'hourly'
				? `${euro(number(price) ?? 0)} per hour excl. btw${number(hours) ? `, about ${number(hours)} hours` : ''}`
				: `${euro(number(price) ?? 0)} excl. btw`
	)
	const datesText = $derived(
		dates === 'none'
			? 'No dates yet'
			: `${startDate ? shortDate(startDate) : 'No start'} to ${deadline ? shortDate(deadline) : 'no deadline'}`
	)
	const colourName = $derived(
		PROJECT_COLORS.find((preset) => preset.hex === color)?.name ?? `Your own ${color.toUpperCase()}`
	)
	const summary = $derived([
		{ label: 'Name', value: title, step: 'name' },
		{
			label: 'Description',
			value: description.trim() || 'No description yet',
			step: 'description'
		},
		{ label: 'For', value: forText, step: projectType === 'client' ? 'client' : 'who' },
		...(projectType === 'client' ? [{ label: 'Price', value: priceText, step: 'money' }] : []),
		{ label: 'Dates', value: datesText, step: 'when' },
		{ label: 'Colour', value: colourName, step: 'colour' }
	])

	let submitting = $state(false)
</script>

<div
	class="new-project"
	style:--mascot-color={['colour', 'check'].includes(current) ? color : null}
>
	<header class="new-project-top">
		<a class="new-project-back" href="/projects">← Projects</a>
		<div class="new-project-progress">
			<h1>New project</h1>
			{#if mounted}
				<div class="new-project-bars" aria-hidden="true">
					{#each steps as step, i (step)}
						<span class:done={i <= index}></span>
					{/each}
				</div>
			{/if}
		</div>
		{#if mounted}<span class="new-project-count">Step {index + 1} of {steps.length}</span>{/if}
	</header>

	<form
		class="new-project-form"
		method="POST"
		action="?/create"
		novalidate={mounted}
		use:enhance={({ cancel }) => {
			// Enter and Continue move to the next question; only the last step creates the project
			if (!isLast) {
				cancel()
				next()
				return
			}
			submitting = true
			return async ({ update }) => {
				await update({ reset: false })
				submitting = false
			}
		}}
	>
		<div aria-live="polite">
			{#key current}
				<MascotSays big>
					<p>{mounted ? say : 'Ooh, something new. Tell me about it.'}</p>
				</MascotSays>
			{/key}
		</div>

		<section class="new-project-step" hidden={!shows('name')}>
			<div class="field-big">
				<label for="np-title">Project name</label>
				<input
					id="np-title"
					name="title"
					required
					maxlength="120"
					placeholder="e.g. Studio Noord website"
					bind:value={title}
				/>
				<p class="hint">Keep it short. You can change it later on the project page.</p>
			</div>
		</section>

		<section class="new-project-step" hidden={!shows('description')}>
			<div class="field">
				<label for="np-description">Project description <span class="quiet">optional</span></label>
				<textarea
					id="np-description"
					name="description"
					rows="3"
					maxlength={PROJECT_DESCRIPTION_MAX}
					placeholder="e.g. A new portfolio website with a shop, launching for their spring collection"
					bind:value={description}></textarea>
				<p class="hint row">
					<span>One or two sentences. The full briefing comes later, on the project page.</span>
					<span>{description.length} / {PROJECT_DESCRIPTION_MAX}</span>
				</p>
			</div>
		</section>

		<section class="new-project-step" hidden={!shows('who')}>
			<fieldset class="cards three">
				<legend>Who is it for?</legend>
				<ChoiceCard
					name="project_type"
					value="client"
					title="Client work"
					text="Someone pays you for it"
					bind:group={projectType}
				/>
				<ChoiceCard
					name="project_type"
					value="collab"
					title="Collab"
					text="No money, made together. Like a TFP shoot"
					bind:group={projectType}
				/>
				<ChoiceCard
					name="project_type"
					value="personal"
					title="Just for me"
					text="Portfolio, own release, personal series"
					bind:group={projectType}
				/>
			</fieldset>
			{#if projectType === 'collab' || !mounted}
				<div class="field">
					<label for="np-collab">Who are you making it with?</label>
					<input
						id="np-collab"
						name="collab_name"
						placeholder="e.g. photographer, stylist, artist"
						bind:value={collabName}
					/>
					<p class="hint">No money involved, so we skip the price. Hours and agenda still count.</p>
				</div>
			{/if}
			{#if projectType === 'personal'}
				<p class="note">
					Portfolio work, your own release, a personal series. It stays out of Finance, but you can
					still plan it, clock in on it and make moodboards.
				</p>
			{/if}
		</section>

		{#if projectType === 'client' || !mounted}
			<section class="new-project-step" hidden={!shows('client')}>
				<fieldset class="cards two">
					<legend>New or returning client?</legend>
					<ChoiceCard
						name="client_kind"
						value="new"
						title="New client"
						text="First time working together"
						bind:group={clientKind}
					/>
					<ChoiceCard
						name="client_kind"
						value="before"
						title="Worked with them before"
						text="Pick them from your clients, details are already saved"
						bind:group={clientKind}
					/>
				</fieldset>

				{#if clientKind === 'before' || !mounted}
					<div class="field">
						<label for="np-client-search">Find your client</label>
						<input
							id="np-client-search"
							type="search"
							placeholder="Search by name"
							autocomplete="off"
							bind:value={clientSearch}
						/>
					</div>
					<fieldset class="client-list">
						<legend class="visually-hidden">Your clients</legend>
						{#each matches as client (client.id)}
							<label class="client-row">
								<input
									class="visually-hidden"
									type="radio"
									name="client_id"
									value={client.id}
									bind:group={clientId}
								/>
								<span class="client-name">{client.name}</span>
								<span class="quiet">
									{client.projects}
									{client.projects === 1 ? 'project' : 'projects'} together
								</span>
							</label>
						{:else}
							<p class="client-empty">
								{clients.length
									? 'No client with that name yet. Maybe it is a new client?'
									: 'No clients saved yet. Pick New client.'}
							</p>
						{/each}
					</fieldset>
				{/if}

				{#if clientKind === 'new' || !mounted}
					<div class="new-client">
						<div class="field">
							<label for="np-new-name">Name or company</label>
							<input id="np-new-name" name="new_client_name" bind:value={newName} />
						</div>
						<div class="field">
							<label for="np-new-email">Email</label>
							<input id="np-new-email" type="email" name="new_client_email" bind:value={newEmail} />
						</div>
						<p class="hint span">
							That's all for now. Address, KvK and btw number are asked when you make the first
							invoice.
						</p>
					</div>
				{/if}
			</section>

			<section class="new-project-step" hidden={!shows('money')}>
				<fieldset class="pills">
					<legend>How do you get paid?</legend>
					<label class="pill-choice">
						<input
							class="visually-hidden"
							type="radio"
							name="price_type"
							value="fixed"
							bind:group={priceType}
						/>Fixed price
					</label>
					<label class="pill-choice">
						<input
							class="visually-hidden"
							type="radio"
							name="price_type"
							value="hourly"
							bind:group={priceType}
							onchange={() => {
								if (!price && settings.hourlyRate) price = String(settings.hourlyRate)
							}}
						/>Hourly
					</label>
					<label class="pill-choice">
						<input
							class="visually-hidden"
							type="radio"
							name="price_type"
							value="undecided"
							bind:group={priceType}
						/>Not decided yet
					</label>
				</fieldset>

				{#if priceType === 'undecided'}
					<p class="note">
						No problem. Most prices are set after the briefing. You'll add it when you make the
						quote on the project page.
					</p>
				{:else}
					<div class="money">
						<div class="money-fields">
							<div class="field-big">
								<label for="np-price">
									{priceType === 'hourly' ? 'Hourly rate' : 'Project price'}
								</label>
								<div class="euro">
									<span aria-hidden="true">€</span>
									<input
										id="np-price"
										name="price"
										inputmode="decimal"
										placeholder="0"
										aria-describedby="np-price-unit"
										bind:value={price}
									/>
									<span id="np-price-unit" class="quiet">
										{priceType === 'hourly' ? 'per hour, excl. btw' : 'excl. btw'}
									</span>
								</div>
							</div>
							{#if priceType === 'hourly'}
								<div class="field">
									<label for="np-hours">Estimated hours <span class="quiet">optional</span></label>
									<input
										id="np-hours"
										name="estimated_hours"
										inputmode="decimal"
										placeholder="e.g. 20"
										bind:value={hours}
									/>
								</div>
							{/if}
						</div>
						<PriceBox
							{amount}
							title={priceType === 'hourly'
								? number(hours)
									? `Estimate for ${number(hours)} hours`
									: 'Per hour'
								: 'What the client pays'}
							vatRate={settings.vatRate}
							usesKor={settings.usesKor}
						/>
					</div>
				{/if}
			</section>
		{/if}

		<section class="new-project-step" hidden={!shows('when')}>
			<fieldset class="pills">
				<legend>Dates</legend>
				<label class="pill-choice">
					<input
						class="visually-hidden"
						type="radio"
						name="dates"
						value="pick"
						bind:group={dates}
					/>Pick dates
				</label>
				<label class="pill-choice">
					<input
						class="visually-hidden"
						type="radio"
						name="dates"
						value="none"
						bind:group={dates}
					/>No dates yet
				</label>
			</fieldset>
			{#if dates === 'pick'}
				<div class="dates">
					<div class="field">
						<label for="np-start">Start</label>
						<input
							id="np-start"
							type="date"
							name="start_date"
							lang="en-GB"
							bind:value={startDate}
						/>
						{#if startDate}<p class="hint">{shortDate(startDate)}</p>{/if}
					</div>
					<div class="field">
						<label for="np-deadline">Deadline</label>
						<input
							id="np-deadline"
							type="date"
							name="deadline"
							lang="en-GB"
							min={startDate || undefined}
							bind:value={deadline}
						/>
						{#if deadline}<p class="hint">{shortDate(deadline)}</p>{/if}
					</div>
				</div>
				{#if deadline}
					<p class="agenda-note" aria-live="polite">
						<strong>From your agenda</strong>
						{sameWeek
							? `${sameWeek.title} is also due ${shortDate(sameWeek.date)}. That week might get busy.`
							: 'Nothing else is due that week. Clear runway.'}
					</p>
				{/if}
			{:else}
				<p class="note">
					Fine. The project shows up without dates and I'll remind you to plan it once it turns
					Active.
				</p>
			{/if}
		</section>

		<section class="new-project-step" hidden={!shows('colour')}>
			<SwatchPicker name="color" presets={PROJECT_COLORS} bind:value={color} />
		</section>

		{#if mounted}
			<section class="new-project-step" hidden={!shows('check')}>
				<dl class="summary">
					{#each summary as row (row.label)}
						<div>
							<dt>{row.label}</dt>
							<dd>
								{#if row.label === 'Colour'}<span class="dot" style:background-color={color}
									></span>{/if}
								{row.value}
							</dd>
							<button type="button" class="edit" onclick={() => go(row.step)}>
								Edit<span class="visually-hidden"> {row.label.toLowerCase()}</span>
							</button>
						</div>
					{/each}
				</dl>
				<p class="hint">
					Starts as Draft. Briefing, debriefing, quote, contract and invoice come next.
				</p>
			</section>
		{/if}

		{#if error}<p class="error" role="alert">{error}</p>{/if}
		{#if mounted && blocked && current !== 'name'}<p class="hint" aria-live="polite">
				{blocked}
			</p>{/if}

		<div class="new-project-actions">
			{#if mounted && index > 0}
				<OutlineButton type="button" onclick={back}>Back</OutlineButton>
			{:else}
				<span></span>
			{/if}
			{#if isLast}
				<button class="button button-primary" disabled={submitting}>
					{submitting ? 'Creating...' : 'Create project'}
				</button>
			{:else}
				<button class="button button-primary" aria-disabled={blocked ? 'true' : undefined}>
					{current === 'description' && !description.trim() ? 'Skip for now' : 'Continue'}
				</button>
			{/if}
		</div>
	</form>
</div>

<style>
	.new-project {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		inline-size: min(100%, 48rem);
		min-block-size: calc(100dvh - 2 * var(--space-xl));
	}

	.new-project-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.new-project-back {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: var(--space-s);
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		font-size: var(--font-size-label);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}

	.new-project-progress {
		display: flex;
		flex: 1 1 14rem;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
	}

	h1 {
		font-size: var(--font-size-small);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.new-project-bars {
		display: flex;
		gap: 0.375rem;
		inline-size: 100%;
		max-inline-size: 26rem;
	}

	.new-project-bars span {
		flex: 1;
		block-size: 0.25rem;
		border-radius: var(--radius-pill);
		background-color: var(--line-color-quiet);
		transition: background-color var(--duration-normal) var(--easing-standard);
	}

	.new-project-bars span.done {
		background-color: var(--line-color);
	}

	.new-project-count {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.new-project-form {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		gap: var(--space-l);
	}

	.new-project-step {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
	}

	.new-project-step[hidden] {
		display: none;
	}

	label,
	legend {
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		letter-spacing: var(--letter-spacing-display);
		text-transform: uppercase;
	}

	.cards legend,
	.pills legend {
		margin-block-end: var(--space-xs);
	}

	.field,
	.field-big {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	input:not([type='radio'], [type='color']),
	textarea {
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	textarea {
		border-radius: var(--radius-item);
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.field-big input {
		min-block-size: 3.5rem;
		padding-inline: 0;
		border: 0;
		border-block-end: var(--line-strong);
		border-radius: 0;
		font-size: clamp(1.375rem, 1.2rem + 0.8vw, 1.75rem);
		font-weight: 500;
	}

	.hint,
	.quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 400;
		letter-spacing: normal;
		text-transform: none;
	}

	.row {
		display: flex;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.cards {
		display: grid;
		gap: var(--space-s);
		margin: 0;
		padding: 0;
		border: 0;
	}

	.cards.three {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
	}

	.cards.two {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
	}

	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		margin: 0;
		padding: 0;
		border: 0;
	}

	.pills legend {
		inline-size: 100%;
	}

	.pill-choice {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: var(--space-m);
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		cursor: pointer;
	}

	.pill-choice:has(input:checked) {
		border-color: var(--line-color);
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
	}

	.pill-choice:has(input:focus-visible) {
		outline: var(--focus-outline);
		outline-offset: var(--focus-offset);
	}

	.note,
	.agenda-note {
		padding: var(--space-s) var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
		line-height: 1.6;
	}

	.agenda-note {
		border: var(--line);
		color: var(--color-text);
	}

	.client-list {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		border: var(--line-quiet);
		border-radius: var(--radius-item);
		overflow: hidden;
	}

	.client-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		min-block-size: var(--size-touch);
		padding: var(--space-s) var(--space-m);
		border-block-end: var(--line-quiet);
		letter-spacing: normal;
		text-transform: none;
		cursor: pointer;
	}

	.client-row:last-child {
		border-block-end: 0;
	}

	.client-row:has(input:checked) {
		outline: var(--line-strong);
		outline-offset: -2px;
		border-radius: var(--radius-item);
	}

	.client-row:has(input:focus-visible) {
		outline: var(--focus-outline);
	}

	.client-name {
		font-size: var(--font-size-body);
		font-weight: 600;
	}

	.client-empty {
		padding: var(--space-m);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}

	.new-client {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--space-s);
		padding: var(--space-m);
		border: var(--line);
		border-radius: var(--radius-item);
	}

	.span {
		grid-column: 1 / -1;
	}

	.money {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-l);
		align-items: flex-start;
	}

	.money-fields {
		display: flex;
		flex: 1 1 16rem;
		flex-direction: column;
		gap: var(--space-m);
	}

	.money :global(.price-box) {
		flex: 1 1 16rem;
	}

	.euro {
		display: flex;
		align-items: baseline;
		gap: var(--space-xs);
		border-block-end: var(--line-strong);
	}

	.euro > span:first-child {
		font-size: 1.5rem;
		font-weight: 500;
	}

	.euro input {
		flex: 1;
		min-inline-size: 0;
		border: 0 !important;
	}

	.dates {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--space-s);
	}

	.summary {
		display: flex;
		flex-direction: column;
		margin: 0;
		border: var(--line);
		border-radius: var(--radius-item);
	}

	.summary div {
		display: flex;
		align-items: center;
		gap: var(--space-s);
		padding: var(--space-s) var(--space-m);
		border-block-end: var(--line-quiet);
	}

	.summary div:last-child {
		border-block-end: 0;
	}

	dt {
		flex: none;
		inline-size: 8.5rem;
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	dd {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--space-xs);
		margin: 0;
		font-size: var(--font-size-small);
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.dot {
		flex: none;
		inline-size: 0.875rem;
		block-size: 0.875rem;
		border-radius: 50%;
	}

	.edit {
		min-block-size: var(--size-touch);
		padding-inline: var(--space-xs);
		border: 0;
		background: transparent;
		font-size: var(--font-size-agenda-meta);
		text-decoration: underline;
		cursor: pointer;
	}

	.error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.new-project-actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}
</style>
