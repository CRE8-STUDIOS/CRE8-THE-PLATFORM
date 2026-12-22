import { defineEnvVars } from '@sveltejs/kit/env'

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		description: 'Supabase project URL'
	},
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: {
		public: true,
		description: 'Supabase publishable key (sb_publishable_...), safe to use in the browser'
	},
	RESEND_API_KEY: {
		schema: (/** @type {string | undefined} */ value) => value || undefined,
		description: 'Resend key for sending email. Without it CRE8 works, but sends no email'
	},
	EMAIL_FROM: {
		schema: (/** @type {string | undefined} */ value) => value || undefined,
		description:
			'Sender of the emails, like CRE8 <hello@yourdomain.nl>, on a domain verified in Resend'
	}
})
