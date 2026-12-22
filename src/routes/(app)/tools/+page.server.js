import { workspaceTools } from '#lib/workspace/tools.js'

/** How many recent boards and notes the page shows */
const RECENT = 6

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals }) => {
	const { supabase } = locals
	const [boards, notes] = await Promise.all([
		supabase
			.from('moodboards')
			.select('id, title, updated_at, projects(title)', { count: 'exact' })
			.order('updated_at', { ascending: false })
			.limit(RECENT),
		supabase
			.from('notes')
			.select('id, title, body, updated_at, projects(title)', { count: 'exact' })
			.order('updated_at', { ascending: false })
			.limit(RECENT)
	])

	return {
		tools: workspaceTools({ moodboards: boards.count, notes: notes.count }),
		recent: [
			...(boards.data ?? []).map((board) => ({
				id: board.id,
				title: board.title,
				kind: 'Moodboard',
				project: board.projects?.title ?? null,
				edited: board.updated_at,
				href: `/moodboards/${board.id}`
			})),
			...(notes.data ?? []).map((note) => ({
				id: note.id,
				title: note.title || (note.body ?? '').split('\n')[0].slice(0, 60) || 'Note',
				kind: 'Note',
				project: note.projects?.title ?? null,
				edited: note.updated_at,
				href: '/notes'
			}))
		]
			.sort((a, b) => b.edited.localeCompare(a.edited))
			.slice(0, RECENT)
	}
}
