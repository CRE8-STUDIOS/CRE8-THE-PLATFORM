import { redirect } from '@sveltejs/kit'
import { text, failMessage, failWith } from '#lib/server/form.js'
import { clientOptions } from '#lib/server/projects.js'
import { vatTreatmentFor } from '#lib/finance/helpers.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, url }) => {
	const { supabase } = locals
	const projectId = url.searchParams.get('project')

	const invoiceQuery = supabase
		.from('invoice_overview')
		.select(
			'id, invoice_number, status, total, is_overdue, days_overdue, credits_invoice_id, client_id'
		)
		.order('created_at', { ascending: false })

	const [invoices, clients, projects] = await Promise.all([
		projectId ? invoiceQuery.eq('project_id', projectId) : invoiceQuery,
		clientOptions(supabase),
		supabase.from('projects').select('id, title').neq('status', 'archived').order('title')
	])

	const clientNames = Object.fromEntries(clients.map(({ value, label }) => [value, label]))

	return {
		projectId,
		invoices: (invoices.data ?? []).map((invoice) => ({
			...invoice,
			clientName: clientNames[invoice.client_id ?? ''] ?? 'client'
		})),
		clients,
		projects: (projects.data ?? []).map(({ id, title }) => ({ value: id, label: title }))
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	createInvoice: async ({ request, locals }) => {
		const { supabase } = locals
		const formData = await request.formData()
		const projectId = text(formData, 'project_id')

		const { data: project } = projectId
			? await supabase.from('projects').select('client_id').eq('id', projectId).single()
			: { data: null }
		const clientId = text(formData, 'client_id') ?? project?.client_id
		if (!clientId) return failMessage('Choose a client (or a project that has one).')

		const [{ data: client }, { data: profile }] = await Promise.all([
			supabase.from('clients').select('country, btw_number').eq('id', clientId).single(),
			supabase
				.from('profiles')
				.select('uses_kor')
				.eq('id', locals.user?.id ?? '')
				.single()
		])
		const vat_treatment = vatTreatmentFor({
			country: client?.country ?? null,
			btwNumber: client?.btw_number ?? null,
			usesKor: profile?.uses_kor ?? false
		})

		const { data, error } = await supabase
			.from('invoices')
			.insert({ client_id: clientId, project_id: projectId, vat_treatment })
			.select('id')
			.single()
		if (error) return failWith(error)

		redirect(303, `/finance/invoices/${data.id}`)
	}
}
