import { deleteAccount } from '#lib/server/account.js'

/** @type {import('./$types').Actions} */
export const actions = {
	deleteAccount: async ({ request, locals }) => deleteAccount(locals, await request.formData())
}
