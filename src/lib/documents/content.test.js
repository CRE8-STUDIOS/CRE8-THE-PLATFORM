import { describe, expect, it } from 'vitest'
import { cleanSections, hasContent, newSection, sameContent, textOf, toHtml } from './content.js'

const keep = (/** @type {string} */ src) => src

describe('document content', () => {
	it('knows when a section has something in it', () => {
		expect(hasContent(newSection('Empty').content)).toBe(false)
		expect(hasContent(newSection('Full', ['Hello']).content)).toBe(true)
	})

	it('compares sections by their words', () => {
		const a = newSection('A', ['Same words']).content
		const b = newSection('B', ['Same   words ']).content
		expect(sameContent(a, b)).toBe(true)
		expect(sameContent(a, newSection('C', ['Other']).content)).toBe(false)
	})

	it('drops unknown blocks, marks and attributes before saving', () => {
		const [section] = cleanSections(
			[
				{
					id: 'abc',
					title: '  Goal ',
					content: {
						type: 'doc',
						content: [
							{ type: 'script', text: 'x' },
							{
								type: 'paragraph',
								attrs: { onclick: 'x' },
								content: [{ type: 'text', text: 'Hi', marks: [{ type: 'bold' }, { type: 'link' }] }]
							}
						]
					}
				}
			],
			keep
		)
		expect(section.title).toBe('Goal')
		expect(section.content).toEqual({
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', text: 'Hi', marks: [{ type: 'bold' }] }] }
			]
		})
	})

	it('escapes text in the read only html', () => {
		const html = toHtml(newSection('X', ['<b>hi</b>']).content, keep)
		expect(html).toBe('<p>&#60;b&#62;hi&#60;/b&#62;</p>')
	})

	it('reads text with a line per block', () => {
		expect(textOf(newSection('X', ['One', 'Two']).content)).toBe('One\nTwo\n')
	})
})
