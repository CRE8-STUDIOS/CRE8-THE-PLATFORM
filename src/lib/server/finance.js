import { COUNTED_STATUSES, openQuarter, quarterRange, vatReturn } from '#lib/finance/helpers.js'

/**
 * @typedef {import('#lib/server/guide.js').Supabase} Supabase
 * @typedef {import('#lib/finance/helpers.js').Quarter} Quarter
 * @typedef {import('#lib/guide/rules.js').Rules} Rules
 */

/** The finance settings of the profile */
export const loadFinanceProfile = async (
	/** @type {Supabase} */ supabase,
	/** @type {string} */ userId
) => {
	const { data } = await supabase
		.from('profiles')
		.select('uses_kor, tax_reserve_percent')
		.eq('id', userId)
		.single()
	return {
		usesKor: data?.uses_kor ?? false,
		reservePercent: data?.tax_reserve_percent ?? null
	}
}

/**
 * The sent and paid facturen with an issue date in the period, with their lines
 * and the country of the client. The country on the factuur itself goes first.
 * @param {Supabase} supabase
 * @param {{ start: string, end: string }} range
 */
export const loadCountedInvoices = async (supabase, { start, end }) => {
	const { data } = await supabase
		.from('invoices')
		.select(
			'id, status, issue_date, subtotal, vat_treatment, client_details, clients(country), invoice_lines(quantity, unit_price, vat_rate)'
		)
		.in('status', [...COUNTED_STATUSES])
		.gte('issue_date', start)
		.lt('issue_date', end)

	return (data ?? []).map(({ client_details, clients, invoice_lines, ...invoice }) => ({
		...invoice,
		country:
			/** @type {{ country?: string | null } | null} */ (client_details)?.country ??
			clients?.country ??
			null,
		lines: invoice_lines ?? []
	}))
}

/** The expenses with a date in the period */
export const loadExpenses = async (
	/** @type {Supabase} */ supabase,
	/** @type {{ start: string, end: string }} */ { start, end }
) => {
	const { data } = await supabase
		.from('expenses')
		.select('date, amount_excl_vat, vat_amount')
		.gte('date', start)
		.lt('date', end)
	return data ?? []
}

/**
 * The btw return of one quarter.
 * @param {Supabase} supabase
 * @param {Quarter} quarter
 * @param {Rules} rules
 */
export const loadVatReturn = async (supabase, quarter, rules) => {
	const range = quarterRange(quarter)
	const [invoices, expenses] = await Promise.all([
		loadCountedInvoices(supabase, range),
		loadExpenses(supabase, range)
	])
	return vatReturn({ invoices, expenses, rules })
}

/**
 * The btw to set aside: what is still to pay for the latest quarter with a
 * return due. Nothing with the KOR, and nothing when you get btw back.
 * @param {Supabase} supabase
 * @param {{ today: string, usesKor: boolean, rules: Rules }} options
 */
export const loadVatToSetAside = async (supabase, { today, usesKor, rules }) => {
	const quarter = openQuarter(today)
	if (usesKor) return { quarter, amount: 0 }
	const { total } = await loadVatReturn(supabase, quarter, rules)
	return { quarter, amount: Math.max(0, total) }
}

/** The facturen that are sent and not paid yet, overdue first */
export const loadOpenInvoices = async (/** @type {Supabase} */ supabase) => {
	const { data } = await supabase
		.from('invoice_overview')
		.select('id, invoice_number, total, due_date, is_overdue, days_overdue, client_details')
		.eq('status', 'sent')
		.order('due_date', { nullsFirst: false })

	return (data ?? [])
		.map(({ client_details, ...invoice }) => {
			const client = /** @type {{ company?: string | null, name?: string | null } | null} */ (
				client_details
			)
			return { ...invoice, client: client?.company || client?.name || 'Client' }
		})
		.sort((a, b) => Number(Boolean(b.is_overdue)) - Number(Boolean(a.is_overdue)))
}
