<script>
	import Onboarding from '#lib/organisms/onboarding/Onboarding.svelte'

	const { data, form } = $props()
</script>

<Onboarding {...data.onboarding} {form} />
