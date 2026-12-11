<script>
	/**
	 * Clocks in on a project by itself when it opens, for people who chose
	 * "Clock in automatically" in Settings. Shows nothing on the page: the
	 * form is hidden and sent once with started_by = auto.
	 * @type {{ projectId: string, running: boolean, redirectTo: string }}
	 */
	const { projectId, running, redirectTo } = $props()

	/** @type {HTMLFormElement | undefined} */
	let form = $state()
	let sent = false

	$effect(() => {
		if (running || !form || sent) return
		sent = true
		form.requestSubmit()
	})
</script>

{#if !running}
	<form method="POST" action="/clock?/in" bind:this={form} hidden>
		<input type="hidden" name="project_id" value={projectId} />
		<input type="hidden" name="started_by" value="auto" />
		<input type="hidden" name="redirectTo" value={redirectTo} />
	</form>
{/if}
