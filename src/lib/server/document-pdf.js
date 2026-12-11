import PdfPrinter from 'pdfmake/src/printer.js'
import { IMAGE_PREFIX } from '#lib/documents/content.js'
import { DOCUMENTS_BUCKET } from '#lib/server/documents.js'

/** @typedef {import('#lib/documents/content.js').Node} Node */
/** @typedef {import('#lib/documents/content.js').Section} Section */

/**
 * The PDF uses the standard PDF fonts, so no font files have to be shipped
 * and the file stays small. Helvetica reads well on screen and on paper.
 */
const Printer = /** @type {any} */ (PdfPrinter)
const printer = new Printer({
	Helvetica: {
		normal: 'Helvetica',
		bold: 'Helvetica-Bold',
		italics: 'Helvetica-Oblique',
		bolditalics: 'Helvetica-BoldOblique'
	}
})

const INK = '#141414'
const QUIET = '#5e584e'

/** Base64 without Node types, in pieces so big pictures do not overflow the stack */
const toBase64 = (/** @type {Uint8Array} */ bytes) => {
	let binary = ''
	for (let at = 0; at < bytes.length; at += 0x8000)
		binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
	return btoa(binary)
}

/** pdfmake only draws JPG and PNG pictures */
const DRAWABLE = new Set(['image/jpeg', 'image/png'])

/**
 * Downloads the pictures of the document so they can be put in the PDF.
 * @param {App.Locals['supabase']} supabase
 * @param {Section[]} sections
 */
const loadPictures = async (supabase, sections) => {
	/** @type {Set<string>} */
	const paths = new Set()
	const walk = (/** @type {Node} */ node) => {
		if (node.type === 'image' && node.attrs?.src?.startsWith(IMAGE_PREFIX))
			paths.add(node.attrs.src.slice(IMAGE_PREFIX.length))
		node.content?.forEach(walk)
	}
	sections.forEach((section) => walk(section.content))

	/** @type {Map<string, string>} */
	const pictures = new Map()
	await Promise.all(
		[...paths].map(async (path) => {
			const { data } = await supabase.storage.from(DOCUMENTS_BUCKET).download(path)
			if (!data || !DRAWABLE.has(data.type)) return
			const base64 = toBase64(new Uint8Array(await data.arrayBuffer()))
			pictures.set(`${IMAGE_PREFIX}${path}`, `data:${data.type};base64,${base64}`)
		})
	)
	return pictures
}

/**
 * Turns the editor JSON into pdfmake blocks.
 * @param {Node} node
 * @param {Map<string, string>} pictures
 * @returns {any[]}
 */
export const toPdfBlocks = (node, pictures) => {
	/** @returns {any} */
	const inline = (/** @type {Node} */ child) => {
		if (child.type === 'hardBreak') return { text: '\n' }
		const marks = new Set((child.marks ?? []).map((mark) => mark.type))
		return { text: child.text ?? '', bold: marks.has('bold'), italics: marks.has('italic') }
	}
	/** @returns {any} */
	const block = (/** @type {Node} */ child) => {
		const inner = child.content ?? []
		switch (child.type) {
			case 'paragraph':
				return { text: inner.length ? inner.map(inline) : ' ', margin: [0, 0, 0, 6] }
			case 'heading':
				return {
					text: inner.map(inline),
					bold: true,
					fontSize: child.attrs?.level === 3 ? 11 : 12.5,
					margin: [0, 6, 0, 4]
				}
			case 'bulletList':
				return { ul: inner.map(block), margin: [0, 0, 0, 6] }
			case 'orderedList':
				return { ol: inner.map(block), margin: [0, 0, 0, 6] }
			case 'listItem':
				return { stack: inner.map(block) }
			case 'horizontalRule':
				return {
					canvas: [
						{ type: 'line', x1: 0, y1: 0, x2: 460, y2: 0, lineWidth: 0.75, lineColor: '#cfc9be' }
					],
					margin: [0, 6, 0, 10]
				}
			case 'image': {
				const data = pictures.get(child.attrs?.src)
				return data
					? { image: data, fit: [460, 300], margin: [0, 4, 0, 10] }
					: { text: '[picture]', color: QUIET, margin: [0, 0, 0, 6] }
			}
			default:
				return { stack: inner.map(block) }
		}
	}
	return (node.content ?? []).map(block)
}

/**
 * Makes the PDF of a briefing or debriefing.
 * @param {{
 *   supabase: App.Locals['supabase'],
 *   kind: string,
 *   version: number,
 *   project: string,
 *   forText: string,
 *   fromText: string,
 *   date: string,
 *   color: string | null,
 *   sections: Section[]
 * }} doc
 * @returns {Promise<Uint8Array>}
 */
export const documentPdf = async (doc) => {
	const pictures = await loadPictures(doc.supabase, doc.sections)
	const accent = doc.color && /^#[0-9a-f]{6}$/i.test(doc.color) ? doc.color : INK

	const definition = {
		pageSize: 'A4',
		pageMargins: [64, 64, 64, 64],
		info: { title: `${doc.kind} ${doc.project}`, author: doc.fromText },
		defaultStyle: { font: 'Helvetica', fontSize: 10.5, lineHeight: 1.35, color: INK },
		footer: (/** @type {number} */ page, /** @type {number} */ pages) => ({
			text: `${doc.project} · ${doc.kind} · page ${page} of ${pages}`,
			alignment: 'center',
			fontSize: 8,
			color: QUIET,
			margin: [0, 24, 0, 0]
		}),
		content: [
			{
				text: `${doc.kind.toUpperCase()} · VERSION ${doc.version}`,
				fontSize: 8,
				bold: true,
				characterSpacing: 1,
				color: QUIET
			},
			{ text: doc.project, fontSize: 22, bold: true, margin: [0, 4, 0, 4] },
			{ text: `${doc.forText} · from ${doc.fromText} · ${doc.date}`, fontSize: 9.5, color: QUIET },
			{
				canvas: [{ type: 'line', x1: 0, y1: 0, x2: 467, y2: 0, lineWidth: 2, lineColor: accent }],
				margin: [0, 14, 0, 18]
			},
			...doc.sections.flatMap((section) => [
				{ text: section.title, bold: true, fontSize: 12.5, margin: [0, 6, 0, 6] },
				...toPdfBlocks(section.content, pictures),
				{ text: ' ', margin: [0, 0, 0, 6] }
			])
		]
	}

	const pdf = printer.createPdfKitDocument(/** @type {any} */ (definition))
	/** @type {Uint8Array[]} */
	const chunks = []
	return new Promise((resolve, reject) => {
		pdf.on('data', (/** @type {Uint8Array} */ chunk) => chunks.push(chunk))
		pdf.on('end', () => {
			const all = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0))
			let at = 0
			for (const chunk of chunks) {
				all.set(chunk, at)
				at += chunk.length
			}
			resolve(all)
		})
		pdf.on('error', reject)
		pdf.end()
	})
}

/** A file name like DRAM-website-briefing-v1.pdf */
export const pdfName = (
	/** @type {string} */ project,
	/** @type {string} */ kind,
	/** @type {number} */ version
) =>
	`${project.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'}-${kind}-v${version}.pdf`
