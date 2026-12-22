import { id, text, number, failMessage, failWith } from '#lib/server/form.js'
import { shortDate } from '#lib/projects/helpers.js'
import { projectDocuments } from '#lib/server/documents.js'
import { STATUS_TEXT } from '#lib/documents/content.js'
import { euro } from '#lib/utils/format.js'

/** What a quote is doing, in the words of the docs list */
const quoteLine = (/** @type {{ status: string, accepted_at: string | null }} */ quote) =>
	quote.status === 'accepted'
		? `Accepted${quote.accepted_at ? ` on ${shortDate(quote.accepted_at.slice(0, 10))}` : ''}`
		: quote.status === 'sent'
			? 'Sent, waiting for an answer'
			: quote.status === 'declined'
				? 'Declined'
				: 'Draft, not sent yet'

/** What an invoice is doing, in the words of the docs list */
const invoiceLine = (/** @type {{ status: string, paid_at: string | null }} */ invoice) =>
	invoice.status === 'paid'
		? `Paid${invoice.paid_at ? ` on ${shortDate(invoice.paid_at.slice(0, 10))}` : ''}`
		: invoice.status === 'sent'
			? 'Sent, not paid yet'
			: 'Draft, not sent yet'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params }) => {
	const { supabase } = locals
	const [{ data: contract }, { data: rights }, documents, { data: quotes }, { data: invoices }] =
		await Promise.all([
			supabase
				.from('contracts')
				.select('status, sent_at, signed_at')
				.eq('project_id', params.id)
				.maybeSingle(),
			supabase
				.from('usage_rights')
				.select('id, description, channels, valid_until')
				.eq('project_id', params.id)
				.order('valid_until', { nullsFirst: false }),
			projectDocuments(supabase, params.id),
			supabase
				.from('quotes')
				.select('id, status, amount_excl_vat, accepted_at')
				.eq('project_id', params.id)
				.order('created_at'),
			supabase
				.from('invoices')
				.select('id, invoice_number, status, total, paid_at, credits_invoice_id')
				.eq('project_id', params.id)
				.order('created_at')
		])

	/** One row per document for the list on this tab */
	const row = (/** @type {Awaited<ReturnType<typeof projectDocuments>>['briefing']} */ doc) =>
		doc
			? {
					status: doc.status,
					line: `${STATUS_TEXT[doc.status]} · version ${doc.version}${doc.source === 'uploaded' ? ' · uploaded PDF' : ''}`
				}
			: null

	return {
		calm: true,
		contract: contract
			? {
					status: contract.status,
					line:
						contract.status === 'signed'
							? `Signed${contract.signed_at ? ` on ${shortDate(contract.signed_at.slice(0, 10))}` : ''}`
							: contract.status === 'sent'
								? 'Sent, waiting for a signature'
								: 'Draft, not sent yet'
				}
			: null,
		documents: { briefing: row(documents.briefing), debriefing: row(documents.debriefing) },
		quotes: (quotes ?? []).map((quote) => ({
			id: quote.id,
			line: `${quoteLine(quote)}${quote.amount_excl_vat !== null ? ` · ${euro(quote.amount_excl_vat)} excl. btw` : ''}`
		})),
		invoices: (invoices ?? []).map((invoice) => ({
			id: invoice.id,
			name: `Factuur ${invoice.invoice_number ?? '(draft)'}${invoice.credits_invoice_id ? ' · credit factuur' : ''}`,
			line: `${invoiceLine(invoice)} · ${euro(invoice.total)}`
		})),
		rights: (rights ?? []).map((right) => ({
			...right,
			until: right.valid_until ? `until ${shortDate(right.valid_until)}` : 'no end date'
		}))
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	rounds: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const included = number(formData, 'feedback_rounds_included')
		const used = number(formData, 'feedback_rounds_used')
		if (included === null || used === null || included < 0 || used < 0)
			return failMessage('Use whole numbers from 0.')

		const { error } = await locals.supabase
			.from('projects')
			.update({
				feedback_rounds_included: Math.round(included),
				feedback_rounds_used: Math.round(used)
			})
			.eq('id', params.id)
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	addRight: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const description = text(formData, 'description')
		if (!description) return failMessage('What may the client use?')

		const { error } = await locals.supabase.from('usage_rights').insert({
			project_id: params.id,
			description,
			channels: text(formData, 'channels'),
			valid_until: text(formData, 'valid_until')
		})
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	deleteRight: async ({ request, locals }) => {
		const { error } = await locals.supabase
			.from('usage_rights')
			.delete()
			.eq('id', id(await request.formData()))
		if (error) return failWith(error)
		return { success: 'Saved.' }
	}
}
