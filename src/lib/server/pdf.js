import PdfPrinter from 'pdfmake/src/printer.js'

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

export const INK = '#141414'
export const QUIET = '#5e584e'

/**
 * Draws a pdfmake definition.
 * @param {Record<string, unknown>} definition
 * @returns {Promise<Uint8Array>}
 */
export const renderPdf = (definition) => {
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

/** The response that downloads a PDF. Never cached, because it is private. */
export const pdfResponse = (/** @type {Uint8Array} */ pdf, /** @type {string} */ name) =>
	new Response(/** @type {BodyInit} */ (/** @type {unknown} */ (pdf)), {
		headers: {
			'content-type': 'application/pdf',
			'content-disposition': `attachment; filename="${name.replace(/[^a-zA-Z0-9._-]+/g, '-')}"`,
			'cache-control': 'private, no-store'
		}
	})
