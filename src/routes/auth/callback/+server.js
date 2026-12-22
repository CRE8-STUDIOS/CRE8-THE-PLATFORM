import { redirect } from '@sveltejs/kit'
import { safeRedirect } from '#lib/server/form.js'
import { startRecovery } from '#lib/server/recovery.js'

const RESET_ROUTE = '/login/reset'

/** @type {import('./$types').RequestHandler} */
export const GET = async ({ url, locals, cookies }) => {
	const { searchParams } = url
	const code = searchParams.get('code')
	const tokenHash = searchParams.get('token_hash')
	const type = /** @type {import('@supabase/supabase-js').EmailOtpType | null} */ (
		searchParams.get('type')
	)
	const next = safeRedirect(searchParams.get('next'))
	const recovering = next === RESET_ROUTE || type === 'recovery'

	const confirm = async () => {
		if (code) return (await locals.supabase.auth.exchangeCodeForSession(code)).error
		if (tokenHash && type)
			return (await locals.supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error
		return { message: 'This link is incomplete.' }
	}

	const error = await confirm()

	if (error && recovering) redirect(303, '/login/forgot?expired')
	if (error)
		redirect(303, `/login?error=${encodeURIComponent(`Confirmation failed: ${error.message}`)}`)

	if (recovering) {
		startRecovery(cookies)
		redirect(303, RESET_ROUTE)
	}

	redirect(303, next)
}
