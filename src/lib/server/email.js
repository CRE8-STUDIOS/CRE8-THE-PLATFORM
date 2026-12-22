import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private'
import { clientMessage, emailHtml, emailText, freelancerMessage } from '#lib/emails/messages.js'
import { languageFor } from '#lib/finance/paper.js'

/** @typedef {import('#lib/server/guide.js').Supabase} Supabase */
/** @typedef {import('#lib/emails/messages.js').Message} Message */
/** @typedef {{ name: string, bytes: Uint8Array }} Attachment */

const toBase64 = (/** @type {Uint8Array} */ bytes) => {
	let binary = ''
	for (let at = 0; at < bytes.length; at += 0x8000)
		binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
	return btoa(binary)
}

export const emailConnected = () => Boolean(RESEND_API_KEY && EMAIL_FROM)

/**
 * Sends one email with Resend. It never throws: what the person did is already
 * saved, so a mail that fails may not break the page.
 * @param {{ to: string[], replyTo?: string | null, message: Message, attachment?: Attachment | null }} mail
 * @returns {Promise<'sent' | 'failed' | 'off'>}
 */
export const sendEmail = async ({ to, replyTo, message, attachment }) => {
	if (!emailConnected()) return 'off'
	if (!to.length) return 'failed'
	try {
		const response = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			signal: AbortSignal.timeout(8000),
			headers: {
				authorization: `Bearer ${RESEND_API_KEY}`,
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				from: EMAIL_FROM,
				to,
				reply_to: replyTo ?? undefined,
				subject: message.subject,
				html: emailHtml(message),
				text: emailText(message),
				attachments: attachment
					? [{ filename: attachment.name, content: toBase64(attachment.bytes) }]
					: undefined
			})
		})
		if (response.ok) return 'sent'
		console.error('Email not sent', response.status, await response.text())
	} catch (reason) {
		console.error('Email not sent', reason)
	}
	return 'failed'
}

/**
 * Emails the client of a project. People with access to the portal get a link.
 * Without portal access only a mail with a PDF makes sense, to the client's own address.
 * Returns a sentence for the freelancer about what happened.
 * @param {{ locals: App.Locals, url: URL }} event
 * @param {{
 *   kind: import('#lib/emails/messages.js').ClientMail,
 *   projectId?: string | null,
 *   clientId?: string | null,
 *   path?: string,
 *   to?: string,
 *   values?: Record<string, string | null | undefined>,
 *   attachment?: () => Promise<Attachment>
 * }} mail
 */
export const mailClient = async ({ locals, url }, mail) => {
	const { supabase, user } = locals
	if (!emailConnected()) return 'Email is not connected yet, so let your client know yourself.'

	const [{ data: project }, { data: profile }, { data: access }] = await Promise.all([
		mail.projectId
			? supabase
					.from('projects')
					.select('title, clients(name, email, country)')
					.eq('id', mail.projectId)
					.maybeSingle()
			: Promise.resolve({ data: null }),
		supabase
			.from('profiles')
			.select('name, business_name')
			.eq('id', user?.id ?? '')
			.maybeSingle(),
		mail.projectId
			? supabase.from('portal_access').select('invited_email').eq('project_id', mail.projectId)
			: Promise.resolve({ data: [] })
	])
	const { data: own } =
		mail.clientId || !project
			? await supabase
					.from('clients')
					.select('name, email, country')
					.eq('id', mail.clientId ?? '')
					.maybeSingle()
			: { data: project.clients }

	const invited = [...new Set((access ?? []).map(({ invited_email }) => invited_email))]
	const to = mail.to ? [mail.to] : invited.length ? invited : own?.email ? [own.email] : []
	const hasPortal = Boolean(mail.to) || invited.length > 0
	if (!to.length) return 'No email address of your client yet, so nobody got an email.'
	if (!hasPortal && !mail.attachment)
		return 'Your client has no portal access yet, so nobody got an email. Invite them first.'

	const message = clientMessage(
		mail.kind,
		languageFor(own?.country),
		{
			from: profile?.business_name || profile?.name || 'CRE8',
			client: own?.name,
			project: project?.title,
			...mail.values
		},
		hasPortal ? `${url.origin}${mail.path ?? `/portal/${mail.projectId}`}` : null
	)
	const result = await sendEmail({
		to,
		replyTo: user?.email,
		message,
		attachment: mail.attachment ? await mail.attachment() : null
	})
	return result === 'sent'
		? `We emailed ${to.join(' and ')}.`
		: 'The email could not be sent, so let your client know yourself.'
}

/**
 * Emails the freelancer that the client did something in the portal.
 * @param {{ locals: App.Locals, url: URL }} event
 * @param {string} projectId
 * @param {import('#lib/emails/messages.js').FreelancerMail} kind
 * @param {{ what?: string, note?: string | null, path?: string }} [details]
 */
export const mailFreelancer = async ({ locals, url }, projectId, kind, details = {}) => {
	if (!emailConnected()) return
	const { data } = await locals.supabase.rpc('portal_contact', { p_project_id: projectId })
	const contact = data?.[0]
	if (!contact) return
	await sendEmail({
		to: [contact.freelancer_email],
		replyTo: locals.user?.email,
		message: freelancerMessage(
			kind,
			{
				client: contact.client_name || 'Your client',
				project: contact.project_title,
				what: details.what,
				note: details.note?.slice(0, 500)
			},
			`${url.origin}${details.path ?? `/projects/${projectId}`}`
		)
	})
}
