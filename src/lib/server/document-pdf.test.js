import { describe, expect, it } from 'vitest'
import { documentPdf, pdfName, toPdfBlocks } from './document-pdf.js'
import { newSection } from '#lib/documents/content.js'

describe('document pdf', () => {
	it('turns lists and bold text into pdf blocks', () => {
		const blocks = toPdfBlocks(
			{
				type: 'doc',
				content: [
					{ type: 'paragraph', content: [{ type: 'text', text: 'Hi', marks: [{ type: 'bold' }] }] },
					{
						type: 'bulletList',
						content: [
							{
								type: 'listItem',
								content: [{ type: 'paragraph', content: [{ type: 'text', text: 'One' }] }]
							}
						]
					}
				]
			},
			new Map()
		)
		expect(blocks[0].text[0]).toEqual({ text: 'Hi', bold: true, italics: false })
		expect(blocks[1].ul).toHaveLength(1)
	})

	it('makes a real pdf file', async () => {
		const pdf = await documentPdf({
			supabase: /** @type {any} */ ({}),
			kind: 'briefing',
			version: 1,
			project: 'DRAM website',
			forText: 'For DRAM',
			fromText: 'Nayome Doelwijt',
			date: '11 Dec 2026',
			color: '#3b7dd8',
			sections: [newSection('The goal', ['A new website with 3D products.'])]
		})
		expect(new TextDecoder().decode(pdf.subarray(0, 5))).toBe('%PDF-')
	})

	it('names the file after the project', () => {
		expect(pdfName('DRAM website', 'briefing', 2)).toBe('DRAM-website-briefing-v2.pdf')
	})
})
