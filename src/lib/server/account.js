import { redirect } from '@sveltejs/kit'
import { checkbox, failMessage, failWith } from '#lib/server/form.js'

/** @typedef {import('#lib/server/guide.js').Supabase} Supabase */

/** Every bucket where a freelancer keeps files, in a folder with their own id */
const BUCKETS = ['tile-icons', 'project-files', 'moodboards', 'documents', 'receipts']
const PAGE = 100

/**
 * All files in a folder and the folders inside it.
 * @param {Supabase} supabase
 * @param {string} bucket
 * @param {string} folder
 * @returns {Promise<string[]>}
 */
export const listFiles = async (supabase, bucket, folder) => {
	/** @type {string[]} */
	const files = []
	for (let offset = 0; ; offset += PAGE) {
		const { data, error } = await supabase.storage
			.from(bucket)
			.list(folder, { limit: PAGE, offset })
		if (error) throw error
		for (const entry of data ?? []) {
			const path = `${folder}/${entry.name}`
			// A folder has no id of its own
			if (entry.id) files.push(path)
			else files.push(...(await listFiles(supabase, bucket, path)))
		}
		if ((data ?? []).length < PAGE) return files
	}
}

const removeFiles = async (/** @type {Supabase} */ supabase, /** @type {string} */ userId) => {
	for (const bucket of BUCKETS) {
		const files = await listFiles(supabase, bucket, userId)
		for (let at = 0; at < files.length; at += PAGE) {
			const { error } = await supabase.storage.from(bucket).remove(files.slice(at, at + PAGE))
			if (error) throw error
		}
	}
}

/**
 * Deletes the account after the password is checked again.
 * @param {App.Locals} locals
 * @param {FormData} formData
 */
export const deleteAccount = async ({ supabase, user, role }, formData) => {
	const password = formData.get('password')
	if (!user?.email) return failMessage('Log in again first.', { deleting: true })
	if (!checkbox(formData, 'sure'))
		return failMessage('Tick the box if you are sure.', { deleting: true })
	if (typeof password !== 'string' || !password)
		return failMessage('Fill in your password.', { deleting: true })

	const { error: passwordError } = await supabase.auth.signInWithPassword({
		email: user.email,
		password
	})
	if (passwordError) return failMessage('That password is not right.', { deleting: true })

	if (role === 'freelancer') {
		try {
			await removeFiles(supabase, user.id)
		} catch (reason) {
			console.error('Account files not removed', reason)
			return failMessage(
				'Your files could not be removed. Nothing else is deleted, try it again.',
				{
					deleting: true
				}
			)
		}
	}

	const { error } = await supabase.rpc('delete_my_account')
	if (error) return failWith(error, { deleting: true })
	await supabase.auth.signOut({ scope: 'local' })
	redirect(303, '/login?deleted')
}
