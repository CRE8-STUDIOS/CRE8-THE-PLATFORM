import { IMAGE_PREFIX, mapImages } from '#lib/documents/content.js'

export const DOCUMENTS_BUCKET = 'documents'
const SIGNED_FOR = 60 * 60

/** @typedef {import('#lib/documents/content.js').Section} Section */
/** @typedef {App.Locals['supabase']} Supabase */

/** The newest version of the briefing or debriefing of a project, or null */
export const latestDocument = async (
	/** @type {Supabase} */ supabase,
	/** @type {string} */ projectId,
	/** @type {'briefing' | 'debriefing'} */ kind
) => {
	const { data } = await supabase
		.from('project_documents')
		.select('*')
		.eq('project_id', projectId)
		.eq('kind', kind)
		.order('version', { ascending: false })
		.limit(1)
		.maybeSingle()
	return data
}

/** The newest version of both documents, for the docs tab and the overview */
export const projectDocuments = async (
	/** @type {Supabase} */ supabase,
	/** @type {string} */ projectId
) => {
	const [briefing, debriefing] = await Promise.all([
		latestDocument(supabase, projectId, 'briefing'),
		latestDocument(supabase, projectId, 'debriefing')
	])
	return { briefing, debriefing }
}

/**
 * Picture sources in the database are storage paths. The browser needs a
 * signed link, so this swaps every path for a link that works for an hour.
 * @param {Supabase} supabase
 * @param {Section[]} sections
 */
export const withImageLinks = async (supabase, sections) => {
	const paths = new Set()
	for (const section of sections)
		mapImages(section.content, (src) => {
			if (src.startsWith(IMAGE_PREFIX)) paths.add(src.slice(IMAGE_PREFIX.length))
			return src
		})
	if (!paths.size) return sections

	const { data } = await supabase.storage
		.from(DOCUMENTS_BUCKET)
		.createSignedUrls([...paths], SIGNED_FOR)
	const links = new Map((data ?? []).map((row) => [row.path, row.signedUrl]))
	return sections.map((section) => ({
		...section,
		content: mapImages(section.content, (src) =>
			src.startsWith(IMAGE_PREFIX) ? (links.get(src.slice(IMAGE_PREFIX.length)) ?? '') : src
		)
	}))
}

/**
 * Turns a picture source from the editor back into its storage path.
 * Only pictures in this freelancer's own document folder are kept.
 * @param {string} userId
 * @returns {(src: string) => string | null}
 */
export const storedImage = (userId) => (src) => {
	const own = (/** @type {string} */ path) =>
		path.startsWith(`${userId}/doc-images/`) && !path.includes('..')
			? `${IMAGE_PREFIX}${path}`
			: null

	if (src.startsWith(IMAGE_PREFIX)) return own(src.slice(IMAGE_PREFIX.length))
	const marker = `/object/sign/${DOCUMENTS_BUCKET}/`
	const at = src.indexOf(marker)
	if (at === -1) return null
	return own(decodeURIComponent(src.slice(at + marker.length).split('?')[0]))
}

/** Where a picture of a document is stored */
export const imagePath = (
	/** @type {string} */ userId,
	/** @type {string} */ documentId,
	/** @type {string} */ extension
) => `${userId}/doc-images/${documentId}/${crypto.randomUUID()}.${extension}`

/** Ticks off the workflow step with this name, when it is not done yet */
export const completeStep = async (
	/** @type {Supabase} */ supabase,
	/** @type {string} */ projectId,
	/** @type {string} */ label
) =>
	supabase
		.from('project_steps')
		.update({ completed_at: new Date().toISOString() })
		.eq('project_id', projectId)
		.ilike('label', label)
		.is('completed_at', null)
