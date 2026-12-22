import { loadRules } from '#lib/server/guide.js'
import { BTW_RULES, fallbackYear } from '#lib/guide/rules.js'
import {
	loadCountedInvoices,
	loadExpenses,
	loadFinanceProfile,
	loadOpenInvoices,
	loadVatToSetAside
} from '#lib/server/finance.js'
import {
	openQuarter,
	parseYear,
	perMonth,
	quarterLabel,
	taxReserve,
	totals
} from '#lib/finance/helpers.js'
import { todayIn } from '#lib/utils/dates.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, url }) => {
	const { supabase, timezone } = locals
	const today = todayIn(timezone)
	const thisYear = Number(today.slice(0, 4))
	const year = parseYear(url.searchParams.get('year'), thisYear)
	// In January the btw to set aside is still for the last quarter of the year before
	const rulesYear = openQuarter(today).year
	const range = { start: `${year}-01-01`, end: `${year + 1}-01-01` }

	const [profile, { rules, years }] = await Promise.all([
		loadFinanceProfile(supabase, locals.user?.id ?? ''),
		loadRules(supabase, rulesYear)
	])
	const [invoices, expenses, open, vat] = await Promise.all([
		loadCountedInvoices(supabase, range),
		loadExpenses(supabase, range),
		loadOpenInvoices(supabase),
		loadVatToSetAside(supabase, { today, usesKor: profile.usesKor, rules })
	])

	const yearTotals = totals({ invoices, expenses, usesKor: profile.usesKor })

	return {
		year,
		thisYear,
		usesKor: profile.usesKor,
		rulesYear,
		rulesFrom: profile.usesKor ? null : fallbackYear(years, BTW_RULES, rulesYear),
		totals: yearTotals,
		months: perMonth({ year, invoices, expenses, usesKor: profile.usesKor }),
		setAside: {
			vat: vat.amount,
			vatQuarter: quarterLabel(vat.quarter),
			reservePercent: profile.reservePercent,
			reserve: taxReserve(yearTotals.profit, profile.reservePercent)
		},
		open
	}
}
