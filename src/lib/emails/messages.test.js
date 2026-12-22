import { describe, expect, it } from 'vitest'
import { clientMessage, emailHtml, emailText, freelancerMessage } from './messages.js'

const values = {
	from: 'Studio Fee',
	client: 'Sam',
	project: 'Website',
	number: 'O2026-001',
	total: '€ 956,00',
	vat: ' incl. btw',
	due: '22 januari 2027',
	title: 'Homepage'
}
const kinds = /** @type {const} */ ([
	'invite',
	'briefing',
	'debriefing',
	'contract',
	'quote',
	'invoice',
	'credit',
	'request',
	'review'
])

describe('emails', () => {
	it('fills every word and uses no dashes or emoji', () => {
		for (const language of /** @type {const} */ (['nl', 'en']))
			for (const kind of kinds) {
				const message = clientMessage(kind, language, values, 'https://cre8.test/portal')
				const all = `${message.subject} ${emailText(message)}`
				expect(all).not.toMatch(/[{}\u2013\u2014\u00b7]|undefined|null/)
				expect(all).toContain('Sam')
			}
	})

	it('does not point to the portal when the client has none', () => {
		for (const language of /** @type {const} */ (['nl', 'en'])) {
			const message = clientMessage('quote', language, values, null)
			expect(message.button).toBeUndefined()
			expect(emailText(message)).not.toMatch(/portal/i)
		}
	})

	it('leaves out the project when there is none', () => {
		const message = clientMessage('invoice', 'nl', { ...values, project: null }, null)
		expect(message.lines[1]).toBe(
			'De factuur zit in de bijlage. Het totaal is € 956,00, graag betalen voor 22 januari 2027.'
		)
	})

	it('keeps code and line breaks from people out', () => {
		const message = freelancerMessage(
			'declined',
			{ client: 'A\nB <b>', project: 'x', what: 'quote', note: '<script>' },
			'https://cre8.test/a?b="c'
		)
		expect(message.subject).toBe('A B <b> declined your quote')
		expect(emailHtml(message)).not.toContain('<script>')
		expect(emailHtml(message)).toContain('&quot;c')
	})
})
