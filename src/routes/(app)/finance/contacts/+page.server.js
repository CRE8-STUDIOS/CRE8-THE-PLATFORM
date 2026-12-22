import { openAmount } from '#lib/finance/helpers.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, url }) => {
	const { supabase } = locals
	const { data: clients } = await supabase
		.from('clients')
		.select('id, name, company, email, phone, street, postal_code, city, country, btw_number')
		.is('archived_at', null)
		.order('name')

	const list = clients ?? []
	const selected = list.find(({ id }) => id === url.searchParams.get('client')) ?? null

	const { data: invoices } = selected
		? await supabase
				.from('invoice_overview')
				.select(
					'id, invoice_number, status, total, issue_date, is_overdue, days_overdue, credits_invoice_id'
				)
				.eq('client_id', selected.id)
				.order('created_at', { ascending: false })
		: { data: [] }

	return {
		clients: list.map(({ id, name, company }) => ({ id, name, company })),
		selected: selected && {
			...selected,
			address: [selected.street, [selected.postal_code, selected.city].filter(Boolean).join(' ')]
				.filter(Boolean)
				.join(', '),
			open: openAmount(invoices ?? []),
			invoices: invoices ?? []
		}
	}
}
