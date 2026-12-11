import { error, json } from '@sveltejs/kit'
import { cleanSections, hasContent } from '#lib/documents/content.js'
import { completeStep, latestDocument, storedImage } from '#lib/server/documents.js'

/**
 * Autosave of the editor. Only the newest version, only while it is a draft.
 * @type {import('./$types').RequestHandler}
 */
export const PUT = async ({ request, locals, params }) => {
	const { supabase, user } = locals
	if (!user) error(401, 'Log in first')
	if (params.kind !== 'briefing' && params.kind !== 'debriefing') error(404, 'Not found')

	const body = await request.json().catch(() => null)
	const doc = await latestDocument(supabase, params.id, params.kind)
	if (!doc || doc.id !== body?.id) error(409, 'This is not the newest version anymore')
	if (doc.status !== 'draft' || doc.source !== 'written')
		error(409, 'Sent documents can not be changed')

	const sections = cleanSections(body?.sections, storedImage(user.id))
	const { error: saveError } = await supabase
		.from('project_documents')
		.update({ sections })
		.eq('id', doc.id)
	if (saveError) error(500, saveError.message)

	if (params.kind === 'briefing' && sections.some((section) => hasContent(section.content)))
		await completeStep(supabase, params.id, 'briefing')

	return json({ saved: true })
}
