import { error, redirect } from '@sveltejs/kit'
import { DOCUMENT_KINDS } from '#lib/documents/content.js'
import { DOCUMENTS_BUCKET, latestDocument } from '#lib/server/documents.js'
import { documentPdf, pdfName } from '#lib/server/document-pdf.js'
import { shortDate } from '#lib/projects/helpers.js'

/**
 * The newest version of the briefing or debriefing as a PDF.
 * An uploaded PDF is simply opened.
 * @type {import('./$types').RequestHandler}
 */
export const GET = async ({ locals, params }) => {
	const { supabase, user } = locals
	if (!user) error(401, 'Log in first')
	if (!DOCUMENT_KINDS.includes(/** @type {any} */ (params.kind))) error(404, 'Not found')
	const kind = /** @type {'briefing' | 'debriefing'} */ (params.kind)

	const [doc, { data: project }, { data: profile }] = await Promise.all([
		latestDocument(supabase, params.id, kind),
		supabase
			.from('projects')
			.select('title, color, project_type, collab_name, clients(name)')
			.eq('id', params.id)
			.maybeSingle(),
		supabase.from('profiles').select('name, business_name').eq('id', user.id).single()
	])
	if (!doc || !project) error(404, 'Document not found')

	if (doc.source === 'uploaded' && doc.file_path) {
		const { data } = await supabase.storage
			.from(DOCUMENTS_BUCKET)
			.createSignedUrl(doc.file_path, 300)
		if (!data?.signedUrl) error(404, 'PDF not found')
		redirect(303, data.signedUrl)
	}

	const pdf = await documentPdf({
		supabase,
		kind,
		version: doc.version,
		project: project.title,
		forText:
			project.project_type === 'client'
				? `For ${project.clients?.name ?? 'the client'}`
				: project.project_type === 'collab'
					? `With ${project.collab_name ?? 'the collab'}`
					: 'For yourself',
		fromText: profile?.business_name || profile?.name || '',
		date: shortDate((doc.sent_at ?? doc.updated_at).slice(0, 10)),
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
