import { describe, expect, it, vi } from 'vitest'
import { BTW_RULES, fallbackYear, fillAll, fillRules, formatRule, pickRules } from './rules.js'
import { moneyLessons } from './content.js'
import { openQuarter } from '#lib/finance/helpers.js'

const rules = { kvk_registration_fee: 85.15, kor_turnover_limit: 20000, vpb_rate_high: 25.8 }

describe('tax rules', () => {
	it('formats numbers the Dutch way', () => {
		expect(formatRule(85.15)).toBe('85,15')
		expect(formatRule(20000)).toBe('20.000')
		expect(formatRule(1225)).toBe('1.225')
		expect(formatRule(25.8)).toBe('25,8')
	})

	it('fills known keys and reports missing ones', () => {
		const onMissing = vi.fn()
		expect(fillRules('It costs {kvk_registration_fee} euro.', rules, onMissing)).toBe(
			'It costs 85,15 euro.'
		)
		expect(fillRules('Up to {vpb_bracket} euro.', rules, onMissing)).toBe('Up to ? euro.')
		expect(onMissing).toHaveBeenCalledWith('vpb_bracket')
		expect(fillRules('No numbers here.', rules)).toBe('No numbers here.')
	})

	it('fills a whole lesson and keeps its shape', () => {
		const lesson = fillAll(moneyLessons[1], rules)
		expect(lesson.steps[1].bot[1]).toContain('85,15 euro')
		expect(lesson.steps[1].options[0].next).toBe(2)
	})
})

describe('rules per year', () => {
	// Like the database gives them: up to the year asked for, latest year first
	const all = [
		{ year: 2027, key: 'btw_rate_standard', value: 21 },
		{ year: 2027, key: 'btw_rate_reduced', value: 9 },
		{ year: 2027, key: 'btw_rate_zero', value: 0 },
		{ year: 2027, key: 'zelfstandigenaftrek', value: 900 },
		{ year: 2026, key: 'btw_rate_standard', value: 21 },
		{ year: 2026, key: 'btw_rate_reduced', value: 9 },
		{ year: 2026, key: 'btw_rate_zero', value: 0 },
		{ year: 2026, key: 'zelfstandigenaftrek', value: 1200 },
		{ year: 2026, key: 'kvk_registration_fee', value: 85.15 }
	]
	const upTo = (/** @type {number} */ year) => pickRules(all.filter((row) => row.year <= year))

	it('uses the values of 2027 in 2027 and of 2026 in 2026', () => {
		expect(upTo(2027).rules.zelfstandigenaftrek).toBe(900)
		expect(upTo(2026).rules.zelfstandigenaftrek).toBe(1200)
		expect(fallbackYear(upTo(2027).years, BTW_RULES, 2027)).toBeNull()
	})

	it('falls back per key and says from which year', () => {
		const { rules, years } = upTo(2027)
		expect(rules.kvk_registration_fee).toBe(85.15)
		expect(fallbackYear(years, ['kvk_registration_fee'], 2027)).toBe(2026)
		expect(fallbackYear(upTo(2026).years, BTW_RULES, 2027)).toBe(2026)
	})

	it('says nothing about a key that no year has', () => {
		expect(fallbackYear(upTo(2027).years, ['unknown'], 2027)).toBeNull()
	})

	it('uses the rules of 2026 on 15 January 2027, when Q4 2026 is still due', () => {
		const quarter = openQuarter('2027-01-15')
		expect(quarter).toEqual({ year: 2026, quarter: 4 })
		expect(upTo(quarter.year).years.btw_rate_standard).toBe(2026)
		expect(fallbackYear(upTo(quarter.year).years, BTW_RULES, quarter.year)).toBeNull()
	})
})

describe('progress and search', async () => {
	const { searchGuide, trackProgress, wordId } = await import('./progress.js')
	const items = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }]

	it('counts done items and finds the next one', () => {
		const progress = trackProgress(items, [
			{ item_slug: 'a', step: 3, completed_at: '2026-11-27' },
			{ item_slug: 'b', step: 2, completed_at: null }
		])
		expect(progress.done).toBe(1)
		expect(progress.next?.slug).toBe('b')
		expect(progress.items.map((item) => item.state)).toEqual(['done', 'current', 'todo'])
		expect(progress.items[1].step).toBe(2)
	})

	it('searches titles and texts for every word', () => {
		const entries = [
			/** @type {const} */ ({ kind: 'word', title: 'KOR', text: 'No btw under 20.000', href: '#' }),
			/** @type {const} */ ({
				kind: 'lesson',
				title: 'What is btw?',
				text: 'Never yours',
				href: '#'
			})
		]
		expect(searchGuide(entries, 'BTW').length).toBe(2)
		expect(searchGuide(entries, 'btw kor').map((entry) => entry.title)).toEqual(['KOR'])
		expect(searchGuide(entries, '  ')).toEqual([])
		expect(wordId('Btw aangifte')).toBe('word-btw-aangifte')
	})
})
