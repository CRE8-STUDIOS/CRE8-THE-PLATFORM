import { redirect } from '@sveltejs/kit'
import { id, text, number, oneOf, failMessage, failWith } from '#lib/server/form.js'
import { mailClient } from '#lib/server/email.js'
import { paperName, paperPdf } from '#lib/server/paper-pdf.js'
import { liveParties, loadQuotePaper } from '#lib/server/papers.js'
import { languageFor, missingDetails } from '#lib/finance/paper.js'
import { vatTreatmentFor } from '#lib/finance/helpers.js'
import { VAT_RATES } from '#lib/utils/constants.js'
import { addDays, todayIn } from '#lib/utils/dates.js'
import { euro } from '#lib/utils/format.js'

/** How long a new quote is valid when you do not say so */
const VALID_DAYS = 30

/** The newest quote of the project. Older ones stay as they were. */
const latestQuote = async (
	/** @type {App.Locals['supabase']} */ supabase,
	/** @type {string} */ projectId
) =>
	(
		await supabase
			.from('quotes')
			.select(
				'id, quote_number, status, intro, valid_until, vat_treatment, amount_excl_vat, vat_total, total, sent_at, accepted_at, declined_at, client_note, signature_data'
			)
			.eq('project_id', projectId)
			.order('created_at', { ascending: false })
			.limit(1)
			.maybeSingle()
	).data

/** The btw treatment for the client of this project, and your own btw rate */
const vatSettings = async (
	/** @type {App.Locals} */ { supabase, user },
	/** @type {string} */ projectId
) => {
	const [{ data: project }, { data: profile }] = await Promise.all([
		supabase
			.from('projects')
			.select('title, price, price_type, estimated_hours, client_id, clients(country, btw_number)')
			.eq('id', projectId)
			.single(),
		supabase
			.from('profiles')
			.select('uses_kor, default_vat_rate')
			.eq('id', user?.id ?? '')
			.single()
	])
	return {
		project,
		vatRate: profile?.default_vat_rate ?? 21,
		vatTreatment: vatTreatmentFor({
			country: project?.clients?.country ?? null,
			btwNumber: project?.clients?.btw_number ?? null,
			usesKor: profile?.uses_kor ?? false
		})
	}
}

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params, parent }) => {
	const { supabase, timezone } = locals
	const { project } = await parent()
	const [quote, { vatRate }] = await Promise.all([
		latestQuote(supabase, params.id),
		vatSettings(locals, params.id)
	])
	const { data: lines } = quote
		? await supabase
				.from('quote_lines')
				.select('id, description, quantity, unit_price, vat_rate')
				.eq('quote_id', quote.id)
				.order('position')
				.order('created_at')
		: { data: [] }

	return {
		calm: true,
		quote,
		lines: (lines ?? []).map((line) => ({
			...line,
			amount: Number(line.quantity) * Number(line.unit_price)
		})),
		expired: Boolean(
			quote?.status === 'sent' && quote.valid_until && quote.valid_until < todayIn(timezone)
		),
		vatRate,
		hasClient: Boolean(project.client_id)
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	/** A new quote with one line from the price of the project */
	create: async ({ locals, params }) => {
		const { supabase, timezone } = locals
		const { project, vatRate, vatTreatment } = await vatSettings(locals, params.id)
		if (!project?.client_id) return failMessage('Link a client to this project first.')
		if (await latestQuote(supabase, params.id)) return failMessage('There is already a quote.')

		const { data: quote, error } = await supabase
			.from('quotes')
			.insert({
				project_id: params.id,
				vat_treatment: vatTreatment,
				valid_until: addDays(todayIn(timezone), VALID_DAYS)
			})
			.select('id')
			.single()
		if (error) return failWith(error)

		if (project.price) {
			const hourly = project.price_type === 'hourly'
			await supabase.from('quote_lines').insert({
				quote_id: quote.id,
				description: project.title,
				quantity: hourly ? (project.estimated_hours ?? 1) : 1,
				unit_price: project.price,
				vat_rate: vatRate
			})
		}
		redirect(303, `/projects/${params.id}/quote`)
	},

	save: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const { error } = await locals.supabase
			.from('quotes')
			.update({ intro: text(formData, 'intro'), valid_until: text(formData, 'valid_until') })
			.eq('id', id(formData))
			.eq('project_id', params.id)
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	addLine: async ({ request, locals }) => {
		const { supabase } = locals
		const formData = await request.formData()
		const quoteId = id(formData)
		const description = text(formData, 'description')
		const unitPrice = number(formData, 'unit_price')
		if (!description || unitPrice === null) return failMessage('Fill in a description and a price.')

		const { count } = await supabase
			.from('quote_lines')
			.select('id', { count: 'exact', head: true })
			.eq('quote_id', quoteId)
		const { error } = await supabase.from('quote_lines').insert({
			quote_id: quoteId,
			description,
			quantity: number(formData, 'quantity') ?? 1,
			unit_price: unitPrice,
			vat_rate: Number(oneOf(text(formData, 'vat_rate'), VAT_RATES.map(String), '21')),
			position: count ?? 0
		})
		if (error) return failWith(error)
	},

	removeLine: async ({ request, locals }) => {
		const { error } = await locals.supabase
			.from('quote_lines')
			.delete()
			.eq('id', id(await request.formData()))
		if (error) return failWith(error)
	},

	send: async ({ locals, params, url }) => {
		const { supabase, user } = locals
		const quote = await latestQuote(supabase, params.id)
		if (quote?.status !== 'draft') return failMessage('Only a draft can be sent.')
		const { project, vatTreatment } = await vatSettings(locals, params.id)

		const parties = await liveParties(supabase, user?.id ?? '', project?.client_id ?? null)
		const missing = missingDetails({ ...parties, vatTreatment, needsIban: false })
		if (missing) return failMessage(missing)

		// The btw may have changed since the draft was made, for example with the KOR
		const { error } = await supabase
			.from('quotes')
			.update({ status: 'sent', vat_treatment: vatTreatment })
			.eq('id', quote.id)
		if (error) return failWith(error)

		const paper = await loadQuotePaper(supabase, quote.id, { projectId: params.id })
		const nl = languageFor(paper?.client.country) === 'nl'
		const mailed = paper
			? await mailClient(
					{ locals, url },
					{
						kind: 'quote',
						projectId: params.id,
						values: {
							number: paper.number,
							total: euro(paper.total),
							vat: vatTreatment === 'standard' ? (nl ? ' incl. btw' : ' incl. VAT') : ''
						},
						attachment: async () => ({ name: paperName(paper), bytes: await paperPdf(paper) })
					}
				)
			: ''
		return { success: `Sent. ${mailed}` }
	},

	/** Back to a draft, so you can change it. The client no longer sees it. */
	withdraw: async ({ request, locals, params }) => {
		const { error } = await locals.supabase
			.from('quotes')
			.update({ status: 'draft' })
			.eq('id', id(await request.formData()))
			.eq('project_id', params.id)
			.eq('status', 'sent')
		if (error) return failWith(error)
		return { success: 'Back to draft. The client no longer sees it.' }
	},

	/** For an answer you got by email or phone */
	answer: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const accepted = text(formData, 'answer') === 'accepted'
		const { error } = await locals.supabase
			.from('quotes')
			.update({ status: accepted ? 'accepted' : 'declined' })
			.eq('id', id(formData))
			.eq('project_id', params.id)
			.eq('status', 'sent')
		if (error) return failWith(error)
		if (accepted)
			await locals.supabase
				.from('project_steps')
				.update({ completed_at: new Date().toISOString() })
				.eq('project_id', params.id)
				.in('label', ['Quote', 'quote', 'Offerte', 'offerte'])
				.is('completed_at', null)
		return { success: accepted ? 'Marked as accepted.' : 'Marked as declined.' }
	},

	/** Copies the quote into a new draft; the old one stays as it was */
	newVersion: async ({ locals, params }) => {
		const { supabase, timezone } = locals
		const current = await latestQuote(supabase, params.id)
		if (!current || current.status === 'draft') return failMessage('This is still a draft.')
		const { vatTreatment } = await vatSettings(locals, params.id)
		const [{ data: lines }, { data: copy, error }] = await Promise.all([
			supabase
				.from('quote_lines')
				.select('description, quantity, unit_price, vat_rate, position')
				.eq('quote_id', current.id),
			supabase
				.from('quotes')
				.insert({
					project_id: params.id,
					intro: current.intro,
					vat_treatment: vatTreatment,
					valid_until: addDays(todayIn(timezone), VALID_DAYS)
				})
				.select('id')
				.single()
		])
		if (error) return failWith(error)
		if (lines?.length) {
			const { error: linesError } = await supabase
				.from('quote_lines')
				.insert(lines.map((line) => ({ ...line, quote_id: copy.id })))
			if (linesError) return failWith(linesError)
		}
		redirect(303, `/projects/${params.id}/quote`)
	},

	delete: async ({ request, locals, params }) => {
		const { error } = await locals.supabase
			.from('quotes')
			.delete()
			.eq('id', id(await request.formData()))
			.eq('project_id', params.id)
			.eq('status', 'draft')
		if (error) return failWith(error)
		redirect(303, `/projects/${params.id}/quote`)
	},

	/** Makes a draft factuur with the lines of the accepted quote */
	makeInvoice: async ({ locals, params }) => {
		const { supabase } = locals
		const quote = await latestQuote(supabase, params.id)
		if (quote?.status !== 'accepted') return failMessage('Your client has to accept it first.')
		const { project, vatTreatment } = await vatSettings(locals, params.id)
		if (!project?.client_id) return failMessage('Link a client to this project first.')

		const { data: lines } = await supabase
			.from('quote_lines')
			.select('description, quantity, unit_price, vat_rate, position')
			.eq('quote_id', quote.id)
		const { data: invoice, error } = await supabase
			.from('invoices')
			.insert({
				client_id: project.client_id,
				project_id: params.id,
				vat_treatment: vatTreatment
			})
			.select('id')
			.single()
		if (error) return failWith(error)
		const { error: linesError } = await supabase
			.from('invoice_lines')
			.insert((lines ?? []).map((line) => ({ ...line, invoice_id: invoice.id })))
		if (linesError) return failWith(linesError)
		redirect(303, `/finance/invoices/${invoice.id}`)
	}
}
