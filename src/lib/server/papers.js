/**
 * Loads a factuur or quote ready for the PDF. The database decides who may read
 * it, so the same code works for the freelancer and for the client in the portal.
 */

/** @typedef {import('#lib/server/guide.js').Supabase} Supabase */
/** @typedef {import('#lib/finance/paper.js').Party} Party */
/** @typedef {import('#lib/server/paper-pdf.js').Paper} Paper */

const ISSUER =
	'name, business_name, kvk_number, btw_number, iban, street, postal_code, city, country'
const CLIENT = 'name, company, email, street, postal_code, city, country, btw_number'

/** The details as they are now, for a draft. Once sent, the paper keeps its own copy. */
export const liveParties = async (
	/** @type {Supabase} */ supabase,
	/** @type {string} */ userId,
	/** @type {string | null} */ clientId
) => {
	const [{ data: profile }, { data: client }] = await Promise.all([
		supabase.from('profiles').select(`${ISSUER}, business_type`).eq('id', userId).maybeSingle(),
		clientId
			? supabase.from('clients').select(CLIENT).eq('id', clientId).maybeSingle()
			: Promise.resolve({ data: null })
	])
	return {
		issuer: /** @type {Party} */ (/** @type {unknown} */ (profile ?? {})),
		client: /** @type {Party} */ (/** @type {unknown} */ (client ?? {})),
		businessType: /** @type {any} */ (profile)?.business_type ?? null
	}
}

/**
 * @param {Supabase} supabase
 * @param {string} invoiceId
 * @param {{ projectId?: string, sentOnly?: boolean }} [only] what the portal may open
 * @returns {Promise<Paper | null>}
 */
export const loadInvoicePaper = async (supabase, invoiceId, { projectId, sentOnly } = {}) => {
	let query = supabase.from('invoices').select('*').eq('id', invoiceId)
	if (projectId) query = query.eq('project_id', projectId)
	if (sentOnly) query = query.neq('status', 'draft')
	const { data: invoice } = await query.maybeSingle()
	if (!invoice) return null

	const draft = invoice.status === 'draft'
	const [{ data: lines }, { data: project }, { data: original }, live] = await Promise.all([
		supabase
			.from('invoice_lines')
			.select('description, quantity, unit_price, vat_rate')
			.eq('invoice_id', invoiceId)
			.order('position')
			.order('created_at'),
		invoice.project_id
			? supabase.from('projects').select('title, color').eq('id', invoice.project_id).maybeSingle()
			: Promise.resolve({ data: null }),
		invoice.credits_invoice_id
			? supabase
					.from('invoices')
					.select('invoice_number')
					.eq('id', invoice.credits_invoice_id)
					.maybeSingle()
			: Promise.resolve({ data: null }),
		draft ? liveParties(supabase, invoice.user_id, invoice.client_id) : null
	])

	return {
		kind: 'invoice',
		draft,
		number: invoice.invoice_number,
		issuer: live?.issuer ?? /** @type {Party} */ (invoice.issuer_details ?? {}),
		client: live?.client ?? /** @type {Party} */ (invoice.client_details ?? {}),
		project: project?.title ?? null,
		color: project?.color ?? null,
		date: invoice.issue_date,
		dueDate: invoice.due_date,
		deliveredOn: invoice.delivered_on,
		corrects: invoice.credits_invoice_id ? (original?.invoice_number ?? '') || null : null,
		vatTreatment: invoice.vat_treatment,
		notes: invoice.notes,
		lines: lines ?? [],
		subtotal: Number(invoice.subtotal),
		total: Number(invoice.total)
	}
}

/**
 * @param {Supabase} supabase
 * @param {string} quoteId
 * @param {{ projectId: string, sentOnly?: boolean }} only
 * @returns {Promise<Paper | null>}
 */
export const loadQuotePaper = async (supabase, quoteId, { projectId, sentOnly }) => {
	let query = supabase.from('quotes').select('*').eq('id', quoteId).eq('project_id', projectId)
	if (sentOnly) query = query.neq('status', 'draft')
	const { data: quote } = await query.maybeSingle()
	if (!quote) return null

	const draft = quote.status === 'draft'
	const [{ data: lines }, { data: project }] = await Promise.all([
		supabase
			.from('quote_lines')
			.select('description, quantity, unit_price, vat_rate')
			.eq('quote_id', quoteId)
			.order('position')
			.order('created_at'),
		supabase.from('projects').select('title, color, client_id').eq('id', projectId).maybeSingle()
	])
	const live = draft ? await liveParties(supabase, quote.user_id, project?.client_id ?? null) : null

	return {
		kind: 'quote',
		draft,
		number: quote.quote_number,
		issuer: live?.issuer ?? /** @type {Party} */ (quote.issuer_details ?? {}),
		client: live?.client ?? /** @type {Party} */ (quote.client_details ?? {}),
		project: project?.title ?? null,
		color: project?.color ?? null,
		date: quote.sent_at,
		validUntil: quote.valid_until,
		acceptedAt: quote.status === 'accepted' ? quote.accepted_at : null,
		vatTreatment: quote.vat_treatment,
		intro: quote.intro,
		lines: lines ?? [],
		subtotal: Number(quote.amount_excl_vat ?? 0),
		total: Number(quote.total)
	}
}

/** A client can not read the projects table, so the name and colour come from the portal */
export const withPortalProject = async (
	/** @type {Supabase} */ supabase,
	/** @type {string} */ projectId,
	/** @type {Paper | null} */ paper
) => {
	if (!paper) return null
	const { data } = await supabase.rpc('portal_projects')
	const project = (data ?? []).find(({ project_id }) => project_id === projectId)
	return { ...paper, project: project?.title ?? null, color: project?.color ?? null }
}
