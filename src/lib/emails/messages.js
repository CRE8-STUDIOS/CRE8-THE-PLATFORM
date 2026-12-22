import { fill } from '#lib/finance/paper.js'

/**
 * The emails CRE8 sends. To the client in Dutch or English, to the freelancer in
 * English like the app. No sending here, so it is easy to test.
 */

/** @typedef {'invite' | 'briefing' | 'debriefing' | 'contract' | 'quote' | 'invoice' | 'credit' | 'request' | 'review'} ClientMail */
/** @typedef {'feedback' | 'approved' | 'changes' | 'signed' | 'accepted' | 'declined' | 'wish' | 'meeting'} FreelancerMail */
/** @typedef {{ subject: string, lines: string[], button?: { text: string, href: string } }} Message */

/** @type {Record<'nl' | 'en', Record<ClientMail, [subject: string, text: string, button: string]>>} */
const CLIENT = {
	nl: {
		invite: [
			'{from} nodigt je uit voor {project}',
			'Je kunt {project} volgen in het klantportaal: documenten lezen, akkoord geven, een afspraak plannen en facturen bekijken. Maak een account met dit e-mailadres, dan staat het project voor je klaar.',
			'Maak je account'
		],
		briefing: [
			'De briefing voor {project}',
			'De briefing voor {project} staat klaar. Lees hem door en zet je reactie bij het stuk waar het over gaat.',
			'Lees de briefing'
		],
		debriefing: [
			'De debriefing voor {project}',
			'De debriefing voor {project} staat klaar. Lees of alles klopt en geef je akkoord, of zeg wat er anders moet.',
			'Lees de debriefing'
		],
		contract: [
			'Het contract voor {project}',
			'Het contract voor {project} staat klaar om te lezen en te tekenen.',
			'Lees en teken'
		],
		quote: [
			'Offerte {number} voor {project}',
			'De offerte voor {project} zit in de bijlage. Het totaal is {total}{vat}. In het klantportaal kun je akkoord geven.',
			'Bekijk de offerte'
		],
		invoice: [
			'Factuur {number} van {from}',
			'De factuur{forProject} zit in de bijlage. Het totaal is {total}, graag betalen voor {due}.',
			'Open het klantportaal'
		],
		credit: [
			'Creditfactuur {number} van {from}',
			'De creditfactuur{forProject} zit in de bijlage. Het bedrag is {total}.',
			'Open het klantportaal'
		],
		request: [
			'Prijs voor extra werk aan {project}',
			'Er staat een prijs klaar voor "{title}". Als je akkoord geeft, wordt het ingepland.',
			'Bekijk de prijs'
		],
		review: [
			'Klaar om te bekijken: {title}',
			'"{title}" voor {project} staat klaar. Kijk of het goed is, of zeg wat er anders moet.',
			'Bekijk het'
		]
	},
	en: {
		invite: [
			'{from} invites you to {project}',
			'You can follow {project} in the client portal: read documents, approve them, plan a meeting and see your invoices. Make an account with this email address and the project is there for you.',
			'Make your account'
		],
		briefing: [
			'The briefing for {project}',
			'The briefing for {project} is ready. Read it and put your comments with the part they are about.',
			'Read the briefing'
		],
		debriefing: [
			'The debriefing for {project}',
			'The debriefing for {project} is ready. Check if it is right and approve it, or say what should change.',
			'Read the debriefing'
		],
		contract: [
			'The contract for {project}',
			'The contract for {project} is ready to read and sign.',
			'Read and sign'
		],
		quote: [
			'Quote {number} for {project}',
			'The quote for {project} is attached. The total is {total}{vat}. You can accept it in the client portal.',
			'See the quote'
		],
		invoice: [
			'Invoice {number} from {from}',
			'The invoice{forProject} is attached. The total is {total}, please pay before {due}.',
			'Open the client portal'
		],
		credit: [
			'Credit invoice {number} from {from}',
			'The credit invoice{forProject} is attached. The amount is {total}.',
			'Open the client portal'
		],
		request: [
			'Price for extra work on {project}',
			'There is a price for "{title}". Once you approve it, it goes on the planning.',
			'See the price'
		],
		review: [
			'Ready to review: {title}',
			'"{title}" for {project} is ready. See if it is good, or say what should change.',
			'Take a look'
		]
	}
}

/** @type {Record<FreelancerMail, [subject: string, text: string, button: string]>} */
const FREELANCER = {
	feedback: ['{client} sent feedback on {project}', 'There is feedback on the {what}.', 'Read it'],
	approved: ['{client} approved the {what}', 'The {what} for {project} is approved.', 'Open it'],
	changes: [
		'{client} asked for changes',
		'There are changes asked on the {what} for {project}.',
		'Read it'
	],
	signed: ['{client} signed the contract', 'The contract for {project} is signed.', 'Open it'],
	accepted: ['{client} accepted your {what}', 'The {what} for {project} is accepted.', 'Open it'],
	declined: ['{client} declined your {what}', 'The {what} for {project} is declined.', 'Open it'],
	wish: [
		'{client} asks for extra work',
		'There is a new wish for {project}: "{what}". Give it a price in Requests.',
		'Open it'
	],
	meeting: [
		'{client} wants to plan a meeting',
		'There is a meeting request for {project}. Answer it in Appointments.',
		'Answer it'
	]
}

/** No line breaks in a subject, and not endlessly long */
const subjectOf = (/** @type {string} */ value) => value.replace(/\s+/g, ' ').trim().slice(0, 150)

/**
 * @param {ClientMail} kind
 * @param {'nl' | 'en'} language
 * @param {Record<string, string | null | undefined>} values
 * @param {string | null} href the portal page, or null when the client has no portal
 * @returns {Message}
 */
export const clientMessage = (kind, language, values, href) => {
	const nl = language === 'nl'
	const [subject, text, button] = CLIENT[language][kind]
	const body = href
		? text
		: text
				.replace(
					' In het klantportaal kun je akkoord geven.',
					' Laat het weten als je akkoord bent.'
				)
				.replace(' You can accept it in the client portal.', ' Let me know if you accept it.')
	const all = {
		...values,
		forProject: values.project ? `${nl ? ' voor ' : ' for '}${values.project}` : ''
	}
	return {
		subject: subjectOf(fill(subject, all)),
		lines: [
			values.client ? `${nl ? 'Hoi' : 'Hi'} ${values.client},` : nl ? 'Hoi,' : 'Hi,',
			fill(body, all),
			nl
				? `Vragen? Beantwoord deze e-mail, dan komt je bericht bij ${values.from} aan.`
				: `Questions? Reply to this email and it goes to ${values.from}.`
		],
		button: href ? { text: button, href } : undefined
	}
}

/**
 * @param {FreelancerMail} kind
 * @param {Record<string, string | null | undefined>} values
 * @param {string} href
 * @returns {Message}
 */
export const freelancerMessage = (kind, values, href) => {
	const [subject, text, button] = FREELANCER[kind]
	return {
		subject: subjectOf(fill(subject, values)),
		lines: [fill(text, values), ...(values.note ? [`"${values.note}"`] : [])],
		button: { text: button, href }
	}
}

const escape = (/** @type {string} */ value) =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')

/** A simple email that reads well everywhere, also without pictures */
export const emailHtml = (/** @type {Message} */ { lines, button }) =>
	`<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f6f3ee;color:#141414;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5"><div style="max-width:520px;margin:0 auto;padding:32px;background:#ffffff;border:1px solid #141414;border-radius:16px">${lines
		.map((line) => `<p style="margin:0 0 16px">${escape(line)}</p>`)
		.join('')}${
		button
			? `<p style="margin:24px 0 0"><a href="${escape(button.href)}" style="display:inline-block;padding:12px 22px;border:2px solid #141414;border-radius:999px;color:#141414;font-weight:bold;text-decoration:none">${escape(button.text)}</a></p>`
			: ''
	}</div></body></html>`

export const emailText = (/** @type {Message} */ { lines, button }) =>
	[...lines, ...(button ? [`${button.text}: ${button.href}`] : [])].join('\n\n')
