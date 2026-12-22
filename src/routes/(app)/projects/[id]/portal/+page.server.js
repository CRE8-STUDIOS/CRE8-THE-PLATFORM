import { id, text, failMessage, failWith } from '#lib/server/form.js'
import { emailConnected, mailClient } from '#lib/server/email.js'

/** @type {import('./$types').PageServerLoad} */
export const load = async ({ locals, params, url }) => {
	const { data: access } = await locals.supabase
		.from('portal_access')
		.select('id, invited_email, accepted_at, last_seen_at')
		.eq('project_id', params.id)
		.order('invited_at')

	return {
		access: access ?? [],
		signupLink: `${url.origin}/portal/signup`,
		mails: emailConnected()
	}
}

/** @type {import('./$types').Actions} */
export const actions = {
	invite: async ({ request, locals, params, url }) => {
		const { supabase } = locals
		const email = text(await request.formData(), 'email')
		if (!email) return failMessage('Fill in an email address.')

		const { data: project } = await supabase
			.from('projects')
			.select('client_id')
			.eq('id', params.id)
			.single()
		if (!project?.client_id)
			return failMessage('Link a client to this project first (Overview tab).')

		const { error } = await supabase.from('portal_access').insert({
			project_id: params.id,
			client_id: project.client_id,
			invited_email: email.toLowerCase()
		})
		if (error) return failWith(error)
		const mailed = await mailClient(
			{ locals, url },
			{ kind: 'invite', projectId: params.id, to: email.toLowerCase(), path: '/portal/signup' }
		)
		return { success: `Invited ${email}. ${mailed}` }
	},

	remove: async ({ request, locals }) => {
		const { error } = await locals.supabase
			.from('portal_access')
			.delete()
			.eq('id', id(await request.formData()))
		if (error) return failWith(error)
		return { success: 'Access removed.' }
	}
}
