import { PROJECT_STATUSES } from '#lib/utils/constants.js'
import { shortDate, whoText } from '#lib/projects/helpers.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, url }) => {
	const { supabase } = locals
	const param = url.searchParams.get('status')
	const status = param && PROJECT_STATUSES.includes(param) ? param : null

	const [{ data: projects }, { data: cards }] = await Promise.all([
		supabase
			.from('projects')
			.select('id, title, status, deadline, color, project_type, collab_name, clients(name)')
			.order('created_at', { ascending: false }),
		supabase
			.from('agenda_items')
			.select('project_id, board_status')
			.not('project_id', 'is', null)
			.not('board_status', 'is', null)
	])

	const all = projects ?? []

	/** @type {Record<string, { done: number, total: number }>} */
	const progress = {}
	for (const card of cards ?? []) {
		const id = /** @type {string} */ (card.project_id)
		progress[id] ??= { done: 0, total: 0 }
		progress[id].total += 1
		if (card.board_status === 'done') progress[id].done += 1
	}

	/** @type {Record<string, number>} */
	const counts = { all: all.length }
	for (const project of all) counts[project.status] = (counts[project.status] ?? 0) + 1

	return {
		status,
		counts,
		query: url.searchParams.get('q') ?? '',
		projects: all
			.filter((project) => !status || project.status === status)
			.map((project) => {
				const who = whoText(project)
				return {
					id: project.id,
					title: project.title,
					status: project.status,
					color: project.color,
					who,
					due: project.deadline ? `Due ${shortDate(project.deadline)}` : null,
					progress: progress[project.id] ?? { done: 0, total: 0 },
					search: `${project.title} ${who}`.toLowerCase()
				}
			})
	}
}
