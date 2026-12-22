import { id, text, failMessage, failWith } from '#lib/server/form.js'
import { mailClient } from '#lib/server/email.js'
import { BOARD_COLUMNS, cardStatus } from '#lib/agenda/lists.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params, parent }) => {
	const { project } = await parent()
	const { data: cards } = await locals.supabase
		.from('agenda_items')
		.select('id, title, board_status, client_review_status, client_feedback, due_date')
		.eq('project_id', params.id)
		.not('board_status', 'is', null)
		.order('due_date', { nullsFirst: false })

	const client = project.clients?.name ?? null
	return {
		calm: true,
		columns: BOARD_COLUMNS.map((column) => ({
			...column,
			cards: (cards ?? [])
				.filter((card) => card.board_status === column.status)
				.map((card) => ({
					id: card.id,
					title: card.title,
					status: cardStatus(card, client),
					feedback: card.client_review_status === 'changes_requested' ? card.client_feedback : null
				}))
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
	},

	/** Moves a card. In review the client can approve it in the portal, so they get an email. */
	move: async ({ request, locals, params, url }) => {
		const formData = await request.formData()
		const to = BOARD_COLUMNS.find(({ status }) => status === text(formData, 'to'))
		if (!to) return failMessage('Choose a column.')
		const { data: card, error } = await locals.supabase
			.from('agenda_items')
			.update({ board_status: to.status })
			.eq('id', id(formData))
			.eq('project_id', params.id)
			.not('board_status', 'is', null)
			.select('title')
			.maybeSingle()
		if (error) return failWith(error)
		if (!card) return failMessage('Card not found.')
		const mailed =
			to.status === 'in_review'
				? await mailClient(
						{ locals, url },
						{ kind: 'review', projectId: params.id, values: { title: card.title } }
					)
				: ''
		return { success: `Moved to ${to.heading.toLowerCase()}. ${mailed}`.trim(), moved: true }
	}
}
