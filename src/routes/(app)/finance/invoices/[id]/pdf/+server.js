import { error } from '@sveltejs/kit'
import { paperName, paperPdf } from '#lib/server/paper-pdf.js'
import { loadInvoicePaper } from '#lib/server/papers.js'
import { pdfResponse } from '#lib/server/pdf.js'

/** @type {import('./$types').RequestHandler} */
export const GET = async ({ locals, params }) => {
	const paper = await loadInvoicePaper(locals.supabase, params.id)
	if (!paper) error(404, 'Factuur not found')
	return pdfResponse(await paperPdf(paper), paperName(paper))
}
