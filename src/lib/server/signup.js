import { text, failMessage } from '#lib/server/form.js'

const EXISTS_MESSAGE = 'There is already an account with this email.'

/**
 * Supabase answers a signup for an email that is already confirmed with a user
 * without identities, and sends no email, so nobody can find out who has an account.
 * @param {import('@supabase/supabase-js').User | null | undefined} user
 */
export const alreadyRegistered = (user) => Boolean(user) && (user?.identities?.length ?? 0) === 0

/** @param {string} email */
export const failExists = (email) => failMessage(EXISTS_MESSAGE, { email, exists: true })

/**
 * Sends the confirmation email again for an account that is not confirmed yet.
 * @param {App.Locals['supabase']} supabase
 * @param {FormData} formData
 * @param {string} emailRedirectTo
 */
export const resendConfirmation = async (supabase, formData, emailRedirectTo) => {
	const email = text(formData, 'email')
	if (!email) return failMessage('Fill in your email.')

	const { error } = await supabase.auth.resend({
		type: 'signup',
		email,
		options: { emailRedirectTo }
	})
	if (error) return failMessage(error.message, { email, waiting: true })

	return { email, waiting: true, success: `We sent a new link to ${email}.` }
}
