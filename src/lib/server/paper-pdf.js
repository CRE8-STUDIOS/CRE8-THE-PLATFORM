import { INK, QUIET, renderPdf } from '#lib/server/pdf.js'
import { WORDS, fill, languageFor, paperDate, partyLines, vatPerRate } from '#lib/finance/paper.js'
import { euro } from '#lib/utils/format.js'

/** @typedef {import('#lib/finance/paper.js').Party} Party */
/** @typedef {import('#lib/finance/paper.js').PaperLine} PaperLine */

/**
 * @typedef {{
 *   kind: 'invoice' | 'quote',
 *   draft: boolean,
 *   number: string | null,
 *   issuer: Party,
 *   client: Party,
 *   project: string | null,
 *   color: string | null,
 *   date: string | null,
 *   dueDate?: string | null,
 *   deliveredOn?: string | null,
 *   validUntil?: string | null,
 *   corrects?: string | null,
 *   acceptedAt?: string | null,
 *   vatTreatment: string | null,
 *   intro?: string | null,
 *   notes?: string | null,
 *   lines: PaperLine[],
 *   subtotal: number,
 *   total: number
 * }} Paper
 */

const amount = (/** @type {number} */ value) => euro(value).replace(/\u2212/g, '-')

/** The pdfmake definition of a factuur or quote */
export const paperDefinition = (/** @type {Paper} */ paper) => {
	const language = languageFor(paper.client.country)
	const words = WORDS[language]
	const isCredit = Boolean(paper.corrects)
	const title = paper.kind === 'quote' ? words.quote : isCredit ? words.credit : words.invoice
	const accent = paper.color && /^#[0-9a-f]{6}$/i.test(paper.color) ? paper.color : INK
	const number = paper.number ?? words.draft
	const numbers = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 })
	const charged = paper.vatTreatment === 'standard'

	const label = (/** @type {string} */ text) => ({
		text: text.toUpperCase(),
		fontSize: 7.5,
		bold: true,
		characterSpacing: 0.6,
		color: QUIET,
		margin: [0, 0, 0, 4]
	})
	const party = (/** @type {Party} */ who) => {
		const [name, ...rest] = partyLines(who)
		return [
			{ text: name ?? '', bold: true },
			...rest.map((text) => ({ text })),
			who.kvk_number ? { text: `${words.kvk} ${who.kvk_number}` } : null,
			who.btw_number ? { text: `${words.vatNumber} ${who.btw_number}` } : null
		].filter(Boolean)
	}
	const facts = /** @type {[string, string | null | undefined][]} */ ([
		[words.number, paper.number],
		[words.date, paperDate(paper.date, language)],
		...(paper.kind === 'invoice'
			? [
					[words.delivered, paperDate(paper.deliveredOn ?? paper.date, language)],
					[words.due, isCredit ? null : paperDate(paper.dueDate, language)],
					[words.corrects, paper.corrects]
				]
			: [[words.validUntil, paperDate(paper.validUntil, language)]]),
		[words.project, paper.project]
	]).filter(([, value]) => value)

	const head = (/** @type {string} */ text, alignment = 'left') => ({
		text,
		alignment,
		bold: true,
		fontSize: 8.5,
		color: QUIET
	})
	const right = (/** @type {string} */ text) => ({ text, alignment: 'right', noWrap: true })
	const sum = (/** @type {string} */ name, /** @type {string} */ value, strong = false) => [
		{ text: name, bold: strong, fontSize: strong ? 12 : 10 },
		{ text: value, bold: strong, fontSize: strong ? 12 : 10, alignment: 'right', noWrap: true }
	]

	const treatmentText =
		paper.vatTreatment === 'kor'
			? paper.kind === 'quote'
				? words.korQuote
				: words.kor
			: paper.vatTreatment === 'reverse_charge'
				? words.reverse
				: paper.vatTreatment === 'outside_eu'
					? words.outsideEu
					: null
	const closing =
		paper.kind === 'quote'
			? paper.acceptedAt
				? fill(words.accepted, { date: paperDate(paper.acceptedAt, language) })
				: null
			: isCredit
				? fill(words.creditText, { number: paper.corrects })
				: paper.draft
					? null
					: fill(words.pay, {
							due: paperDate(paper.dueDate, language),
							iban: paper.issuer.iban,
							name: paper.issuer.business_name || paper.issuer.name,
							number: paper.number
						})

	return {
		pageSize: 'A4',
		pageMargins: [56, 56, 56, 64],
		info: { title: `${title} ${number}`, author: partyLines(paper.issuer)[0] ?? '' },
		defaultStyle: { font: 'Helvetica', fontSize: 10, lineHeight: 1.3, color: INK },
		footer: (/** @type {number} */ page, /** @type {number} */ pages) => ({
			text: `${title} ${number}, ${fill(words.page, { page, pages })}`,
			alignment: 'center',
			fontSize: 8,
			color: QUIET,
			margin: [0, 24, 0, 0]
		}),
		content: [
			{
				columns: [
					{ text: title, fontSize: 26, bold: true, width: '*' },
					{
						text: paper.draft ? words.draft.toUpperCase() : '',
						bold: true,
						color: QUIET,
						width: 'auto',
						margin: [0, 12, 0, 0]
					}
				]
			},
			{
				canvas: [{ type: 'line', x1: 0, y1: 0, x2: 483, y2: 0, lineWidth: 2, lineColor: accent }],
				margin: [0, 8, 0, 20]
			},
			{
				columns: [
					{ width: '*', stack: [label(words.to), ...party(paper.client)] },
					{ width: '*', stack: [label(words.from), ...party(paper.issuer)] }
				],
				columnGap: 24
			},
			{
				table: {
					widths: ['auto', '*'],
					body: facts.map(([name, value]) => [{ text: name, color: QUIET }, { text: value }])
				},
				layout: {
					hLineWidth: () => 0,
					vLineWidth: () => 0,
					paddingLeft: () => 0,
					paddingRight: () => 16,
					paddingTop: () => 1,
					paddingBottom: () => 1
				},
				margin: [0, 22, 0, 0]
			},
			paper.intro ? { text: paper.intro, margin: [0, 20, 0, 0] } : null,
			{
				table: {
					headerRows: 1,
					dontBreakRows: true,
					widths: charged ? ['*', 'auto', 'auto', 'auto', 'auto'] : ['*', 'auto', 'auto', 'auto'],
					body: [
						[
							head(words.description),
							head(words.quantity, 'right'),
							head(words.price, 'right'),
							...(charged ? [head(words.vat, 'right')] : []),
							head(words.amount, 'right')
						],
						...paper.lines.map((line) => [
							{ text: line.description },
							right(numbers.format(Number(line.quantity))),
							right(amount(Number(line.unit_price))),
							...(charged ? [right(`${line.vat_rate}%`)] : []),
							right(amount(Number(line.quantity) * Number(line.unit_price)))
						])
					]
				},
				layout: {
					hLineWidth: (/** @type {number} */ at) => (at === 0 ? 0 : at === 1 ? 1 : 0.5),
					vLineWidth: () => 0,
					hLineColor: (/** @type {number} */ at) => (at === 1 ? INK : '#cfc9be'),
					paddingLeft: (/** @type {number} */ at) => (at === 0 ? 0 : 14),
					paddingRight: () => 0,
					paddingTop: () => 6,
					paddingBottom: () => 6
				},
				margin: [0, 24, 0, 14]
			},
			{
				unbreakable: true,
				columns: [
					{ width: '*', text: '' },
					{
						width: 260,
						table: {
							widths: ['*', 'auto'],
							body: [
								sum(words.subtotal, amount(paper.subtotal)),
								...(charged
									? vatPerRate(paper.lines).map(({ rate, base, vat }) =>
											sum(`${words.vat} ${rate}% ${words.over} ${amount(base)}`, amount(vat))
										)
									: []),
								sum(words.total, amount(paper.total), true)
							]
						},
						layout: {
							hLineWidth: (/** @type {number} */ at, /** @type {any} */ node) =>
								at === node.table.body.length - 1 ? 1 : 0,
							vLineWidth: () => 0,
							hLineColor: () => INK,
							paddingLeft: () => 0,
							paddingRight: () => 0,
							paddingTop: () => 4,
							paddingBottom: () => 4
						}
					}
				]
			},
			treatmentText ? { text: treatmentText, margin: [0, 20, 0, 0] } : null,
			paper.notes ? { text: paper.notes, margin: [0, 16, 0, 0] } : null,
			closing ? { text: closing, margin: [0, 16, 0, 0] } : null
		].filter(Boolean)
	}
}

export const paperPdf = (/** @type {Paper} */ paper) => renderPdf(paperDefinition(paper))

/** A file name like Factuur-261201.pdf */
export const paperName = (/** @type {Paper} */ paper) => {
	const words = WORDS[languageFor(paper.client.country)]
	const title = paper.kind === 'quote' ? words.quote : paper.corrects ? words.credit : words.invoice
	return `${title.replaceAll(' ', '-')}-${paper.number ?? words.draft}.pdf`
}
