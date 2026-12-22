import { error } from '@sveltejs/kit'
import { text, failMessage, failWith } from '#lib/server/form.js'
import { mailFreelancer } from '#lib/server/email.js'
import { DOCUMENT_KINDS } from '#lib/documents/content.js'
import { withImageLinks } from '#lib/server/documents.js'
import { shortDate } from '#lib/projects/helpers.js'

/** The newest version the client may see; drafts are hidden by the database */
const visibleDocument = async (
	/** @type {App.Locals['supabase']} */ supabase,
	/** @type {string} */ projectId,
	/** @type {string} */ kind
) => {
	if (!DOCUMENT_KINDS.includes(/** @type {any} */ (kind))) error(404, 'Document not found')
	const { data } = await supabase
		.from('project_documents')
		.select('id, kind, version, status, sections, source, file_path, sent_at, client_note')
		.eq('project_id', projectId)
		.eq('kind', /** @type {'briefing' | 'debriefing'} */ (kind))
		.order('version', { ascending: false })
		.limit(1)
		.maybeSingle()
	if (!data) error(404, 'Document not found')
	return data
}

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params }) => {
	const { supabase } = locals
	const { data: projects } = await supabase.rpc('portal_projects')
	const project = (projects ?? []).find(({ project_id }) => project_id === params.projectId)
	if (!project) error(404, 'Project not found')

	const doc = await visibleDocument(supabase, params.projectId, params.kind)
	const [{ data: comments }, sections, file] = await Promise.all([
		supabase
			.from('document_comments')
			.select('id, section_id, body, author, created_at')
			.eq('document_id', doc.id)
			.order('created_at'),
		withImageLinks(supabase, /** @type {any} */ (doc.sections ?? [])),
		doc.source === 'uploaded' && doc.file_path
			? supabase.storage.from('documents').createSignedUrl(doc.file_path, 3600)
			: Promise.resolve({ data: null })
	])

	return {
		project: { id: project.project_id, title: project.title, color: project.color },
		freelancer: project.freelancer_name ?? 'Your freelancer',
		doc: {
			id: doc.id,
			kind: doc.kind,
			version: doc.version,
			status: doc.status,
			source: doc.source,
			date: shortDate((doc.sent_at ?? new Date().toISOString()).slice(0, 10)),
			clientNote: doc.client_note,
			sections
		},
		fileUrl: file.data?.signedUrl ?? null,
		comments: (comments ?? []).map((comment) => ({
			id: comment.id,
			section: comment.section_id,
			body: comment.body,
			author: comment.author
		}))
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	comment: async ({ request, locals }) => {
		const formData = await request.formData()
		const body = text(formData, 'body')
		if (!body) return failMessage('Write your comment first.')
		const { error: commentError } = await locals.supabase.rpc('client_comment_document', {
			p_document_id: text(formData, 'document_id') ?? '',
			p_section_id: text(formData, 'section_id') ?? '',
			p_body: body
		})
		if (commentError) return failWith(commentError)
		return { success: 'Comment saved.' }
	},

	deleteComment: async ({ request, locals }) => {
		const { error: deleteError } = await locals.supabase.rpc('client_delete_comment', {
			p_comment_id: text(await request.formData(), 'id') ?? ''
		})
		if (deleteError) return failWith(deleteError)
		return { success: 'Comment removed.' }
	},

	sendFeedback: async ({ request, locals, params, url }) => {
		const { error: sendError } = await locals.supabase.rpc('client_send_feedback', {
			p_document_id: text(await request.formData(), 'document_id') ?? ''
		})
		if (sendError) return failWith(sendError)
		await mailFreelancer({ locals, url }, params.projectId, 'feedback', {
			what: params.kind,
			path: `/projects/${params.projectId}/docs/${params.kind}`
		})
		return { success: 'Feedback sent. Thank you!' }
	},

	respond: async ({ request, locals, params, url }) => {
		const formData = await request.formData()
		const approve = text(formData, 'answer') === 'approve'
		const note = text(formData, 'note')
		if (!approve && !note) return failMessage('Tell what you would like changed.')
		const { error: respondError } = await locals.supabase.rpc('client_respond_document', {
			p_document_id: text(formData, 'document_id') ?? '',
			p_approve: approve,
			p_note: note ?? undefined
		})
		if (respondError) return failWith(respondError)
		await mailFreelancer({ locals, url }, params.projectId, approve ? 'approved' : 'changes', {
			what: params.kind,
			note,
			path: `/projects/${params.projectId}/docs/${params.kind}`
		})
		return { success: approve ? 'Approved. Thank you!' : 'Sent. You will get a new version.' }
	}
}
