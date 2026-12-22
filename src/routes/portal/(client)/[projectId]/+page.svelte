<script>
	import PageHeader from '#lib/molecules/PageHeader.svelte'
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import ProjectBriefing from '#lib/organisms/ProjectBriefing.svelte'
	import UpdateList from '#lib/organisms/UpdateList.svelte'
	import PortalContract from '#lib/organisms/PortalContract.svelte'
	import PortalRequests from '#lib/organisms/PortalRequests.svelte'
	import PortalMeetings from '#lib/organisms/PortalMeetings.svelte'
	import PortalQuotes from '#lib/organisms/PortalQuotes.svelte'
	import PortalReviews from '#lib/organisms/PortalReviews.svelte'
	import PortalInvoices from '#lib/organisms/PortalInvoices.svelte'
	import FileList from '#lib/organisms/FileList.svelte'
	import PortalMoodboards from '#lib/organisms/PortalMoodboards.svelte'
	import PortalDocuments from '#lib/organisms/PortalDocuments.svelte'

	const { data, form } = $props()
	const {
		project,
		quotes,
		reviews,
		updates,
		contract,
		requests,
		meetings,
		slots,
		invoices,
		files,
		boards,
		documents
	} = $derived(data)
</script>

<PageHeader title={project.title} back={{ href: '/portal', text: 'My projects' }} />
<div class="card-grid portal-project">
	<FormNotice {form} />
	<PortalDocuments projectId={project.project_id} {documents} />
	<PortalQuotes projectId={project.project_id} {quotes} />
	<PortalReviews {reviews} />
	<ProjectBriefing {project} />
	<UpdateList {updates} editable={false} title="Progress" />
	<PortalContract {contract} />
	<PortalRequests {requests} />
	<PortalMeetings {meetings} {slots} />
	<PortalInvoices projectId={project.project_id} {invoices} />
	<FileList {files} editable={false} title="Shared files" />
	<PortalMoodboards {boards} />
</div>

<style>
	.portal-project {
		--grid-min: var(--size-grid-xl);
	}
</style>
