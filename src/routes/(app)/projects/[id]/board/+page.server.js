import { text, failMessage, failWith } from '#lib/server/form.js'
import { cardStatus } from '#lib/agenda/lists.js'

const COLUMNS = [
	{ status: 'todo', heading: 'Todo' },
	{ status: 'in_progress', heading: 'In progress' },
	{ status: 'in_review', heading: 'In review' },
	{ status: 'done', heading: 'Done' }
]

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params, parent }) => {
	const { project } = await parent()
	const { data: cards } = await locals.supabase
		.from('agenda_items')
		.select('id, title, board_status, client_review_status, due_date')
		.eq('project_id', params.id)
		.not('board_status', 'is', null)
		.order('due_date', { nullsFirst: false })

	const client = project.clients?.name ?? null
	return {
		calm: true,
		columns: COLUMNS.map((column) => ({
			heading: column.heading,
			cards: (cards ?? [])
				.filter((card) => card.board_status === column.status)
				.map((card) => ({ id: card.id, title: card.title, status: cardStatus(card, client) }))
		}))
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	/** A new card in Todo. With a date it also shows up in the agenda. */
	addTask: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const title = text(formData, 'title')
		if (!title) return failMessage('What is the task?')

		const { error } = await locals.supabase.from('agenda_items').insert({
			type: 'task',
			title,
			project_id: params.id,
			due_date: text(formData, 'due_date'),
			board_status: 'todo'
		})
		if (error) return failWith(error)
		return { success: 'Saved.' }
	}
}
