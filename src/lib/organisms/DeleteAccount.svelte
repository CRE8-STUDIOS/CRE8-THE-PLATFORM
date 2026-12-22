<script>
	import Heading from '#lib/atoms/Heading.svelte'
	import Button from '#lib/atoms/Button.svelte'
	import TextField from '#lib/molecules/TextField.svelte'
	import CheckboxField from '#lib/molecules/CheckboxField.svelte'

	/** @type {{ kind: 'freelancer' | 'client', open?: boolean }} */
	const { kind, open = false } = $props()
</script>

<section class="delete-account card rough-edge">
	<Heading>Delete your account</Heading>
	{#if kind === 'freelancer'}
		<p>
			This deletes everything for good: projects, clients, contracts, facturen, hours, expenses and
			files. Your clients can no longer open their projects either.
		</p>
		<p>
			You have to keep your facturen and expenses for 7 years, also without CRE8. Download the PDFs
			in
			<a href="/finance">Facturen</a> and your receipts in <a href="/finance/expenses">Expenses</a> first.
		</p>
	{:else}
		<p>
			This deletes your portal account for good. Contracts, quotes and prices you signed stay with
			your freelancer, because they are an agreement between you two.
		</p>
	{/if}
	<details {open}>
		<summary>I want to delete my account</summary>
		<form method="POST" action="?/deleteAccount">
			<TextField
				label="Your password"
				name="password"
				type="password"
				autocomplete="current-password"
				required
			/>
			<CheckboxField
				label={kind === 'freelancer' ? 'I saved what I need and I am sure' : 'I am sure'}
				name="sure"
			/>
			<Button variant="danger">Delete my account</Button>
		</form>
	</details>
</section>

<style>
	.delete-account,
	form {
		display: grid;
		gap: var(--space-s);
	}

	summary {
		min-block-size: var(--size-touch);
		align-content: center;
		cursor: pointer;
	}
</style>
