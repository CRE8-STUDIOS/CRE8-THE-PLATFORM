import { totalHours } from '#lib/utils/dates.js'
import { moneyLines } from '#lib/projects/helpers.js'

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
				.select('id, quote_number, amount_excl_vat, total, status')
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
		invoice,
		settings
	}
}
