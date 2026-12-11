import { text, failMessage, failWith } from '#lib/server/form.js'
import { fileSize } from '#lib/utils/format.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params }) => {
	const { supabase } = locals
	const [{ data: moodboards }, { data: notes }, { data: files }] = await Promise.all([
		supabase
			.from('moodboards')
			.select('id, title, moodboard_items(count)')
			.eq('project_id', params.id)
			.order('created_at'),
		supabase
			.from('notes')
			.select('id, title, body, updated_at')
			.eq('project_id', params.id)
			.order('updated_at', { ascending: false })
			.limit(6),
		supabase
			.from('project_files')
			.select('id, name, size_bytes')
			.eq('project_id', params.id)
			.order('created_at', { ascending: false })
	])

	return {
		calm: true,
		moodboards: (moodboards ?? []).map((board) => ({
			id: board.id,
			title: board.title,
			items: board.moodboard_items?.[0]?.count ?? 0
		})),
		notes: (notes ?? []).map((note) => ({
			id: note.id,
			text: note.title || (note.body ?? '').slice(0, 120),
			updated: note.updated_at.slice(0, 10)
		})),
		files: (files ?? [])
			.slice(0, 5)
			.map((row) => ({ id: row.id, name: row.name, size: fileSize(row.size_bytes) })),
		fileCount: (files ?? []).length
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	addNote: async ({ request, locals, params }) => {
		const body = text(await request.formData(), 'body')
		if (!body) return failMessage('Write something first.')

		const { error } = await locals.supabase.from('notes').insert({ body, project_id: params.id })
		if (error) return failWith(error)
		return { success: 'Saved.' }
	}
}
