import { error } from '@sveltejs/kit'
import { paperName, paperPdf } from '#lib/server/paper-pdf.js'
import { loadQuotePaper } from '#lib/server/papers.js'
import { pdfResponse } from '#lib/server/pdf.js'

/** @type {import('./$types').RequestHandler} */
export const GET = async ({ locals, params, url }) => {
	const paper = await loadQuotePaper(locals.supabase, url.searchParams.get('id') ?? '', {
		projectId: params.id
	})
	if (!paper) error(404, 'Quote not found')
	return pdfResponse(await paperPdf(paper), paperName(paper))
}
