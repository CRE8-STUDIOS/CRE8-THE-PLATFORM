/** @type {import('./$types').PageServerLoad} */
export const load = async ({ url }) => ({
	redirectTo: url.searchParams.get('redirectTo') ?? '',
	deleted: url.searchParams.has('deleted'),
	error: url.searchParams.get('error') ?? ''
})
