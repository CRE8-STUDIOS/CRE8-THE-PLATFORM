import { error } from '@sveltejs/kit'
import { paperName, paperPdf } from '#lib/server/paper-pdf.js'
import { loadQuotePaper, withPortalProject } from '#lib/server/papers.js'
import { pdfResponse } from '#lib/server/pdf.js'

/** @type {import('./$types').RequestHandler} */
export const GET = async ({ locals, params }) => {
	const paper = await withPortalProject(
		locals.supabase,
		params.projectId,
		await loadQuotePaper(locals.supabase, params.id, {
			projectId: params.projectId,
			sentOnly: true
		})
	)
	if (!paper) error(404, 'Quote not found')
	return pdfResponse(await paperPdf(paper), paperName(paper))
}
