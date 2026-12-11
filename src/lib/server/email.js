/**
 * CRE8 does not send email yet. When a document is sent, this is the one place
 * that will send the email with the PDF. To connect Resend later:
 * 1. add RESEND_API_KEY and an EMAIL_FROM address to the environment
 * 2. install the resend package and send here with the PDF as an attachment
 * Until then the client finds the document in the portal.
 * @param {{ to: string | null, project: string, kind: string, freelancer: string }} message
 */
export const sendDocumentEmail = async (message) => {
	console.info(
		`[email not connected] ${message.kind} for ${message.project} would go to ${message.to ?? 'no address'}`
	)
	return { sent: false }
}
