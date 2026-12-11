import { redirect } from '@sveltejs/kit'
import { id, text, number, checkbox, oneOf, failMessage, failWith } from '#lib/server/form.js'
import { projectFromForm, clientOptions } from '#lib/server/projects.js'
import { PROJECT_STATUSES, toOptions } from '#lib/utils/constants.js'
import { todayIn } from '#lib/utils/dates.js'
import { projectDocuments } from '#lib/server/documents.js'
import {
	STEP_TYPES,
	STEP_TYPE_LABELS,
	STEP_TAB,
	currentStep,
	daysUntil,
	nextStepMessage,
	workflowProgress
} from '#lib/projects/helpers.js'

/**
 * When the client answered on a document, that comes first on the overview.
 * @param {Awaited<ReturnType<typeof projectDocuments>>} documents
 * @param {string} client
 * @param {string} base
 */
const documentMessage = ({ briefing, debriefing }, client, base) => {
	if (debriefing?.status === 'changes_requested')
		return {
			kicker: `${client} asked for changes`,
			text: `${client} wants changes in the debriefing. Make a new version.`,
			action: { label: 'Open the debriefing', href: `${base}/docs/debriefing`, strong: true }
		}
	if (briefing?.status === 'feedback' && !debriefing)
		return {
			kicker: 'Feedback is in',
			text: `${client} sent feedback on the briefing. Turn it into the debriefing.`,
			action: { label: 'Make the debriefing', href: `${base}/docs/debriefing`, strong: true }
		}
	if (debriefing?.status === 'sent' || (briefing?.status === 'sent' && !debriefing))
		return {
			kicker: `Waiting on ${client}`,
			text: `${client} has the ${debriefing?.status === 'sent' ? 'debriefing to approve' : 'briefing to comment on'}.`,
			action: null
		}
	return null
}

/** @param {string | null} iso @param {string} today */
const daysSince = (iso, today) => (iso ? -daysUntil(iso.slice(0, 10), today) : 0)

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params, parent, url }) => {
	const { supabase, timezone } = locals
	const { project } = await parent()
	const today = todayIn(timezone)

	const [
		{ data: steps },
		{ data: cards },
		{ data: contract },
		{ data: quote },
		{ data: request },
		clients
	] = await Promise.all([
		supabase
			.from('project_steps')
			.select('id, label, step_type, position, completed_at')
			.eq('project_id', params.id)
			.order('position'),
		supabase
			.from('agenda_items')
			.select('title, board_status, due_date')
			.eq('project_id', params.id)
			.not('board_status', 'is', null)
			.order('due_date', { nullsFirst: false }),
		supabase.from('contracts').select('status, sent_at').eq('project_id', params.id).maybeSingle(),
		supabase
			.from('quotes')
			.select('status, sent_at')
			.eq('project_id', params.id)
			.order('created_at', { ascending: false })
			.limit(1)
			.maybeSingle(),
		supabase
			.from('requests')
			.select('sent_at')
			.eq('project_id', params.id)
			.eq('status', 'sent')
			.order('sent_at')
			.limit(1)
			.maybeSingle(),
		clientOptions(supabase)
	])
	const documents = await projectDocuments(supabase, params.id)

	const list = steps ?? []
	const board = cards ?? []
	const tasks = {
		done: board.filter((card) => card.board_status === 'done').length,
		total: board.length,
		nextTitle: board.find((card) => card.board_status !== 'done')?.title ?? null
	}

	const waiting =
		contract?.status === 'sent'
			? { what: /** @type {const} */ ('contract'), days: daysSince(contract.sent_at, today) }
			: quote?.status === 'sent'
				? { what: /** @type {const} */ ('quote'), days: daysSince(quote.sent_at, today) }
				: request
					? { what: /** @type {const} */ ('request'), days: daysSince(request.sent_at, today) }
					: null

	const current = currentStep(list)
	const progress = workflowProgress(list, tasks)
	const base = `/projects/${params.id}`

	return {
		calm: true,
		editing: url.searchParams.has('edit'),
		progress,
		tasks,
		daysLeft: project.deadline ? daysUntil(project.deadline, today) : null,
		message:
			documentMessage(documents, project.clients?.name ?? 'Your client', base) ??
			nextStepMessage({
				step: current,
				nothingDone: progress.done === 0 && tasks.done === 0,
				client: project.clients?.name ?? null,
				tasks,
				waiting,
				base
			}),
		steps: list.map((step, index) => ({
			...step,
			typeLabel: STEP_TYPE_LABELS[step.step_type],
			href: STEP_TAB[step.step_type] ? `${base}/${STEP_TAB[step.step_type]}` : null,
			current: step.id === current?.id,
			part: progress.parts[index],
			status: step.completed_at
				? 'Done'
				: step.step_type === 'board_tasks' && tasks.total
					? `${tasks.done} of ${tasks.total} tasks done`
					: step.id === current?.id
						? 'Next up'
						: 'To do'
		})),
		stepTypes: STEP_TYPES.map((value) => ({ value, label: STEP_TYPE_LABELS[value] })),
		clients,
		statusOptions: toOptions(PROJECT_STATUSES)
	}
}

/** Puts the steps back in order 0, 1, 2... after a move or remove */
const renumber = async (
	/** @type {App.Locals['supabase']} */ supabase,
	/** @type {string} */ projectId
) => {
	const { data } = await supabase
		.from('project_steps')
		.select('id')
		.eq('project_id', projectId)
		.order('position')
	await Promise.all(
		(data ?? []).map((row, position) =>
			supabase.from('project_steps').update({ position }).eq('id', row.id)
		)
	)
}

/**
 * Saves the names and types typed in the editor. Moving or removing a step
 * saves them first, so nothing typed gets lost.
 * @returns {Promise<string | null>} a message when something went wrong
 */
const saveSteps = async (
	/** @type {App.Locals['supabase']} */ supabase,
	/** @type {FormData} */ formData
) => {
	const ids = formData.getAll('step_id').map(String)
	const labels = formData.getAll('label').map((value) => String(value).trim().slice(0, 60))
	const types = formData.getAll('step_type').map(String)
	if (labels.some((label) => !label)) return 'Every step needs a name.'

	const results = await Promise.all(
		ids.map((stepId, index) =>
			supabase
				.from('project_steps')
				.update({
					label: labels[index],
					step_type: oneOf(types[index] ?? null, STEP_TYPES, 'checkbox')
				})
				.eq('id', stepId)
		)
	)
	return results.find((result) => result.error)?.error?.message ?? null
}

/** @type {import('./$types').Actions} */
export const actions = {
	update: async ({ request, locals, params }) => {
		const project = projectFromForm(await request.formData())
		if (project.title !== undefined && !project.title) return failMessage('A project needs a name.')

		const { error } = await locals.supabase.from('projects').update(project).eq('id', params.id)
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	status: async ({ request, locals, params }) => {
		const status = oneOf(text(await request.formData(), 'status'), PROJECT_STATUSES, 'draft')

		const { error } = await locals.supabase.from('projects').update({ status }).eq('id', params.id)
		if (error) return failWith(error)
		return { success: `Status is now ${status}.` }
	},

	delete: async ({ locals, params }) => {
		const { error } = await locals.supabase.from('projects').delete().eq('id', params.id)
		if (error) return failWith(error)
		redirect(303, '/projects')
	},

	/** Ticks a step off, or back on */
	toggleStep: async ({ request, locals }) => {
		const formData = await request.formData()
		const { error } = await locals.supabase
			.from('project_steps')
			.update({ completed_at: checkbox(formData, 'done') ? new Date().toISOString() : null })
			.eq('id', id(formData))
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	/** Saves the names and types of all steps at once */
	saveSteps: async ({ request, locals }) => {
		const message = await saveSteps(locals.supabase, await request.formData())
		return message ? failMessage(message) : { success: 'Saved.' }
	},

	moveStep: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const { supabase } = locals
		const message = await saveSteps(supabase, formData)
		if (message) return failMessage(message)
		/** The button sends "id|up" or "id|down" */
		const [stepId, way] = (text(formData, 'move') ?? '').split('|')
		const direction = way === 'up' ? -1 : 1
		const { data } = await supabase
			.from('project_steps')
			.select('id, position')
			.eq('project_id', params.id)
			.order('position')
		const list = data ?? []
		const from = list.findIndex((step) => step.id === stepId)
		const to = from + direction
		if (from < 0 || to < 0 || to >= list.length) return { success: 'Saved.' }

		await Promise.all([
			supabase.from('project_steps').update({ position: to }).eq('id', list[from].id),
			supabase.from('project_steps').update({ position: from }).eq('id', list[to].id)
		])
		await renumber(supabase, params.id)
		return { success: 'Saved.' }
	},

	/** Removes a step and sends it back, so the page can offer Undo */
	removeStep: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const message = await saveSteps(locals.supabase, formData)
		if (message) return failMessage(message)
		const { data, error } = await locals.supabase
			.from('project_steps')
			.delete()
			.eq('id', id(formData))
			.select('label, step_type, position, completed_at')
			.single()
		if (error) return failWith(error)
		await renumber(locals.supabase, params.id)
		return { success: 'Saved.', removed: data }
	},

	restoreStep: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const { supabase } = locals
		const position = number(formData, 'position') ?? 0

		const { data } = await supabase
			.from('project_steps')
			.select('id, position')
			.eq('project_id', params.id)
			.gte('position', position)
		await Promise.all(
			(data ?? []).map((row) =>
				supabase
					.from('project_steps')
					.update({ position: row.position + 1 })
					.eq('id', row.id)
			)
		)
		const { error } = await supabase.from('project_steps').insert({
			project_id: params.id,
			label: text(formData, 'label') ?? 'Step',
			step_type: oneOf(text(formData, 'step_type'), STEP_TYPES, 'checkbox'),
			position,
			completed_at: text(formData, 'completed_at')
		})
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	addStep: async ({ request, locals, params }) => {
		const formData = await request.formData()
		const label = text(formData, 'label')
		if (!label) return failMessage('Give the new step a name.')

		const { count } = await locals.supabase
			.from('project_steps')
			.select('id', { count: 'exact', head: true })
			.eq('project_id', params.id)
		const { error } = await locals.supabase.from('project_steps').insert({
			project_id: params.id,
			label: label.slice(0, 60),
			step_type: oneOf(text(formData, 'step_type'), STEP_TYPES, 'checkbox'),
			position: count ?? 0
		})
		if (error) return failWith(error)
		return { success: 'Saved.' }
	},

	/** Uses the steps of this project for every new project */
	saveDefault: async ({ locals, params }) => {
		const { supabase, user } = locals
		const { data } = await supabase
			.from('project_steps')
			.select('label, step_type')
			.eq('project_id', params.id)
			.order('position')
		const { error } = await supabase
			.from('profiles')
			.update({ default_workflow: data ?? [] })
			.eq('id', user?.id ?? '')
		if (error) return failWith(error)
		return { success: 'Saved.', defaultSaved: true }
	}
}
