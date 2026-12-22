/**
 * Pure helpers for projects: who a project is for, its workflow progress,
 * the next step and the money lines. No database calls, so they are easy to test.
 */

/** @typedef {'document' | 'client_approval' | 'appointment' | 'payment' | 'checkbox' | 'board_tasks'} StepType */
/** @typedef {{ id: string, label: string, step_type: StepType, position: number, completed_at: string | null }} Step */

export const STEP_TYPES = /** @type {const} */ ([
	'document',
	'client_approval',
	'appointment',
	'payment',
	'checkbox',
	'board_tasks'
])

/** @type {Record<StepType, string>} */
export const STEP_TYPE_LABELS = {
	document: 'Document',
	client_approval: 'Client approval',
	appointment: 'Appointment',
	payment: 'Payment',
	checkbox: 'Checkbox',
	board_tasks: 'Tasks from board'
}

/** The tab a step opens, by its type */
/** @type {Record<StepType, string | null>} */
export const STEP_TAB = {
	document: 'docs',
	client_approval: 'docs',
	appointment: null,
	payment: 'money',
	checkbox: null,
	board_tasks: 'board'
}

/**
 * Where a step goes when you click it. The Briefing and Debriefing steps open
 * their document straight away; other steps open the tab of their type.
 * @param {{ label: string, step_type: StepType }} step
 * @param {string} base the project address, like /projects/123
 */
export const stepHref = (step, base) => {
	const name = step.label.trim().toLowerCase()
	if (name === 'briefing' || name === 'debriefing') return `${base}/docs/${name}`
	if (name === 'quote' || name === 'offerte') return `${base}/quote`
	if (name === 'contract') return `${base}/contract`
	const tab = STEP_TAB[step.step_type]
	return tab ? `${base}/${tab}` : null
}

/** The workflow a freelancer starts with when they did not set their own */
export const DEFAULT_WORKFLOW = /** @type {{ label: string, step_type: StepType }[]} */ ([
	{ label: 'Briefing', step_type: 'document' },
	{ label: 'Debriefing', step_type: 'client_approval' },
	{ label: 'Quote', step_type: 'client_approval' },
	{ label: 'Contract', step_type: 'client_approval' },
	{ label: 'Work', step_type: 'board_tasks' },
	{ label: 'Invoice', step_type: 'payment' }
])

/** Steps that only make sense when someone pays you */
const MONEY_STEPS = new Set(['quote', 'invoice', 'contract'])

/**
 * The workflow for a new project: the freelancer's own, or the default.
 * Collab and personal projects leave out the money steps.
 * @param {unknown} saved
 * @param {'client' | 'collab' | 'personal'} projectType
 */
export const startWorkflow = (saved, projectType) => {
	const steps = Array.isArray(saved) && saved.length ? validSteps(saved) : DEFAULT_WORKFLOW
	const list = steps.length ? steps : DEFAULT_WORKFLOW
	if (projectType === 'client') return list
	return list.filter(
		(step) => step.step_type !== 'payment' && !MONEY_STEPS.has(step.label.toLowerCase())
	)
}

/** Keeps only steps with a label and a known type */
export const validSteps = (/** @type {unknown[]} */ steps) =>
	steps
		.filter(
			(step) =>
				step &&
				typeof step === 'object' &&
				typeof (/** @type {any} */ (step).label) === 'string' &&
				/** @type {any} */ (step).label.trim() !== '' &&
				STEP_TYPES.includes(/** @type {any} */ (step).step_type)
		)
		.map((step) => ({
			label: /** @type {any} */ (step).label.trim().slice(0, 60),
			step_type: /** @type {StepType} */ (/** @type {any} */ (step).step_type)
		}))

/**
 * Who a project is for, in one line.
 * @param {{ project_type?: string | null, collab_name?: string | null, clients?: { name: string } | null }} project
 */
export const whoText = (project) => {
	if (project.project_type === 'personal') return 'Just for me'
	if (project.project_type === 'collab')
		return project.collab_name ? `Collab with ${project.collab_name}` : 'Collab'
	return project.clients?.name ? `for ${project.clients.name}` : 'No client yet'
}

/** "15 Feb 2027" */
export const shortDate = (/** @type {string} */ ymd) =>
	new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(`${ymd}T12:00:00Z`))

/** "15 feb", the way the agenda shows a deadline next to a title */
export const deadlineShort = (/** @type {string} */ ymd) =>
	new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
		.format(new Date(`${ymd}T12:00:00Z`))
		.toLowerCase()

/** Whole days from today until a date, negative when it passed */
export const daysUntil = (/** @type {string} */ ymd, /** @type {string} */ today) =>
	Math.round(
		(new Date(`${ymd}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86_400_000
	)

/**
 * How far a project is. Done steps count fully, the current step half,
 * the board step counts the share of done tasks.
 * @param {Step[]} steps
 * @param {{ done: number, total: number }} tasks
 */
export const workflowProgress = (steps, tasks) => {
	const current = currentStep(steps)
	const parts = steps.map((step) => {
		if (step.completed_at) return 1
		if (step.step_type === 'board_tasks') return tasks.total ? tasks.done / tasks.total : 0
		return step.id === current?.id ? 0.5 : 0
	})
	const percent = steps.length
		? Math.round((parts.reduce((sum, part) => sum + part, 0) / steps.length) * 100)
		: 0
	return {
		percent,
		parts: parts.map((part) => Math.round(part * 100)),
		done: steps.filter((step) => step.completed_at).length,
		total: steps.length
	}
}

/** The first step that is not done */
export const currentStep = (/** @type {Step[]} */ steps) =>
	[...steps].sort((a, b) => a.position - b.position).find((step) => !step.completed_at) ?? null

/**
 * Price, hours and what that means per hour. Everything excl. btw.
 * @param {{ price_type: string, price: number | null, estimated_hours: number | null }} project
 * @param {number} hours clocked on the project
 * @param {{ vatRate: number, usesKor: boolean, reservePercent: number | null }} settings
 */
export const moneyLines = (project, hours, settings) => {
	const rate = project.price ?? 0
	const total =
		project.price_type === 'hourly'
			? rate * (project.estimated_hours ?? hours)
			: project.price_type === 'fixed'
				? rate
				: null
	const perHour =
		project.price_type === 'fixed' && total && hours > 0
			? Math.round((total / hours) * 100) / 100
			: project.price_type === 'hourly'
				? rate
				: null
	const vatRate = settings.usesKor ? 0 : settings.vatRate
	return {
		total,
		perHour,
		vat: total === null ? null : Math.round(total * vatRate) / 100,
		reserve:
			total === null || settings.reservePercent === null
				? null
				: Math.round(total * settings.reservePercent) / 100
	}
}

/**
 * What the client pays for a price excl. btw.
 * @param {number} amount
 * @param {{ vatRate: number, usesKor: boolean }} settings
 */
export const withVat = (amount, settings) => {
	const vatRate = settings.usesKor ? 0 : settings.vatRate
	const vat = Math.round(amount * vatRate) / 100
	return { excl: amount, vat, incl: Math.round((amount + vat) * 100) / 100, vatRate }
}

/**
 * What the assistant says on the overview, and the one button under it.
 * @param {{
 *   step: Step | null,
 *   nothingDone: boolean,
 *   client: string | null,
 *   tasks: { done: number, total: number, nextTitle: string | null },
 *   waiting: { what: 'quote' | 'contract' | 'request', days: number } | null,
 *   base: string
 * }} context
 * @returns {{ kicker: string, text: string, action: { label: string, href: string, strong: boolean } | null }}
 */
export const nextStepMessage = ({ step, nothingDone, client, tasks, waiting, base }) => {
	const who = client ?? 'your client'
	const ago = (/** @type {number} */ days) =>
		days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`

	if (waiting) {
		const what = {
			quote: 'accepted the quote',
			contract: 'signed the contract',
			request: 'answered your request'
		}
		return {
			kicker: `Waiting on ${who}`,
			text: `${who} hasn't ${what[waiting.what]} yet. Sent ${ago(waiting.days)}.`,
			action: {
				label: 'Send a reminder',
				href:
					waiting.what === 'contract'
						? `${base}/contract`
						: waiting.what === 'request'
							? `${base}/requests`
							: `${base}/quote`,
				strong: false
			}
		}
	}
	if (!step)
		return {
			kicker: 'All steps done',
			text: 'Every step is done. Time to wrap up: compare your hours, ask for a review and add it to your portfolio.',
			action: null
		}

	const kicker = nothingDone ? "Let's start" : 'Next step'
	const href = stepHref(step, base) ?? base

	if (step.step_type === 'document')
		return {
			kicker,
			text: nothingDone
				? `First things first: write down the ${step.label.toLowerCase()}. What does ${who} want?`
				: `Time for the ${step.label.toLowerCase()}.`,
			action: { label: `Write the ${step.label.toLowerCase()}`, href, strong: true }
		}
	if (step.step_type === 'client_approval')
		return {
			kicker,
			text: `Next up: the ${step.label.toLowerCase()}. Send it to ${who} to approve.`,
			action: { label: `Make the ${step.label.toLowerCase()}`, href, strong: true }
		}
	if (step.step_type === 'board_tasks')
		return {
			kicker,
			text: tasks.total
				? `${tasks.done} of ${tasks.total} tasks done.${tasks.nextTitle ? ` Next: ${tasks.nextTitle}.` : ''}`
				: 'Time to plan the work. Add the tasks to your board.',
			action: { label: 'Open the board', href, strong: true }
		}
	if (step.step_type === 'payment')
		return {
			kicker,
			text: `Time for the ${step.label.toLowerCase()}. Get paid for your work.`,
			action: { label: 'Go to money', href, strong: true }
		}
	if (step.step_type === 'appointment')
		return {
			kicker,
			text: `Next: ${step.label}. Put it in your agenda so you don't forget.`,
			action: { label: 'Plan it', href: '/agenda/add', strong: true }
		}
	return { kicker, text: `Next: ${step.label}. Tick it off when it's done.`, action: null }
}
