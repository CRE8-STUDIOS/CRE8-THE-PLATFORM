import { error, json } from '@sveltejs/kit'
import { DOCUMENTS_BUCKET, imagePath, latestDocument } from '#lib/server/documents.js'

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

/**
 * Puts a picture in the document folder and sends back a link for the editor.
 * The picture comes from the computer, or from a moodboard of the project.
 * @type {import('./$types').RequestHandler}
 */
export const POST = async ({ request, locals, params }) => {
	const { supabase, user } = locals
	if (!user) error(401, 'Log in first')
	if (params.kind !== 'briefing' && params.kind !== 'debriefing') error(404, 'Not found')

	const doc = await latestDocument(supabase, params.id, params.kind)
	if (!doc || doc.status !== 'draft') error(409, 'Pictures can only be added to a draft')

	const formData = await request.formData()
	const itemId = formData.get('moodboard_item')

	/** @type {Blob} */
	let picture
	if (typeof itemId === 'string' && itemId) {
		const { data: item } = await supabase
			.from('moodboard_items')
			.select('image_path, moodboards!inner(project_id)')
			.eq('id', itemId)
			.eq('moodboards.project_id', params.id)
			.maybeSingle()
		if (!item?.image_path) error(404, 'Picture not found')
		const { data, error: downloadError } = await supabase.storage
			.from('moodboards')
			.download(item.image_path)
		if (downloadError || !data) error(500, 'Could not copy the picture')
		picture = data
	} else {
		const upload = formData.get('file')
		if (!(upload instanceof File) || !upload.size) error(400, 'Choose a picture first')
		if (upload.size > 10 * 1024 * 1024) error(400, 'Keep the picture under 10 MB')
		picture = upload
	}

	const extension = TYPES[/** @type {keyof typeof TYPES} */ (picture.type)]
	if (!extension) error(400, 'Use a JPG, PNG, WebP or GIF picture')

	const path = imagePath(user.id, doc.id, extension)
	const { error: uploadError } = await supabase.storage
		.from(DOCUMENTS_BUCKET)
		.upload(path, picture, { contentType: picture.type })
	if (uploadError) error(500, uploadError.message)

	const { data: signed } = await supabase.storage.from(DOCUMENTS_BUCKET).createSignedUrl(path, 3600)
	return json({ src: signed?.signedUrl ?? '' })
}
