import { describe, expect, it } from 'vitest'
import { fill, languageFor, missingDetails, paperDate, partyLines, vatPerRate } from './paper.js'

const issuer = {
	name: 'Fee',
	business_name: 'Studio Fee',
	street: 'Dorp 1',
	postal_code: '1751 AA',
	city: 'Schagerbrug',
	country: 'NL',
	kvk_number: '12345678',
	btw_number: 'NL001234567B01',
	iban: 'NL00BANK0123456789'
}
const client = {
	name: 'Sam',
	company: 'Klant BV',
	street: 'Kade 2',
	city: 'Alkmaar',
	country: 'NL'
}

describe('factuur and quote paper', () => {
	it('is Dutch for the Netherlands and Belgium, English elsewhere', () => {
		expect(['NL', 'be', null, 'DE', 'US'].map(languageFor)).toEqual(['nl', 'nl', 'nl', 'en', 'en'])
		expect(paperDate('2026-12-23', 'nl')).toBe('23 december 2026')
		expect(paperDate('2026-12-31T23:30:00Z', 'en')).toBe('1 January 2027')
	})

	it('writes an address without empty lines', () => {
		expect(partyLines(issuer)).toEqual(['Studio Fee', 'Fee', 'Dorp 1', '1751 AA Schagerbrug'])
		expect(partyLines({ name: 'Sam', city: 'Berlin', country: 'DE' })).toEqual([
			'Sam',
			'Berlin',
			'DE'
		])
	})

	it('counts btw per rate like the database', () => {
		const line = { description: 'x', quantity: 1 }
		expect(
			vatPerRate([
				{ ...line, unit_price: 100, vat_rate: 9 },
				{ ...line, quantity: 10, unit_price: 70, vat_rate: 21 },
				{ ...line, unit_price: 0.33, vat_rate: 21 }
			])
		).toEqual([
			{ rate: 21, base: 700.33, vat: 147.07 },
			{ rate: 9, base: 100, vat: 9 }
		])
	})

	it('says what is missing before sending', () => {
		const paper = { issuer, client, businessType: 'eenmanszaak', vatTreatment: 'standard' }
		expect(missingDetails(paper)).toBeNull()
		expect(missingDetails({ ...paper, issuer: { name: 'Fee' } })).toContain(
			'address, KvK number, btw number and IBAN in Settings'
		)
		expect(
			missingDetails({ ...paper, vatTreatment: 'kor', issuer: { ...issuer, btw_number: null } })
		).toBeNull()
		expect(missingDetails({ ...paper, vatTreatment: 'reverse_charge' })).toContain(
			'btw number of your client'
		)
	})

	it('fills a sentence', () => {
		expect(fill('for {name}{x}', { name: 'DRAM' })).toBe('for DRAM')
	})
})
