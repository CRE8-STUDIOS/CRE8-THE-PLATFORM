import { text, failMessage } from '#lib/server/form.js'
import { alreadyRegistered, failExists, resendConfirmation } from '#lib/server/signup.js'

const redirectFor = (/** @type {URL} */ url) => `${url.origin}/auth/callback?next=/welcome`
import { text, failMessage, alreadyRegistered, ALREADY_REGISTERED } from '#lib/server/form.js'

/** @type {import('./$types').Actions} */
export const actions = {
	create: async ({ request, locals, url }) => {
		const formData = await request.formData()
		const email = text(formData, 'email')
		const password = text(formData, 'password')

		if (!email || !password) return failMessage('Fill in all fields.', { email })
		if (password.length < 8)
			return failMessage('Use at least 8 characters for your password.', { email })

		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: {
				data: { account_type: 'freelancer' },
				emailRedirectTo: redirectFor(url)
			}
		})
		if (error) return failMessage(error.message, { email })
		if (alreadyRegistered(data.user)) return failExists(email)

		return {
			email,
			success: `Almost there! Check ${email} and click the link to confirm your account.`
		}
	},
		if (alreadyRegistered(data)) return failMessage(ALREADY_REGISTERED, { email })

	resend: async ({ request, locals, url }) =>
		resendConfirmation(locals.supabase, await request.formData(), redirectFor(url))
}
