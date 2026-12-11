import { text, number, oneOf, failMessage, failWith } from '#lib/server/form.js'
import { startWorkflow } from '#lib/projects/helpers.js'
import { todayIn, addDays } from '#lib/utils/dates.js'
import {
	PRICE_TYPES,
	PROJECT_COLORS,
	PROJECT_DESCRIPTION_MAX,
	PROJECT_TYPES
} from '#lib/utils/constants.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals }) => {
	const { supabase, user, timezone } = locals
	const today = todayIn(timezone)
	const until = addDays(today, 400)

	const [{ data: clients }, { data: profile }, { data: projectDeadlines }, { data: agenda }] =
		await Promise.all([
			supabase
				.from('clients')
				.select('id, name, projects(count)')
				.is('archived_at', null)
				.order('name'),
			supabase
				.from('profiles')
				.select('default_hourly_rate, default_vat_rate, uses_kor')
				.eq('id', user?.id ?? '')
				.single(),
			supabase
				.from('projects')
				.select('title, deadline')
				.in('status', ['draft', 'active'])
				.gte('deadline', today)
				.lte('deadline', until),
			supabase
				.from('agenda_items')
				.select('title, due_date')
				.eq('type', 'deadline')
				.gte('due_date', today)
				.lte('due_date', until)
		])

	return {
		focus: true,
		clients: (clients ?? []).map((client) => ({
			id: client.id,
			name: client.name,
			projects: client.projects?.[0]?.count ?? 0
		})),
		deadlines: [
			...(projectDeadlines ?? []).map((row) => ({
				title: row.title,
				date: /** @type {string} */ (row.deadline)
			})),
			...(agenda ?? []).map((row) => ({
				title: row.title,
				date: /** @type {string} */ (row.due_date)
			}))
		],
		settings: {
			hourlyRate: profile?.default_hourly_rate ?? null,
			vatRate: profile?.default_vat_rate ?? 21,
			usesKor: profile?.uses_kor ?? false
		}
	}
}

const HEX = /^#[0-9a-f]{6}$/i

/** @type {import('./$types').Actions} */
export const actions = {
	create: async ({ request, locals }) => {
		const { supabase, user } = locals
		const formData = await request.formData()

		const title = text(formData, 'title')
		if (!title) return failMessage('Give the project a name.')

		const projectType = /** @type {'client' | 'collab' | 'personal'} */ (
			oneOf(text(formData, 'project_type'), PROJECT_TYPES, '')
		)
		if (!projectType) return failMessage('Pick who the project is for.')

		const description = text(formData, 'description')
		if (description && description.length > PROJECT_DESCRIPTION_MAX)
			return failMessage(`Keep the description under ${PROJECT_DESCRIPTION_MAX} characters.`)

		const collabName = projectType === 'collab' ? text(formData, 'collab_name') : null
		if (projectType === 'collab' && !collabName) return failMessage('Who are you making it with?')

		/** @type {string | null} */
		let clientId = null
		if (projectType === 'client') {
			if (text(formData, 'client_kind') === 'new') {
				const name = text(formData, 'new_client_name')
				if (!name) return failMessage('What is the name of the new client?')
				const { data, error } = await supabase
					.from('clients')
					.insert({ name, email: text(formData, 'new_client_email') })
					.select('id')
					.single()
				if (error) return failWith(error)
				clientId = data.id
			} else {
				clientId = text(formData, 'client_id')
				if (!clientId) return failMessage('Pick the client.')
			}
		}

		const priceType = /** @type {'fixed' | 'hourly' | 'undecided'} */ (
			projectType === 'client'
				? oneOf(text(formData, 'price_type'), PRICE_TYPES, 'undecided')
				: 'undecided'
		)
		const noDates = text(formData, 'dates') === 'none'
		const color = text(formData, 'color')

		const { data: project, error } = await supabase
			.from('projects')
			.insert({
				title,
				description,
				project_type: projectType,
				collab_name: collabName,
				client_id: clientId,
				price_type: priceType,
				price: priceType === 'undecided' ? null : number(formData, 'price'),
				estimated_hours: priceType === 'hourly' ? number(formData, 'estimated_hours') : null,
				start_date: noDates ? null : text(formData, 'start_date'),
				deadline: noDates ? null : text(formData, 'deadline'),
				color: color && HEX.test(color) ? color.toLowerCase() : PROJECT_COLORS[0].hex,
				status: 'draft'
			})
			.select('id, title')
			.single()
		if (error) return failWith(error)

		const { data: profile } = await supabase
			.from('profiles')
			.select('default_workflow')
			.eq('id', user?.id ?? '')
			.single()

		const steps = startWorkflow(profile?.default_workflow, projectType).map((step, position) => ({
			project_id: project.id,
			label: step.label,
			step_type: step.step_type,
			position
		}))
		if (steps.length) {
			const { error: stepsError } = await supabase.from('project_steps').insert(steps)
			if (stepsError) return failWith(stepsError)
		}

		return {
			created: {
				id: project.id,
				title: project.title,
				projectType,
				collabName,
				priceUndecided: priceType === 'undecided'
			}
		}
	}
}
