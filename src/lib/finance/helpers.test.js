import { describe, expect, it } from 'vitest'
import {
	countedBetween,
	expenseCost,
	invoiceState,
	korProgress,
	openAmount,
	openQuarter,
	parseQuarter,
	parseYear,
	perMonth,
	previousQuarter,
	quarterDueDate,
	quarterLabel,
	quarterParam,
	quarterRange,
	taxReserve,
	totals,
	vatReturn,
	vatTreatmentFor
} from './helpers.js'

const rules = {
	btw_rate_standard: 21,
	btw_rate_reduced: 9,
	btw_rate_zero: 0,
	kor_turnover_limit: 20000
}

/** @param {Partial<import('./helpers.js').Invoice>} extra */
const invoice = (extra) => ({
	status: 'sent',
	issue_date: '2026-11-10',
	subtotal: 1000,
	vat_treatment: /** @type {const} */ ('standard'),
	country: 'NL',
	lines: [{ quantity: 1, unit_price: 1000, vat_rate: 21 }],
	...extra
})

/** @param {Partial<import('./helpers.js').Expense>} extra */
const expense = (extra) => ({ date: '2026-11-12', amount_excl_vat: 100, vat_amount: 21, ...extra })

describe('vatTreatmentFor', () => {
	it('gives standard in the Netherlands and kor with the KOR', () => {
		expect(vatTreatmentFor({ country: 'NL', btwNumber: null, usesKor: false })).toBe('standard')
		expect(vatTreatmentFor({ country: null, btwNumber: null, usesKor: true })).toBe('kor')
	})

	it('keeps reverse charge and outside the EU, also with the KOR', () => {
		expect(vatTreatmentFor({ country: 'de', btwNumber: 'DE123', usesKor: true })).toBe(
			'reverse_charge'
		)
		expect(vatTreatmentFor({ country: 'US', btwNumber: null, usesKor: true })).toBe('outside_eu')
	})

	it('charges btw to an EU client without a btw number, or none with the KOR', () => {
		expect(vatTreatmentFor({ country: 'BE', btwNumber: null, usesKor: false })).toBe('standard')
		expect(vatTreatmentFor({ country: 'BE', btwNumber: null, usesKor: true })).toBe('kor')
	})
})

describe('totals', () => {
	it('never counts drafts and lets a credit factuur lower the income', () => {
		const result = totals({
			invoices: [
				invoice({}),
				invoice({ status: 'paid', subtotal: 500 }),
				invoice({ status: 'draft', subtotal: 9999 }),
				invoice({ subtotal: -200 })
			],
			expenses: [expense({})],
			usesKor: false
		})
		expect(result).toEqual({ income: 1300, costs: 100, profit: 1200 })
	})

	it('counts costs incl. btw with the KOR', () => {
		expect(expenseCost(expense({}), true)).toBe(121)
		expect(expenseCost(expense({}), false)).toBe(100)
		expect(totals({ invoices: [], expenses: [expense({})], usesKor: true }).costs).toBe(121)
	})

	it('keeps only counted facturen in the period', () => {
		const list = [
			invoice({ issue_date: '2026-09-30' }),
			invoice({ issue_date: '2026-10-01' }),
			invoice({ issue_date: '2026-10-02', status: 'draft' }),
			invoice({ issue_date: null })
		]
		expect(countedBetween(list, '2026-10-01', '2027-01-01')).toHaveLength(1)
	})
})

describe('perMonth', () => {
	it('puts income and costs in their month', () => {
		const months = perMonth({
			year: 2026,
			invoices: [invoice({ issue_date: '2026-01-15' }), invoice({ issue_date: '2026-11-03' })],
			expenses: [expense({ date: '2026-11-20' })],
			usesKor: false
		})
		expect(months).toHaveLength(12)
		expect(months[0]).toEqual({ month: 1, income: 1000, costs: 0 })
		expect(months[10]).toEqual({ month: 11, income: 1000, costs: 100 })
		expect(months[5]).toEqual({ month: 6, income: 0, costs: 0 })
	})
})

describe('taxReserve', () => {
	it('takes the percentage of the profit, nothing on a loss, null without a percentage', () => {
		expect(taxReserve(10000, 30)).toBe(3000)
		expect(taxReserve(-500, 30)).toBe(0)
		expect(taxReserve(10000, null)).toBeNull()
	})
})

describe('quarters', () => {
	it('opens on the previous quarter during the first month of a new one', () => {
		expect(openQuarter('2027-01-15')).toEqual({ year: 2026, quarter: 4 })
		expect(openQuarter('2026-04-30')).toEqual({ year: 2026, quarter: 1 })
		expect(openQuarter('2026-05-01')).toEqual({ year: 2026, quarter: 2 })
		expect(openQuarter('2026-12-22')).toEqual({ year: 2026, quarter: 4 })
	})

	it('is due on the last day of the month after the quarter', () => {
		expect(quarterDueDate({ year: 2026, quarter: 1 })).toBe('2026-04-30')
		expect(quarterDueDate({ year: 2026, quarter: 2 })).toBe('2026-07-31')
		expect(quarterDueDate({ year: 2026, quarter: 3 })).toBe('2026-10-31')
		expect(quarterDueDate({ year: 2026, quarter: 4 })).toBe('2027-01-31')
	})

	it('knows its range, label and url', () => {
		expect(quarterRange({ year: 2026, quarter: 4 })).toEqual({
			start: '2026-10-01',
			end: '2027-01-01'
		})
		expect(previousQuarter({ year: 2026, quarter: 1 })).toEqual({ year: 2025, quarter: 4 })
		expect(quarterLabel({ year: 2026, quarter: 4 })).toBe('Q4 2026')
		expect(quarterParam({ year: 2026, quarter: 4 })).toBe('2026-q4')
		expect(parseQuarter('2025-q2', { year: 2026, quarter: 4 })).toEqual({ year: 2025, quarter: 2 })
		expect(parseQuarter('2025-q7', { year: 2026, quarter: 4 })).toEqual({ year: 2026, quarter: 4 })
		expect(parseYear('2025', 2026)).toBe(2025)
		expect(parseYear('soon', 2026)).toBe(2026)
	})
})

describe('vatReturn', () => {
	it('splits mixed btw rates over 1a, 1b and 1e', () => {
		const result = vatReturn({
			invoices: [
				invoice({
					lines: [
						{ quantity: 2, unit_price: 500, vat_rate: 21 },
						{ quantity: 1, unit_price: 200, vat_rate: 9 },
						{ quantity: 1, unit_price: 50, vat_rate: 0 }
					]
				})
			],
			expenses: [expense({ vat_amount: 42 })],
			rules
		})
		expect(result.boxes['1a']).toEqual({ amount: 1000, vat: 210 })
		expect(result.boxes['1b']).toEqual({ amount: 200, vat: 18 })
		expect(result.boxes['1e']).toEqual({ amount: 50 })
		expect(result.boxes['5b']).toEqual({ vat: 42 })
		expect(result.charged).toBe(228)
		expect(result.total).toBe(186)
	})

	it('lets a credit factuur lower the boxes', () => {
		const result = vatReturn({
			invoices: [
				invoice({}),
				invoice({ lines: [{ quantity: 1, unit_price: -400, vat_rate: 21 }] })
			],
			expenses: [],
			rules
		})
		expect(result.boxes['1a']).toEqual({ amount: 600, vat: 126 })
	})

	it('puts reverse charge to the EU in 3b and outside the EU in no box', () => {
		const result = vatReturn({
			invoices: [
				invoice({ vat_treatment: 'reverse_charge', country: 'DE' }),
				invoice({ vat_treatment: 'outside_eu', country: 'US' })
			],
			expenses: [],
			rules
		})
		expect(result.boxes['3b']).toEqual({ amount: 1000 })
		expect(result.boxes['1a']).toEqual({ amount: 0, vat: 0 })
		expect(result.outsideEu).toBe(1000)
		expect(result.total).toBe(0)
	})

	it('leaves out drafts and KOR facturen', () => {
		const result = vatReturn({
			invoices: [invoice({ status: 'draft' }), invoice({ vat_treatment: 'kor' })],
			expenses: [],
			rules
		})
		expect(result.charged).toBe(0)
		expect(result.outsideEu).toBe(0)
	})

	it('gives btw back when the costs had more btw', () => {
		const result = vatReturn({ invoices: [], expenses: [expense({ vat_amount: 63 })], rules })
		expect(result.total).toBe(-63)
	})

	it('is all zero for an empty quarter', () => {
		const result = vatReturn({ invoices: [], expenses: [], rules })
		expect(result.total).toBe(0)
		expect(result.outsideEu).toBe(0)
		expect(
			Object.values(result.boxes).every((box) => Object.values(box).every((v) => v === 0))
		).toBe(true)
	})
})

describe('korProgress', () => {
	it('warns from 80% of the limit', () => {
		expect(korProgress(15000, 20000)).toMatchObject({ share: 0.75, warn: false, over: false })
		expect(korProgress(16000, 20000)).toMatchObject({ share: 0.8, warn: true, over: false })
		expect(korProgress(21000, 20000)).toMatchObject({ warn: true, over: true })
	})

	it('has nothing to compare without a limit', () => {
		expect(korProgress(5000, undefined)).toMatchObject({ limit: null, warn: false })
	})
})

describe('openAmount', () => {
	it('adds what is sent and not paid, a credit factuur lowers it', () => {
		expect(
			openAmount([
				{ status: 'sent', total: 1210 },
				{ status: 'paid', total: 500 },
				{ status: 'draft', total: 300 },
				{ status: 'sent', total: -121 }
			])
		).toBe(1089)
	})
})

describe('invoiceState', () => {
	it('says where a factuur is', () => {
		expect(invoiceState({ status: 'draft', is_overdue: false, days_overdue: null })).toBe('Draft')
		expect(invoiceState({ status: 'sent', is_overdue: false, days_overdue: null })).toBe(
			'Sent, not paid yet'
		)
		expect(invoiceState({ status: 'sent', is_overdue: true, days_overdue: 1 })).toBe(
			'1 day overdue'
		)
		expect(invoiceState({ status: 'sent', is_overdue: true, days_overdue: 3 })).toBe(
			'3 days overdue'
		)
		expect(invoiceState({ status: 'paid', is_overdue: false, days_overdue: null })).toBe('Paid')
	})
})
