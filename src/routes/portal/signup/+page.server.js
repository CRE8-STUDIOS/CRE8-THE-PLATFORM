import { text, failMessage } from '#lib/server/form.js'
import { alreadyRegistered, failExists, resendConfirmation } from '#lib/server/signup.js'

const redirectFor = (/** @type {URL} */ url) => `${url.origin}/auth/callback?next=/portal`
import { text, failMessage, alreadyRegistered, ALREADY_REGISTERED } from '#lib/server/form.js'

const usernameFrom = (/** @type {string} */ email) => {
	const base = (email.split('@')[0] ?? '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 20)
	return `${base.length >= 3 ? base : 'client'}-${crypto.randomUUID().slice(0, 6)}`
}

/** @type {import('./$types').Actions} */
export const actions = {
	create: async ({ request, locals, url }) => {
		const formData = await request.formData()
		const email = text(formData, 'email')
		const password = text(formData, 'password')
		const keep = { email }

		if (!email || !password) return failMessage('Fill in all fields.', keep)
		const username = usernameFrom(email)
		if (password.length < 8)
			return failMessage('Use at least 8 characters for your password.', keep)

		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: {
				data: { account_type: 'client', username, display_name: username },
				emailRedirectTo: redirectFor(url)
			}
		})
		if (error) {
			const taken = error.message.toLowerCase().includes('database error')
			return failMessage(taken ? 'That email is already in use.' : error.message, keep)
		}
		if (alreadyRegistered(data.user)) return failExists(email)
		if (alreadyRegistered(data)) return failMessage(ALREADY_REGISTERED, keep)

		return {
			email,
			success: `Check ${email} and click the link to confirm. After that you'll see your projects.`
		}
	},

	resend: async ({ request, locals, url }) =>
		resendConfirmation(locals.supabase, await request.formData(), redirectFor(url))
}
