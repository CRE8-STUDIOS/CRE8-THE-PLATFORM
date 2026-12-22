/**
 * Who runs CRE8, for the privacy and terms pages. Fill these in before other
 * freelancers can sign up: the pages have to say who you are and how to reach you.
 */
export const OWNER = {
	name: 'CRE8 Studios',
	/** @type {string | null} */
	address: null,
	/** @type {string | null} */
	email: null,
	/** @type {string | null} */
	kvk: null
}

/** The day the texts last changed */
export const LEGAL_DATE = '23 December 2026'

/** @typedef {{ heading: string, text: string[] }} Part */

/** @type {Part[]} */
export const PRIVACY = [
	{
		heading: 'What CRE8 keeps',
		text: [
			'Your account: your email address, your name and your password. The password is stored scrambled, nobody can read it.',
			'As a freelancer: your business details, clients, projects, agenda, hours, contracts, quotes, facturen, expenses and the files you upload.',
			'As a client: your name, your comments and answers, meeting requests, and your signature with the date and IP address when you sign something.'
		]
	},
	{
		heading: 'Why',
		text: [
			'To make CRE8 work for you: that is the agreement between us. The IP address with a signature is kept to show who signed and when.',
			'CRE8 shows no ads, sells no data and does not follow you around the internet.'
		]
	},
	{
		heading: 'Details of your clients',
		text: [
			'If you are a freelancer, you decide which details of your clients you put in CRE8 and what you use them for. CRE8 only keeps them for you and does nothing else with them.',
			'If you are a client, ask your freelancer first when you want to see, change or remove your details in a project.'
		]
	},
	{
		heading: 'Who helps CRE8 run',
		text: [
			'Supabase keeps the database and files, in Frankfurt. Netlify shows the website. Resend sends the emails.',
			'These companies may only use your data to do that work. Netlify and Resend also work in the United States, with the agreements European law asks for.'
		]
	},
	{
		heading: 'Cookies',
		text: ['Only the cookies CRE8 needs: to keep you logged in and to remember small choices.']
	},
	{
		heading: 'How long',
		text: [
			'As long as you have an account. You can delete it yourself in Settings, or under My account in the client portal. Copies in backups disappear a little later.',
			'What a client signed stays with the freelancer, also when the client deletes their account.'
		]
	},
	{
		heading: 'Your rights',
		text: [
			'You can ask to see, correct, receive or delete your data, or object to how it is used. Send an email and you get an answer within a month.',
			'Not happy with the answer? You can complain to the Autoriteit Persoonsgegevens.'
		]
	}
]

/** @type {Part[]} */
export const TERMS = [
	{
		heading: 'What CRE8 is',
		text: [
			'CRE8 helps creative freelancers with projects, clients, agenda, hours, quotes, contracts and facturen. Clients can follow their project in the portal.'
		]
	},
	{
		heading: 'Your account',
		text: [
			'Fill in details that are true and keep your password to yourself. You are responsible for what happens with your account.',
			'Do not use CRE8 for anything illegal, to send spam or to harm others. If you do, your account can be closed.'
		]
	},
	{
		heading: 'Your work stays yours',
		text: [
			'Everything you make or upload in CRE8 stays yours. CRE8 only stores and shows it so the app works.'
		]
	},
	{
		heading: 'Facturen and tax',
		text: [
			'CRE8 helps you count, but gives no tax or legal advice. Check your facturen, btw return and contracts yourself or with an accountant.',
			'You have to keep your administration for 7 years. Download it before you delete your account.'
		]
	},
	{
		heading: 'Agreements with your client',
		text: [
			'A quote or contract is an agreement between the freelancer and the client. CRE8 is not part of it.'
		]
	},
	{
		heading: 'When something goes wrong',
		text: [
			'CRE8 is made with care, but can be offline or contain a mistake. Keep a copy of what you can not miss.',
			'CRE8 is not responsible for damage that comes from using the app, unless it is caused on purpose or by serious carelessness, or when the law says otherwise.'
		]
	},
	{
		heading: 'Changes and stopping',
		text: [
			'These terms can change. With an important change you hear it before it starts. You can stop at any moment by deleting your account.',
			'Dutch law applies.'
		]
	}
]
