import { describe, expect, it } from 'vitest'
import {
	DEFAULT_WORKFLOW,
	currentStep,
	daysUntil,
	moneyLines,
	startWorkflow,
	whoText,
	withVat,
	workflowProgress
} from './helpers.js'

/** @param {Partial<import('./helpers.js').Step>} extra */
const step = (extra) =>
	/** @type {import('./helpers.js').Step} */ ({
		id: extra.label ?? 'x',
		label: 'Step',
		step_type: 'checkbox',
		position: 0,
		completed_at: null,
		...extra
	})

describe('whoText', () => {
	it('names the client, the collab or yourself', () => {
		expect(whoText({ project_type: 'client', clients: { name: 'DRAM' } })).toBe('for DRAM')
		expect(whoText({ project_type: 'collab', collab_name: 'Sam' })).toBe('Collab with Sam')
		expect(whoText({ project_type: 'personal' })).toBe('Just for me')
	})
})

describe('startWorkflow', () => {
	it('uses the default when nothing is saved', () => {
		expect(startWorkflow(null, 'client')).toEqual(DEFAULT_WORKFLOW)
	})

	it('uses the saved workflow and drops broken steps', () => {
		const saved = [
			{ label: 'Shoot day', step_type: 'appointment' },
			{ label: '', step_type: 'x' }
		]
		expect(startWorkflow(saved, 'client')).toEqual([
			{ label: 'Shoot day', step_type: 'appointment' }
		])
	})

	it('leaves the money steps out of personal projects', () => {
		const labels = startWorkflow(null, 'personal').map((s) => s.label)
		expect(labels).toEqual(['Briefing', 'Debriefing', 'Work'])
	})
})

describe('workflowProgress', () => {
	const steps = [
		step({ id: 'a', position: 0, completed_at: '2026-01-01' }),
		step({ id: 'b', position: 1 }),
		step({ id: 'c', position: 2, step_type: 'board_tasks' }),
		step({ id: 'd', position: 3 })
	]

	it('counts done steps, half of the current one and the share of done tasks', () => {
		const result = workflowProgress(steps, { done: 1, total: 4 })
		expect(result.parts).toEqual([100, 50, 25, 0])
		expect(result.percent).toBe(44)
		expect(result.done).toBe(1)
	})

	it('finds the first step that is not done', () => {
		expect(currentStep(steps)?.id).toBe('b')
	})
})

describe('money', () => {
	it('works out what you earn per hour on a fixed price', () => {
		const lines = moneyLines({ price_type: 'fixed', price: 3500, estimated_hours: 50 }, 42, {
			vatRate: 21,
			usesKor: false,
			reservePercent: 30
		})
		expect(lines).toEqual({ total: 3500, perHour: 83.33, vat: 735, reserve: 1050 })
	})

	it('adds no btw on the KOR', () => {
		expect(withVat(1000, { vatRate: 21, usesKor: true }).incl).toBe(1000)
		expect(withVat(1000, { vatRate: 21, usesKor: false }).incl).toBe(1210)
	})

	it('counts days until a deadline', () => {
		expect(daysUntil('2027-02-15', '2027-02-10')).toBe(5)
	})
})
