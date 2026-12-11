import { text, number, oneOf, failWith } from '#lib/server/form.js'
import { totalHours } from '#lib/utils/dates.js'
import { moneyLines, withVat } from '#lib/projects/helpers.js'

const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'declined']

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params, parent }) => {
	const { supabase, user } = locals
	const { project } = await parent()

	const [{ data: entries }, { data: profile }, { data: quote }, { data: invoice }] =
		await Promise.all([
			supabase.from('time_entries').select('started_at, ended_at').eq('project_id', params.id),
			supabase
				.from('profiles')
				.select('default_hourly_rate, default_vat_rate, uses_kor, tax_reserve_percent')
				.eq('id', user?.id ?? '')
				.single(),
			supabase
				.from('quotes')
				.select('id, amount_excl_vat, status')
				.eq('project_id', params.id)
				.order('created_at', { ascending: false })
				.limit(1)
				.maybeSingle(),
			supabase
				.from('invoices')
				.select('id, status, total')
				.eq('project_id', params.id)
				.order('created_at', { ascending: false })
				.limit(1)
				.maybeSingle()
		])

	const hours = totalHours(entries ?? [])
	const settings = {
		vatRate: profile?.default_vat_rate ?? 21,
		usesKor: profile?.uses_kor ?? false,
		reservePercent: profile?.tax_reserve_percent ?? null
	}
	const lines = moneyLines(project, hours, settings)

	return {
		calm: true,
		hours,
		estimatedHours: project.estimated_hours,
		target: profile?.default_hourly_rate ?? null,
		lines,
		quote,
		quoteTotal: quote?.amount_excl_vat ? withVat(quote.amount_excl_vat, settings).incl : null,
		invoice,
		settings
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	quote: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const { supabase } = locals
		const status = oneOf(text(formData, 'status'), QUOTE_STATUSES, 'draft')
		const now = new Date().toISOString()
		const fields = {
			amount_excl_vat: number(formData, 'amount_excl_vat'),
			status,
			...(status === 'sent' ? { sent_at: now } : {}),
			...(status === 'accepted' ? { accepted_at: now } : {})
		}

		const quoteId = text(formData, 'quote_id')
		const { error } = quoteId
			? await supabase.from('quotes').update(fields).eq('id', quoteId)
			: await supabase.from('quotes').insert({ ...fields, project_id: params.id })
		if (error) return failWith(error)

		if (status === 'accepted')
			await supabase
				.from('project_steps')
				.update({ completed_at: now })
				.eq('project_id', params.id)
				.ilike('label', 'quote')
				.is('completed_at', null)
		return { success: 'Saved.' }
	}
}
