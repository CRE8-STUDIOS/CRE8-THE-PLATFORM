import { error } from '@sveltejs/kit'
import { paperName, paperPdf } from '#lib/server/paper-pdf.js'
import { loadInvoicePaper, withPortalProject } from '#lib/server/papers.js'
import { pdfResponse } from '#lib/server/pdf.js'

/** @type {import('./$types').RequestHandler} */
export const GET = async ({ locals, params }) => {
	const paper = await withPortalProject(
		locals.supabase,
		params.projectId,
		await loadInvoicePaper(locals.supabase, params.id, {
			projectId: params.projectId,
			sentOnly: true
		})
	)
	if (!paper) error(404, 'Factuur not found')
	return pdfResponse(await paperPdf(paper), paperName(paper))
}
