import { error } from '@sveltejs/kit'
import { whoText, deadlineShort } from '#lib/projects/helpers.js'

/** @type {import('./$types').LayoutServerLoad} */
export const load = async ({ locals, params }) => {
	const { supabase } = locals
	const [
		{ data: project },
		{ count: waitingRequests },
		{ data: contract },
		{ count: answeredDocs }
	] = await Promise.all([
		supabase
			.from('projects')
			.select('*, clients(id, name, email)')
			.eq('id', params.id)
			.maybeSingle(),
		supabase
			.from('requests')
			.select('id', { count: 'exact', head: true })
			.eq('project_id', params.id)
			.eq('status', 'requested'),
		supabase.from('contracts').select('status').eq('project_id', params.id).maybeSingle(),
		supabase
			.from('project_documents')
			.select('id', { count: 'exact', head: true })
			.eq('project_id', params.id)
			.in('status', ['feedback', 'changes_requested'])
	])
	if (!project) error(404, 'Project not found')

	const base = `/projects/${project.id}`
	const paid = project.project_type === 'client'

	const tabs = [
		{
			href: base,
			text: 'Overview',
			help: 'How far the project is, and what to do next. Change the steps if you work differently.'
		},
		{
			href: `${base}/board`,
			text: 'Project board',
			help: 'All tasks for this project. Give a task a date and it shows up in your agenda.'
		},
		{
			href: `${base}/inspo`,
			text: 'Inspo & notes',
			help: 'Moodboards, references, call notes and files. Everything you collect for this project.',
			also: [`${base}/files`]
		},
		{
			href: `${base}/docs`,
			text: paid ? 'Docs & agreements' : 'Docs',
			help: 'Your briefing, debriefing, contract, quote and factuur, and the deal: feedback rounds and who may use the work for how long.',
			badge: (contract?.status === 'sent' ? 1 : 0) + (answeredDocs ?? 0),
			also: [`${base}/contract`, `${base}/quote`]
		},
		...(paid
			? [
					{
						href: `${base}/updates`,
						text: 'Updates',
						help: 'Post progress here. Your client sees the updates you share in the portal.'
					},
					{
						href: `${base}/money`,
						text: 'Money',
						help: 'Quote, hours, what you really earn per hour, and what to put aside for btw and tax.'
					},
					{
						href: `${base}/requests`,
						text: 'Requests',
						help: 'Extra wishes outside the deal. Give them a price, the client approves, and they go on the invoice.',
						badge: waitingRequests ?? 0
					}
				]
			: [])
	]

	return {
		project,
		projectWho: whoText(project),
		projectDeadline: project.deadline ? deadlineShort(project.deadline) : null,
		projectTabs: tabs
	}
}
