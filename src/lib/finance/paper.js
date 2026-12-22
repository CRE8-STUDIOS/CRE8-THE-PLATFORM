/**
 * What goes on the paper of a factuur or quote: the words in Dutch or English,
 * who it is from and for, and the lines. No database calls, so it is easy to test.
 */

/** @typedef {'nl' | 'en'} Language */
/** @typedef {Record<string, string | null | undefined>} Party */
/** @typedef {{ description: string, quantity: number, unit_price: number, vat_rate: number }} PaperLine */

/** Clients in the Netherlands and Belgium get Dutch, all others English */
export const languageFor = (/** @type {string | null | undefined} */ country) =>
	/** @type {Language} */ (['NL', 'BE'].includes((country ?? 'NL').toUpperCase()) ? 'nl' : 'en')

export const WORDS = {
	nl: {
		invoice: 'Factuur',
		credit: 'Creditfactuur',
		quote: 'Offerte',
		draft: 'Concept',
		from: 'Van',
		to: 'Voor',
		number: 'Nummer',
		date: 'Datum',
		delivered: 'Leverdatum',
		due: 'Betalen voor',
		validUntil: 'Geldig tot en met',
		project: 'Project',
		corrects: 'Correctie op factuur',
		description: 'Omschrijving',
		quantity: 'Aantal',
		price: 'Prijs',
		vat: 'Btw',
		amount: 'Bedrag',
		subtotal: 'Totaal excl. btw',
		total: 'Totaal',
		kvk: 'KvK',
		vatNumber: 'Btw-nummer',
		over: 'over',
		kor: 'Factuur vrijgesteld van btw op grond van de kleineondernemersregeling (KOR).',
		korQuote: 'Vrijgesteld van btw op grond van de kleineondernemersregeling (KOR).',
		reverse: 'Btw verlegd.',
		outsideEu: 'Geen Nederlandse btw. De dienst is belast buiten de EU.',
		pay: 'Graag betalen voor {due} op rekening {iban} op naam van {name}, met factuurnummer {number}.',
		creditText: 'Dit bedrag wordt verrekend met factuur {number}.',
		accepted: 'Akkoord gegeven op {date}.',
		page: 'pagina {page} van {pages}'
	},
	en: {
		invoice: 'Invoice',
		credit: 'Credit invoice',
		quote: 'Quote',
		draft: 'Draft',
		from: 'From',
		to: 'To',
		number: 'Number',
		date: 'Date',
		delivered: 'Delivery date',
		due: 'Pay before',
		validUntil: 'Valid until',
		project: 'Project',
		corrects: 'Corrects invoice',
		description: 'Description',
		quantity: 'Quantity',
		price: 'Price',
		vat: 'VAT',
		amount: 'Amount',
		subtotal: 'Total excl. VAT',
		total: 'Total',
		kvk: 'Chamber of Commerce (KvK)',
		vatNumber: 'VAT number',
		over: 'on',
		kor: 'Exempt from VAT under the Dutch small businesses scheme (KOR).',
		korQuote: 'Exempt from VAT under the Dutch small businesses scheme (KOR).',
		reverse: 'VAT reverse charged.',
		outsideEu: 'No Dutch VAT. The service is taxed outside the EU.',
		pay: 'Please pay before {due} to account {iban} in the name of {name}, with invoice number {number}.',
		creditText: 'This amount is settled with invoice {number}.',
		accepted: 'Accepted on {date}.',
		page: 'page {page} of {pages}'
	}
}

/** Puts values in a sentence: fill('for {name}', { name: 'DRAM' }) */
export const fill = (
	/** @type {string} */ text,
	/** @type {Record<string, string | number | null | undefined>} */ values
) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''))

/** "23 december 2026" */
export const paperDate = (
	/** @type {string | null | undefined} */ value,
	/** @type {Language} */ language
) =>
	value
		? new Intl.DateTimeFormat(language === 'nl' ? 'nl-NL' : 'en-GB', {
				day: 'numeric',
				month: 'long',
				year: 'numeric',
				timeZone: value.length > 10 ? 'Europe/Amsterdam' : 'UTC'
			}).format(new Date(value.length > 10 ? value : `${value}T12:00:00Z`))
		: ''

/** The address of a freelancer or client as lines, without the empty parts */
export const partyLines = (/** @type {Party} */ party) => {
	const country = party.country && party.country.toUpperCase() !== 'NL' ? party.country : null
	return [
		party.business_name || party.company || party.name,
		(party.business_name || party.company) && party.name !== (party.business_name || party.company)
			? party.name
			: null,
		party.street,
		[party.postal_code, party.city].filter(Boolean).join(' '),
		country
	].filter((line) => Boolean(line))
}

/** The btw per rate, the same way the database counts it: rounded per rate */
export const vatPerRate = (/** @type {PaperLine[]} */ lines) => {
	/** @type {Map<number, number>} */
	const bases = new Map()
	for (const line of lines)
		bases.set(
			Number(line.vat_rate),
			(bases.get(Number(line.vat_rate)) ?? 0) + Number(line.quantity) * Number(line.unit_price)
		)
	return [...bases]
		.sort(([a], [b]) => b - a)
		.map(([rate, base]) => ({
			rate,
			base: Math.round(base * 100) / 100,
			vat: Math.round(base * rate) / 100
		}))
}

/**
 * What is still missing before a factuur or quote can go out. A sent factuur is
 * locked, so it is better to ask before than to need a credit factuur after.
 * @param {{ issuer: Party, client: Party, businessType?: string | null, vatTreatment?: string | null, needsIban?: boolean }} paper
 */
export const missingDetails = ({
	issuer,
	client,
	businessType,
	vatTreatment,
	needsIban = true
}) => {
	const registered = businessType === 'eenmanszaak' || businessType === 'bv'
	const own = [
		!issuer.name && !issuer.business_name && 'name',
		(!issuer.street || !issuer.city) && 'address',
		registered && !issuer.kvk_number && 'KvK number',
		registered && vatTreatment !== 'kor' && !issuer.btw_number && 'btw number',
		needsIban && !issuer.iban && 'IBAN'
	].filter(Boolean)
	const theirs = [
		(!client.street || !client.city) && 'address',
		vatTreatment === 'reverse_charge' && !client.btw_number && 'btw number'
	].filter(Boolean)
	const list = (/** @type {unknown[]} */ parts) => parts.join(', ').replace(/, ([^,]+)$/, ' and $1')
	if (own.length) return `Add your ${list(own)} in Settings first. It has to be on there.`
	if (theirs.length) return `Add the ${list(theirs)} of your client first. It has to be on there.`
	return null
}
