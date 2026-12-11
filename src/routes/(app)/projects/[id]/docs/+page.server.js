import { id, text, number, failMessage, failWith } from '#lib/server/form.js'
import { shortDate } from '#lib/projects/helpers.js'
import { projectDocuments } from '#lib/server/documents.js'
import { STATUS_TEXT } from '#lib/documents/content.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params }) => {
	const { supabase } = locals
	const [{ data: contract }, { data: rights }, documents] = await Promise.all([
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
		projectDocuments(supabase, params.id)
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
