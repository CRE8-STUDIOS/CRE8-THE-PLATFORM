import { error, redirect } from '@sveltejs/kit'
import { id, text, file, storagePath, signedUrls, failMessage, failWith } from '#lib/server/form.js'
import {
	BUILT_IN_TEMPLATES,
	DOCUMENT_KINDS,
	hasContent,
	newSection
} from '#lib/documents/content.js'
import { DOCUMENTS_BUCKET, latestDocument, withImageLinks } from '#lib/server/documents.js'
import { shortDate } from '#lib/projects/helpers.js'
import { sendDocumentEmail } from '#lib/server/email.js'

/** @typedef {import('#lib/documents/content.js').Section} Section */

const kindOf = (/** @type {string} */ value) => {
	if (!DOCUMENT_KINDS.includes(/** @type {any} */ (value))) error(404, 'Document not found')
	return /** @type {'briefing' | 'debriefing'} */ (value)
}

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params }) => {
	const { supabase, user } = locals
	const kind = kindOf(params.kind)

	const [
		{ data: project },
		{ data: profile },
		doc,
		briefing,
		{ data: templates },
		{ data: boards },
		{ count: portalCount }
	] = await Promise.all([
		supabase
			.from('projects')
			.select('id, title, color, project_type, collab_name, clients(name)')
			.eq('id', params.id)
			.maybeSingle(),
		supabase
			.from('profiles')
			.select('name, business_name')
			.eq('id', user?.id ?? '')
			.single(),
		latestDocument(supabase, params.id, kind),
		kind === 'debriefing' ? latestDocument(supabase, params.id, 'briefing') : null,
		supabase
			.from('document_templates')
			.select('id, name, sections')
			.eq('kind', 'briefing')
			.order('name'),
		supabase
			.from('moodboards')
			.select('title, moodboard_items(id, type, image_path)')
			.eq('project_id', params.id),
		supabase
			.from('portal_access')
			.select('id', { count: 'exact', head: true })
			.eq('project_id', params.id)
	])
	if (!project) error(404, 'Project not found')

	const pictures = (boards ?? []).flatMap((board) =>
		(board.moodboard_items ?? [])
			.filter((item) => item.type === 'image' && item.image_path)
			.map((item) => ({
				id: item.id,
				path: /** @type {string} */ (item.image_path),
				board: board.title
			}))
	)
	const pictureUrls = await signedUrls(
		supabase,
		'moodboards',
		pictures.map((picture) => picture.path)
	)
	const fileUrl =
		doc?.source === 'uploaded' && doc.file_path
			? ((await signedUrls(supabase, DOCUMENTS_BUCKET, [doc.file_path]))[doc.file_path] ?? null)
			: null

	// For the debriefing: what the client said about the briefing it comes from
	const source =
		kind === 'debriefing' && doc?.based_on_id
			? (
					await supabase
						.from('project_documents')
						.select('id, sections')
						.eq('id', doc.based_on_id)
						.maybeSingle()
				).data
			: kind === 'debriefing'
				? briefing
				: null
	const sourceSections = /** @type {Section[]} */ (source?.sections ?? [])
	const { data: comments } = source
		? await supabase
				.from('document_comments')
				.select('id, section_id, body, author, created_at, used_at')
				.eq('document_id', source.id)
				.eq('author', 'client')
				.order('created_at')
		: { data: [] }

	return {
		focus: true,
		feedback: (comments ?? []).map((comment) => ({
			id: comment.id,
			section: comment.section_id,
			sectionTitle:
				sourceSections.find((section) => section.id === comment.section_id)?.title ??
				'The briefing',
			body: comment.body,
			when: shortDate(comment.created_at.slice(0, 10)),
			used: Boolean(comment.used_at)
		})),
		briefingContent: Object.fromEntries(
			sourceSections.map((section) => [section.id, section.content])
		),
		kind,
		project: {
			id: project.id,
			title: project.title,
			color: project.color,
			forText:
				project.project_type === 'client'
					? `For ${project.clients?.name ?? 'your client'}`
					: project.project_type === 'collab'
						? `With ${project.collab_name ?? 'your collab'}`
						: 'For yourself',
			client: project.project_type === 'client' ? (project.clients?.name ?? null) : null
		},
		fromText: profile?.business_name || profile?.name || 'you',
		doc: doc
			? {
					id: doc.id,
					version: doc.version,
					status: doc.status,
					source: doc.source,
					date: shortDate((doc.sent_at ?? doc.updated_at).slice(0, 10)),
					clientNote: doc.client_note,
					sections: await withImageLinks(supabase, /** @type {Section[]} */ (doc.sections ?? []))
				}
			: null,
		fileUrl,
		canSend: project.project_type === 'client',
		hasPortal: (portalCount ?? 0) > 0,
		hasBriefing: Boolean(
			briefing &&
			(briefing.source === 'uploaded' ||
				/** @type {Section[]} */ (briefing.sections ?? []).some((s) => hasContent(s.content)))
		),
		templates: [
			...(templates ?? []).map((template) => ({
				id: template.id,
				name: template.name,
				titles: /** @type {Section[]} */ (template.sections ?? []).map((section) => section.title),
				own: true
			})),
			...BUILT_IN_TEMPLATES.map((template) => ({
				id: template.id,
				name: template.name,
				titles: template.sections,
				own: false
			}))
		],
		pictures: pictures.map((picture) => ({
			id: picture.id,
			board: picture.board,
			url: pictureUrls[picture.path] ?? ''
		}))
	}
}

/** The next free version number for this kind of document */
const nextVersion = async (
	/** @type {App.Locals['supabase']} */ supabase,
	/** @type {string} */ projectId,
	/** @type {'briefing' | 'debriefing'} */ kind
) => ((await latestDocument(supabase, projectId, kind))?.version ?? 0) + 1

/** @type {import('./$types').Actions} */
export const actions = {
	/** Starts the document from a template, from the briefing, or empty */
	create: async ({ request, locals, params }) => {
		const { supabase } = locals
		const kind = kindOf(params.kind)
		const choice = text(await request.formData(), 'template') ?? 'blank'

		/** @type {Section[]} */
		let sections = [newSection(kind === 'briefing' ? 'Briefing' : 'Debriefing')]
		/** @type {string | null} */
		let basedOn = null

		if (kind === 'debriefing' && choice === 'from-briefing') {
			const briefing = await latestDocument(supabase, params.id, 'briefing')
			if (!briefing) return failMessage('Write the briefing first.')
			basedOn = briefing.id
			sections = [
				.../** @type {Section[]} */ (briefing.sections ?? []).filter(
					(section) => section.title.toLowerCase() !== 'questions for you'
				),
				newSection('Agreed')
			]
		} else {
			const builtIn = BUILT_IN_TEMPLATES.find((template) => template.id === choice)
			if (builtIn) sections = builtIn.sections.map((title) => newSection(title))
			else if (choice !== 'blank') {
				const { data: own } = await supabase
					.from('document_templates')
					.select('sections')
					.eq('id', choice)
					.maybeSingle()
				if (own)
					sections = /** @type {Section[]} */ (own.sections).map((section) =>
						newSection(section.title)
					)
			}
		}

		const { error: insertError } = await supabase.from('project_documents').insert({
			project_id: params.id,
			kind,
			version: await nextVersion(supabase, params.id, kind),
			sections,
			based_on_id: basedOn
		})
		if (insertError) return failWith(insertError)
		redirect(303, `/projects/${params.id}/docs/${kind}`)
	},

	/** Uses a PDF the client sent instead of writing one */
	upload: async ({ request, locals, params }) => {
		const { supabase, user } = locals
		const kind = kindOf(params.kind)
		const upload = file(await request.formData(), 'file')
		if (!upload) return failMessage('Choose a PDF first.')
		if (upload.type !== 'application/pdf') return failMessage('Only PDF files can be used here.')
		if (upload.size > 20 * 1024 * 1024) return failMessage('Keep the PDF under 20 MB.')

		const path = storagePath(user?.id ?? '', ['uploads', params.id], upload.name)
		const { error: uploadError } = await supabase.storage
			.from(DOCUMENTS_BUCKET)
			.upload(path, upload, { contentType: 'application/pdf' })
		if (uploadError) return failWith(uploadError)

		const { error: insertError } = await supabase.from('project_documents').insert({
			project_id: params.id,
			kind,
			version: await nextVersion(supabase, params.id, kind),
			source: 'uploaded',
			file_path: path
		})
		if (insertError) return failWith(insertError)
		redirect(303, `/projects/${params.id}/docs/${kind}`)
	},

	/** Puts the document in the client portal; the email follows once email is connected */
	send: async ({ locals, params }) => {
		const { supabase, user } = locals
		const kind = kindOf(params.kind)
		const doc = await latestDocument(supabase, params.id, kind)
		if (!doc || doc.status !== 'draft') return failMessage('Only a draft can be sent.')
		const written = /** @type {Section[]} */ (doc.sections ?? []).some((section) =>
			hasContent(section.content)
		)
		if (doc.source === 'written' && !written) return failMessage('Write something first.')

		const [{ data: access }, { data: project }, { data: profile }] = await Promise.all([
			supabase
				.from('portal_access')
				.select('invited_email')
				.eq('project_id', params.id)
				.limit(1)
				.maybeSingle(),
			supabase.from('projects').select('title, project_type').eq('id', params.id).single(),
			supabase
				.from('profiles')
				.select('name, business_name')
				.eq('id', user?.id ?? '')
				.single()
		])
		if (project?.project_type !== 'client')
			return failMessage('Only client projects have a portal to send to.')
		if (!access) return failMessage('Invite the client to the portal first.', { needsPortal: true })

		const { error: sendError } = await supabase
			.from('project_documents')
			.update({ status: 'sent', sent_at: new Date().toISOString(), client_note: null })
			.eq('id', doc.id)
		if (sendError) return failWith(sendError)

		await sendDocumentEmail({
			to: access.invited_email,
			project: project.title,
			kind,
			freelancer: profile?.business_name || profile?.name || ''
		})
		return { success: 'Sent.', sent: true }
	},

	/** Marks a comment of the client as used in the debriefing */
	useComment: async ({ request, locals }) => {
		const { error: useError } = await locals.supabase
			.from('document_comments')
			.update({ used_at: new Date().toISOString() })
			.eq('id', id(await request.formData()))
		if (useError) return failWith(useError)
		return { success: 'Saved.' }
	},

	/** Turns a wish from the feedback into a draft request with a price to fill in */
	makeRequest: async ({ request, locals, params }) => {
		const { supabase } = locals
		const { data: comment } = await supabase
			.from('document_comments')
			.select('body')
			.eq('id', id(await request.formData()))
			.maybeSingle()
		if (!comment) return failMessage('Comment not found.')

		const { data: contract } = await supabase
			.from('contracts')
			.select('id')
			.eq('project_id', params.id)
			.maybeSingle()
		const firstLine = comment.body.split(/[.\n]/)[0].trim()
		const { error: requestError } = await supabase.from('requests').insert({
			project_id: params.id,
			contract_id: contract?.id ?? null,
			title: (firstLine || comment.body).slice(0, 80),
			description: comment.body
		})
		if (requestError) return failWith(requestError)
		return { success: 'Request made.', requestMade: true }
	},

	/** After sending, changes go into a new version; the sent one stays as it was */
	newVersion: async ({ locals, params }) => {
		const { supabase } = locals
		const kind = kindOf(params.kind)
		const current = await latestDocument(supabase, params.id, kind)
		if (!current) return failMessage('There is nothing to copy yet.')

		const { error: insertError } = await supabase.from('project_documents').insert({
			project_id: params.id,
			kind,
			version: current.version + 1,
			sections: current.sections,
			based_on_id: current.based_on_id
		})
		if (insertError) return failWith(insertError)
		redirect(303, `/projects/${params.id}/docs/${kind}`)
	},

	/** Saves the section titles of this document as a template for next time */
	saveTemplate: async ({ request, locals, params }) => {
		const { supabase } = locals
		const name = text(await request.formData(), 'name')
		if (!name) return failMessage('Give the template a name.')
		const current = await latestDocument(supabase, params.id, kindOf(params.kind))
		if (!current) return failMessage('There is nothing to save yet.')

		const { error: insertError } = await supabase.from('document_templates').insert({
			name: name.slice(0, 80),
			kind: 'briefing',
			sections: /** @type {Section[]} */ (current.sections ?? []).map((section) => ({
				id: section.id,
				title: section.title,
				content: { type: 'doc', content: [{ type: 'paragraph' }] }
			}))
		})
		if (insertError) return failWith(insertError)
		return { success: 'Template saved.', templateSaved: true }
	},

	/** Throws away a draft, so you can start again */
	discard: async ({ locals, params }) => {
		const { supabase } = locals
		const current = await latestDocument(supabase, params.id, kindOf(params.kind))
		if (!current || current.status !== 'draft')
			return failMessage('Only a draft can be thrown away.')
		const { error: deleteError } = await supabase
			.from('project_documents')
			.delete()
			.eq('id', current.id)
		if (deleteError) return failWith(deleteError)
		if (current.file_path) await supabase.storage.from(DOCUMENTS_BUCKET).remove([current.file_path])
		redirect(303, `/projects/${params.id}/docs/${params.kind}`)
	}
}
