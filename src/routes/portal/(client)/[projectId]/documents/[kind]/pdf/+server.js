import { error, redirect } from '@sveltejs/kit'
import { DOCUMENT_KINDS } from '#lib/documents/content.js'
import { documentPdf, pdfName } from '#lib/server/document-pdf.js'
import { shortDate } from '#lib/projects/helpers.js'

/**
 * The client downloads the document they can see as a PDF.
 * @type {import('./$types').RequestHandler}
 */
export const GET = async ({ locals, params }) => {
	const { supabase } = locals
	if (!DOCUMENT_KINDS.includes(/** @type {any} */ (params.kind))) error(404, 'Not found')
	const kind = /** @type {'briefing' | 'debriefing'} */ (params.kind)

	const { data: projects } = await supabase.rpc('portal_projects')
	const project = (projects ?? []).find(({ project_id }) => project_id === params.projectId)
	if (!project) error(404, 'Project not found')

	const { data: doc } = await supabase
		.from('project_documents')
		.select('version, sections, source, file_path, sent_at')
		.eq('project_id', params.projectId)
		.eq('kind', kind)
		.order('version', { ascending: false })
		.limit(1)
		.maybeSingle()
	if (!doc) error(404, 'Document not found')

	if (doc.source === 'uploaded' && doc.file_path) {
		const { data } = await supabase.storage.from('documents').createSignedUrl(doc.file_path, 300)
		if (!data?.signedUrl) error(404, 'PDF not found')
		redirect(303, data.signedUrl)
	}

	const pdf = await documentPdf({
		supabase,
		kind,
		version: doc.version,
		project: project.title,
		forText: 'Prepared for you',
		fromText: project.freelancer_name ?? '',
		date: shortDate((doc.sent_at ?? new Date().toISOString()).slice(0, 10)),
		color: project.color,
		sections: /** @type {any} */ (doc.sections ?? [])
	})
	return new Response(/** @type {BodyInit} */ (/** @type {unknown} */ (pdf)), {
		headers: {
			'content-type': 'application/pdf',
			'content-disposition': `attachment; filename="${pdfName(project.title, kind, doc.version)}"`,
			'cache-control': 'private, no-store'
		}
	})
}
