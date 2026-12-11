/**
 * Documents (briefing and debriefing) are a list of sections.
 * Every section has its own editor content in the Tiptap JSON shape:
 * { type: 'doc', content: [ { type: 'paragraph', content: [ { type: 'text', text } ] } ] }
 * These helpers have no database calls and no DOM, so the server, the PDF
 * and the portal can all use them.
 */

/** @typedef {{ type: string, text?: string, attrs?: Record<string, any>, marks?: { type: string }[], content?: Node[] }} Node */
/** @typedef {{ id: string, title: string, content: Node }} Section */

export const DOCUMENT_KINDS = /** @type {const} */ (['briefing', 'debriefing'])

/** Pictures are stored as "cre8-image:<path in the documents bucket>" */
export const IMAGE_PREFIX = 'cre8-image:'

export const emptyDoc = () =>
	/** @type {Node} */ ({ type: 'doc', content: [{ type: 'paragraph' }] })

/** A short random id for a section, stable once saved */
export const sectionId = () => `s${Math.random().toString(36).slice(2, 9)}`

/** @param {string} title @param {string[]} [lines] */
export const newSection = (title, lines = []) =>
	/** @type {Section} */ ({
		id: sectionId(),
		title,
		content: lines.length
			? {
					type: 'doc',
					content: lines.map((line) => ({
						type: 'paragraph',
						content: [{ type: 'text', text: line }]
					}))
				}
			: emptyDoc()
	})

/** The templates every freelancer has, next to their own */
export const BUILT_IN_TEMPLATES = [
	{
		id: 'website',
		name: 'Website briefing',
		kind: 'briefing',
		sections: [
			'About the project',
			'The goal',
			'Who it is for',
			"What I'll deliver",
			'Look and feel',
			'Timeline',
			'Questions for you'
		]
	},
	{
		id: 'general',
		name: 'General briefing',
		kind: 'briefing',
		sections: [
			'About the project',
			'The goal',
			"What I'll deliver",
			'Timeline',
			'Questions for you'
		]
	},
	{
		id: 'shoot',
		name: 'Shoot briefing',
		kind: 'briefing',
		sections: [
			'About the shoot',
			'The look',
			'Location and date',
			'Team',
			'What I will deliver',
			'Questions for you'
		]
	}
]

/** All text in a node, for search, comparing and checking if something was written */
/** @returns {string} */
export const textOf = (/** @type {Node | undefined | null} */ node) => {
	if (!node) return ''
	if (node.type === 'text') return node.text ?? ''
	/** @type {string[]} */
	const inner = (node.content ?? []).map(textOf)
	const block = ['paragraph', 'heading', 'listItem'].includes(node.type)
	return block ? `${inner.join('')}\n` : inner.join('')
}

/** True when a section has words or a picture in it */
export const hasContent = (/** @type {Node | undefined | null} */ node) => {
	if (!node) return false
	if (node.type === 'image') return true
	if (node.type === 'text') return Boolean(node.text?.trim())
	return (node.content ?? []).some(hasContent)
}

/** True when two sections say the same, ignoring spaces at the ends */
export const sameContent = (/** @type {Node} */ a, /** @type {Node} */ b) =>
	textOf(a).trim().replace(/\s+/g, ' ') === textOf(b).trim().replace(/\s+/g, ' ') &&
	imagesOf(a).join() === imagesOf(b).join()

/** Every picture source in a node */
export const imagesOf = (/** @type {Node | undefined | null} */ node) => {
	/** @type {string[]} */
	const found = []
	const walk = (/** @type {Node} */ child) => {
		if (child.type === 'image' && child.attrs?.src) found.push(child.attrs.src)
		child.content?.forEach(walk)
	}
	if (node) walk(node)
	return found
}

/** Changes every picture source with a function, without touching the rest */
export const mapImages = (
	/** @type {Node} */ node,
	/** @type {(src: string) => string} */ change
) => {
	/** @returns {Node} */
	const walk = (/** @type {Node} */ child) => ({
		...child,
		...(child.type === 'image' && child.attrs?.src
			? { attrs: { ...child.attrs, src: change(child.attrs.src) } }
			: {}),
		...(child.content ? { content: child.content.map(walk) } : {})
	})
	return walk(node)
}

const ALLOWED = new Set([
	'doc',
	'paragraph',
	'heading',
	'text',
	'bulletList',
	'orderedList',
	'listItem',
	'image',
	'horizontalRule',
	'hardBreak'
])
const MARKS = new Set(['bold', 'italic'])

/**
 * Cleans what the browser sends before it is saved: only the blocks and marks
 * the editor makes, no unknown attributes, and picture links back to their storage path.
 * @param {unknown} raw
 * @param {(src: string) => string | null} toStored
 * @returns {Node}
 */
export const cleanDoc = (raw, toStored) => {
	/** @returns {Node | null} */
	const walk = (/** @type {any} */ node) => {
		if (!node || typeof node !== 'object' || !ALLOWED.has(node.type)) return null
		/** @type {Node} */
		const clean = { type: node.type }
		if (node.type === 'text') {
			if (typeof node.text !== 'string' || !node.text) return null
			clean.text = node.text.slice(0, 20000)
			const marks = (Array.isArray(node.marks) ? node.marks : []).filter(
				(/** @type {any} */ mark) => MARKS.has(mark?.type)
			)
			if (marks.length) clean.marks = marks.map((/** @type {any} */ mark) => ({ type: mark.type }))
			return clean
		}
		if (node.type === 'heading') clean.attrs = { level: node.attrs?.level === 3 ? 3 : 2 }
		if (node.type === 'orderedList' && Number.isInteger(node.attrs?.start))
			clean.attrs = { start: node.attrs.start }
		if (node.type === 'image') {
			const src = typeof node.attrs?.src === 'string' ? toStored(node.attrs.src) : null
			if (!src) return null
			clean.attrs = {
				src,
				alt: typeof node.attrs?.alt === 'string' ? node.attrs.alt.slice(0, 200) : ''
			}
			return clean
		}
		if (Array.isArray(node.content)) {
			const children = node.content.map(walk).filter(Boolean)
			if (children.length) clean.content = /** @type {Node[]} */ (children)
		}
		return clean
	}
	const doc = walk(raw)
	return doc && doc.type === 'doc' ? doc : emptyDoc()
}

/** Cleans the whole list of sections */
export const cleanSections = (
	/** @type {unknown} */ raw,
	/** @type {(src: string) => string | null} */ toStored
) =>
	(Array.isArray(raw) ? raw : [])
		.filter((section) => section && typeof section === 'object')
		.slice(0, 40)
		.map((/** @type {any} */ section) => ({
			id:
				typeof section.id === 'string' && /^[a-z0-9]{1,20}$/i.test(section.id)
					? section.id
					: sectionId(),
			title:
				typeof section.title === 'string'
					? section.title.trim().slice(0, 120) || 'Untitled'
					: 'Untitled',
			content: cleanDoc(section.content, toStored)
		}))

const escape = (/** @type {string} */ value) =>
	value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/**
 * Read only HTML for a section, for the portal and previews. Everything is escaped,
 * so text from the document can never become markup.
 * @param {Node} node
 * @param {(src: string) => string} imageUrl
 */
export const toHtml = (node, imageUrl) => {
	/** @returns {string} */
	const walk = (/** @type {Node} */ child) => {
		const inner = (child.content ?? []).map(walk).join('')
		switch (child.type) {
			case 'doc':
				return inner
			case 'paragraph':
				return `<p>${inner}</p>`
			case 'heading':
				return child.attrs?.level === 3 ? `<h5>${inner}</h5>` : `<h4>${inner}</h4>`
			case 'bulletList':
				return `<ul>${inner}</ul>`
			case 'orderedList':
				return `<ol>${inner}</ol>`
			case 'listItem':
				return `<li>${inner}</li>`
			case 'horizontalRule':
				return '<hr>'
			case 'hardBreak':
				return '<br>'
			case 'image':
				return child.attrs?.src
					? `<img src="${escape(imageUrl(child.attrs.src))}" alt="${escape(child.attrs.alt ?? '')}">`
					: ''
			case 'text': {
				let text = escape(child.text ?? '')
				for (const mark of child.marks ?? []) {
					if (mark.type === 'bold') text = `<strong>${text}</strong>`
					if (mark.type === 'italic') text = `<em>${text}</em>`
				}
				return text
			}
			default:
				return inner
		}
	}
	return walk(node)
}

/** Status in words */
export const STATUS_TEXT = {
	draft: 'Draft',
	sent: 'Sent',
	feedback: 'Feedback received',
	approved: 'Approved',
	changes_requested: 'Changes asked'
}
