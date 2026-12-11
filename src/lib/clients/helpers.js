/**
 * A first name for a client when only the email is known:
 * "sam.de.vries@studio.nl" becomes "sam.de.vries".
 */
export const nameFromEmail = (/** @type {string} */ email) => {
	const local = email.trim().split('@')[0]
	return local || email.trim()
}

/**
 * Makes text safe to use in an ilike filter, so it matches literally.
 * In ilike, % and _ are wildcards and \ escapes them.
 */
export const escapeLike = (/** @type {string} */ value) => value.replace(/[\\%_]/g, '\\$&')
