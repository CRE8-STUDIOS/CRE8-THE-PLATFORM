import { loadRules } from '#lib/server/guide.js'
import { BTW_RULES, fallbackYear } from '#lib/guide/rules.js'
import {
	loadCountedInvoices,
	loadExpenses,
	loadFinanceProfile,
	loadVatReturn
} from '#lib/server/finance.js'
import {
	korProgress,
	nextQuarter,
	openQuarter,
	parseQuarter,
	previousQuarter,
	quarterDueDate,
	quarterLabel,
	quarterOf,
	quarterParam,
	taxReserve,
	totals
} from '#lib/finance/helpers.js'
import { todayIn } from '#lib/utils/dates.js'

const link = (/** @type {import('#lib/finance/helpers.js').Quarter} */ quarter) => ({
	href: `?q=${quarterParam(quarter)}`,
	text: quarterLabel(quarter)
})

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, url }) => {
	const { supabase, timezone } = locals
	const today = todayIn(timezone)
	const quarter = parseQuarter(url.searchParams.get('q'), openQuarter(today))
	const current = quarterOf(today)
	const next = nextQuarter(quarter)
	const year = { start: `${quarter.year}-01-01`, end: `${quarter.year + 1}-01-01` }

	const [profile, { rules, years }] = await Promise.all([
		loadFinanceProfile(supabase, locals.user?.id ?? ''),
		loadRules(supabase, quarter.year)
	])
	const [vat, invoices, expenses] = await Promise.all([
		profile.usesKor ? null : loadVatReturn(supabase, quarter, rules),
		loadCountedInvoices(supabase, year),
		loadExpenses(supabase, year)
	])
	const yearTotals = totals({ invoices, expenses, usesKor: profile.usesKor })

	return {
		quarter: quarterLabel(quarter),
		year: quarter.year,
		previous: link(previousQuarter(quarter)),
		next:
			next.year < current.year || (next.year === current.year && next.quarter <= current.quarter)
				? link(next)
				: null,
		dueDate: quarterDueDate(quarter),
		usesKor: profile.usesKor,
		rulesFrom: fallbackYear(
			years,
			profile.usesKor ? ['kor_turnover_limit'] : BTW_RULES,
			quarter.year
		),
		rates: {
			standard: rules.btw_rate_standard ?? null,
			reduced: rules.btw_rate_reduced ?? null,
			zero: rules.btw_rate_zero ?? null
		},
		vat,
		kor: profile.usesKor ? korProgress(yearTotals.income, rules.kor_turnover_limit) : null,
		reservePercent: profile.reservePercent,
		reserve: taxReserve(yearTotals.profit, profile.reservePercent)
	}
}
