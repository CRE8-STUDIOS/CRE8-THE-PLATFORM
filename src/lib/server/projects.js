import { text, number, oneOf } from '#lib/server/form.js'
import { PRICE_TYPES } from '#lib/utils/constants.js'

/**
 * The project fields that are in the form. Fields that are not in the form
 * are left out, so saving one part of a project never clears another part.
 */
export const projectFromForm = (/** @type {FormData} */ formData) => {
	/** @type {Record<string, unknown>} */
	const fields = {}
	const has = (/** @type {string} */ key) => formData.has(key)

	if (has('title')) fields.title = text(formData, 'title') ?? ''
	if (has('description')) fields.description = text(formData, 'description')
	if (has('client_id')) fields.client_id = text(formData, 'client_id')
	if (has('price_type'))
		fields.price_type = oneOf(text(formData, 'price_type'), PRICE_TYPES, 'undecided')
	if (has('price')) fields.price = number(formData, 'price')
	if (has('estimated_hours')) fields.estimated_hours = number(formData, 'estimated_hours')
	if (has('start_date')) fields.start_date = text(formData, 'start_date')
	if (has('deadline')) fields.deadline = text(formData, 'deadline')
	if (has('color')) fields.color = text(formData, 'color')
	if (has('briefing')) fields.briefing = text(formData, 'briefing')

	return /** @type {import('#lib/database.types.js').TablesUpdate<'projects'> & { title?: string }} */ (
		fields
	)
}

export const clientOptions = async (/** @type {App.Locals['supabase']} */ supabase) => {
	const { data } = await supabase
		.from('clients')
		.select('id, name')
		.is('archived_at', null)
		.order('name')
	return (data ?? []).map(({ id, name }) => ({ value: id, label: name }))
}

export const projectOptions = async (
	/** @type {App.Locals['supabase']} */ supabase,
	statuses = ['draft', 'active']
) => {
	const { data } = await supabase
		.from('projects')
		.select('id, title')
		.in('status', /** @type {any} */ (statuses))
		.order('title')
	return (data ?? []).map(({ id, title }) => ({ value: id, label: title }))
}
