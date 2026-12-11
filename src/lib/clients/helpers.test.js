import { describe, expect, it } from 'vitest'
import { escapeLike, nameFromEmail } from './helpers.js'

describe('nameFromEmail', () => {
	it('uses the part before the @', () => {
		expect(nameFromEmail('sam@studio.nl')).toBe('sam')
		expect(nameFromEmail('  sam.de.vries@studio.nl ')).toBe('sam.de.vries')
	})

	it('falls back to the whole text without a name part', () => {
		expect(nameFromEmail('@studio.nl')).toBe('@studio.nl')
		expect(nameFromEmail('sam')).toBe('sam')
	})
})

describe('escapeLike', () => {
	it('escapes the ilike wildcards and the escape sign', () => {
		expect(escapeLike('sam_de%vries\\x@studio.nl')).toBe('sam\\_de\\%vries\\\\x@studio.nl')
	})

	it('leaves normal emails alone', () => {
		expect(escapeLike('sam@studio.nl')).toBe('sam@studio.nl')
	})
})
