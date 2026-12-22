<script>
	import LegalPage from '#lib/organisms/LegalPage.svelte'
	import { TERMS } from '#lib/legal.js'
</script>

<LegalPage
	title="Terms"
	intro="These are the rules for using CRE8, in plain words."
	parts={TERMS}
/>
