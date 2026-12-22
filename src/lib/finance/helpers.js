/**
 * Pure helpers for finance: which facturen count, totals per year and month,
 * the btw return per quarter and the KOR limit. No database calls, so they are easy to test.
 *
 * Rules for every amount:
 * only facturen that are sent or paid count, by issue date, never drafts.
 * Credit facturen have negative lines, so they lower the totals.
 * Income is excl. btw. With the KOR, costs count incl. btw, because that btw cannot be reclaimed.
 */
import { EU_COUNTRIES } from '#lib/utils/constants.js'

/**
 * @typedef {'standard' | 'kor' | 'reverse_charge' | 'outside_eu'} VatTreatment
 * @typedef {{ quantity: number, unit_price: number, vat_rate: number }} Line
 * @typedef {{ status: string | null, issue_date: string | null, subtotal: number | null, vat_treatment?: VatTreatment | null, country?: string | null, lines?: Line[] }} Invoice
 * @typedef {{ date: string, amount_excl_vat: number, vat_amount: number }} Expense
 * @typedef {{ year: number, quarter: number }} Quarter
 * @typedef {import('#lib/guide/rules.js').Rules} Rules
 */

/** The share of the KOR limit from which the tax page warns */
export const KOR_WARNING_SHARE = 0.8

export const COUNTED_STATUSES = /** @type {const} */ (['sent', 'paid'])

const cents = (/** @type {number} */ value) => Math.round(value * 100) / 100
const total = (/** @type {number[]} */ values) =>
	cents(values.reduce((sum, value) => sum + value, 0))
const pad = (/** @type {number} */ value) => String(value).padStart(2, '0')

/** A factuur counts once it is sent or paid, never as a draft */
export const counts = (/** @type {{ status: string | null }} */ invoice) =>
	COUNTED_STATUSES.includes(/** @type {any} */ (invoice.status))

/** The counted facturen with an issue date from start up to, not including, end */
export const countedBetween = (
	/** @type {Invoice[]} */ invoices,
	/** @type {string} */ start,
	/** @type {string} */ end
) =>
	invoices.filter(
		(invoice) =>
			counts(invoice) &&
			invoice.issue_date &&
			invoice.issue_date >= start &&
			invoice.issue_date < end
	)

/**
 * The btw treatment of a new factuur for this client. With the KOR a factuur that
 * would be standard gets no btw; reverse charge and outside the EU stay as they are.
 * @param {{ country: string | null, btwNumber: string | null, usesKor: boolean }} client
 * @returns {VatTreatment}
 */
export const vatTreatmentFor = ({ country, btwNumber, usesKor }) => {
	const code = (country ?? 'NL').toUpperCase()
	const treatment =
		code === 'NL'
			? 'standard'
			: EU_COUNTRIES.includes(code)
				? btwNumber
					? 'reverse_charge'
					: 'standard'
				: 'outside_eu'
	return treatment === 'standard' && usesKor ? 'kor' : treatment
}

/** What an expense costs you: excl. btw, or incl. btw with the KOR */
export const expenseCost = (/** @type {Expense} */ expense, /** @type {boolean} */ usesKor) =>
	Number(expense.amount_excl_vat) + (usesKor ? Number(expense.vat_amount) : 0)

/**
 * Income, costs and profit over the facturen and expenses given.
 * @param {{ invoices: Invoice[], expenses: Expense[], usesKor: boolean }} input
 */
export const totals = ({ invoices, expenses, usesKor }) => {
	const income = total(invoices.filter(counts).map((invoice) => Number(invoice.subtotal ?? 0)))
	const costs = total(expenses.map((expense) => expenseCost(expense, usesKor)))
	return { income, costs, profit: cents(income - costs) }
}

/**
 * Income and costs for each month of a year, January first.
 * @param {{ year: number, invoices: Invoice[], expenses: Expense[], usesKor: boolean }} input
 */
export const perMonth = ({ year, invoices, expenses, usesKor }) =>
	Array.from({ length: 12 }, (_, index) => {
		const month = `${year}-${pad(index + 1)}`
		const { income, costs } = totals({
			invoices: invoices.filter((invoice) => invoice.issue_date?.startsWith(month)),
			expenses: expenses.filter((expense) => expense.date.startsWith(month)),
			usesKor
		})
		return { month: index + 1, income, costs }
	})

/** The income tax to set aside: a percentage of the profit, null when no percentage is set */
export const taxReserve = (/** @type {number} */ profit, /** @type {number | null} */ percent) =>
	percent === null ? null : cents((Math.max(0, profit) * percent) / 100)

/** The quarter a date falls in */
export const quarterOf = (/** @type {string} */ ymd) => ({
	year: Number(ymd.slice(0, 4)),
	quarter: Math.floor((Number(ymd.slice(5, 7)) - 1) / 3) + 1
})

export const previousQuarter = (/** @type {Quarter} */ { year, quarter }) =>
	quarter === 1 ? { year: year - 1, quarter: 4 } : { year, quarter: quarter - 1 }

export const nextQuarter = (/** @type {Quarter} */ { year, quarter }) =>
	quarter === 4 ? { year: year + 1, quarter: 1 } : { year, quarter: quarter + 1 }

/** The first day of the quarter, and the first day of the next one */
export const quarterRange = (/** @type {Quarter} */ quarter) => {
	const next = nextQuarter(quarter)
	return {
		start: `${quarter.year}-${pad(quarter.quarter * 3 - 2)}-01`,
		end: `${next.year}-${pad(next.quarter * 3 - 2)}-01`
	}
}

/** "Q4 2026" */
export const quarterLabel = (/** @type {Quarter} */ { year, quarter }) => `Q${quarter} ${year}`

/** "2026-q4", for the url */
export const quarterParam = (/** @type {Quarter} */ { year, quarter }) => `${year}-q${quarter}`

/** Reads "2026-q4" from the url, or gives the fallback */
export const parseQuarter = (
	/** @type {string | null} */ value,
	/** @type {Quarter} */ fallback
) => {
	const match = /^(\d{4})-q([1-4])$/.exec(value ?? '')
	return match ? { year: Number(match[1]), quarter: Number(match[2]) } : fallback
}

/** Reads a year from the url, or gives the fallback */
export const parseYear = (/** @type {string | null} */ value, /** @type {number} */ fallback) =>
	/^\d{4}$/.test(value ?? '') ? Number(value) : fallback

/**
 * The quarter the tax page opens on. During the first month of a quarter
 * the return of the previous one is still due, so it opens on that one.
 */
export const openQuarter = (/** @type {string} */ today) => {
	const current = quarterOf(today)
	return (Number(today.slice(5, 7)) - 1) % 3 === 0 ? previousQuarter(current) : current
}

/** The last day to file and pay: the last day of the month after the quarter */
export const quarterDueDate = (/** @type {Quarter} */ quarter) => {
	const { end } = quarterRange(quarter)
	const [year, month] = end.split('-').map(Number)
	return `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month, 0)).getUTCDate())}`
}

const lineBase = (/** @type {Line} */ line) => Number(line.quantity) * Number(line.unit_price)

const isForeignEu = (/** @type {string | null | undefined} */ country) => {
	const code = (country ?? 'NL').toUpperCase()
	return code !== 'NL' && EU_COUNTRIES.includes(code)
}

/**
 * The boxes of the btw return for the facturen and expenses of one quarter.
 * The rates come from the tax rules. Outside the EU facturen are in no box,
 * they come back as their own amount. KOR facturen are in no box at all.
 * @param {{ invoices: Invoice[], expenses: Expense[], rules: Rules }} input
 */
export const vatReturn = ({ invoices, expenses, rules }) => {
	/** @type {Record<'1a' | '1b' | '1e' | '3b', number[]>} */
	const bases = { '1a': [], '1b': [], '1e': [], '3b': [] }
	/** @type {number[]} */
	const outside = []

	/** @type {Record<number, '1a' | '1b' | '1e'>} */
	const boxByRate = {}
	if (rules.btw_rate_standard !== undefined) boxByRate[rules.btw_rate_standard] = '1a'
	if (rules.btw_rate_reduced !== undefined) boxByRate[rules.btw_rate_reduced] = '1b'
	if (rules.btw_rate_zero !== undefined) boxByRate[rules.btw_rate_zero] = '1e'

	for (const invoice of invoices.filter(counts)) {
		const lines = invoice.lines ?? []
		const sum = lines.map(lineBase)
		if (invoice.vat_treatment === 'standard') {
			for (const line of lines) {
				const box = boxByRate[Number(line.vat_rate)]
				if (box) bases[box].push(lineBase(line))
			}
		} else if (invoice.vat_treatment === 'reverse_charge') {
			if (isForeignEu(invoice.country)) bases['3b'].push(...sum)
			else if ((invoice.country ?? 'NL').toUpperCase() === 'NL') bases['1e'].push(...sum)
			else outside.push(...sum)
		} else if (invoice.vat_treatment === 'outside_eu') {
			outside.push(...sum)
		}
	}

	const vatOn = (/** @type {number} */ base, /** @type {number | undefined} */ rate) =>
		cents((base * (rate ?? 0)) / 100)
	const base1a = total(bases['1a'])
	const base1b = total(bases['1b'])
	const boxes = {
		'1a': { amount: base1a, vat: vatOn(base1a, rules.btw_rate_standard) },
		'1b': { amount: base1b, vat: vatOn(base1b, rules.btw_rate_reduced) },
		'1e': { amount: total(bases['1e']) },
		'3b': { amount: total(bases['3b']) },
		'5b': { vat: total(expenses.map((expense) => Number(expense.vat_amount))) }
	}
	const charged = cents(boxes['1a'].vat + boxes['1b'].vat)

	return {
		boxes,
		charged,
		outsideEu: total(outside),
		total: cents(charged - boxes['5b'].vat)
	}
}

/**
 * Turnover this year against the KOR limit, with a warning from 80%.
 * Without a limit in the tax rules there is nothing to compare.
 */
export const korProgress = (
	/** @type {number} */ turnover,
	/** @type {number | undefined} */ limit
) => {
	if (!limit) return { turnover, limit: null, share: null, warn: false, over: false }
	const share = turnover / limit
	return { turnover, limit, share, warn: share >= KOR_WARNING_SHARE, over: turnover > limit }
}

/** What a client still has to pay: sent facturen, credit facturen lower it */
export const openAmount = (
	/** @type {{ status: string | null, total: number | null }[]} */ invoices
) =>
	total(
		invoices.filter(({ status }) => status === 'sent').map((invoice) => Number(invoice.total ?? 0))
	)

/** "Paid", "Sent, not paid yet", "3 days overdue" or "Draft" */
export const invoiceState = (
	/** @type {{ status: string | null, is_overdue: boolean | null, days_overdue: number | null }} */ invoice
) =>
	invoice.is_overdue
		? `${invoice.days_overdue} ${invoice.days_overdue === 1 ? 'day' : 'days'} overdue`
		: invoice.status === 'paid'
			? 'Paid'
			: invoice.status === 'sent'
				? 'Sent, not paid yet'
				: 'Draft'
