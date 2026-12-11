<script>
	import { untrack } from 'svelte'

	/**
	 * Clock in on one project. While it runs: a black pill with a red dot,
	 * the running time and STOP. On another project: switch to this one.
	 * Uses the clock actions, so it works without JavaScript too.
	 * @type {{
	 *   projectId: string,
	 *   running: { started_at: string, project_id: string | null } | null,
	 *   redirectTo: string
	 * }}
	 */
	const { projectId, running, redirectTo } = $props()

	const here = $derived(running?.project_id === projectId)
	let now = $state(untrack(() => Date.now()))

	$effect(() => {
		if (!here) return
		now = Date.now()
		const timer = setInterval(() => (now = Date.now()), 1000)
		return () => clearInterval(timer)
	})

	const pad = (/** @type {number} */ value) => String(value).padStart(2, '0')
	const elapsed = $derived.by(() => {
		if (!running) return ''
		const seconds = Math.max(0, Math.floor((now - new Date(running.started_at).getTime()) / 1000))
		return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
	})
</script>

{#if here}
	<form method="POST" action="/clock?/out">
		<input type="hidden" name="redirectTo" value={redirectTo} />
		<button class="clock-button running">
			<span class="clock-button-dot" aria-hidden="true"></span>
			<span class="clock-button-time" aria-hidden="true">{elapsed}</span>
			<span>Stop<span class="visually-hidden"> the clock</span></span>
		</button>
	</form>
{:else}
	<form method="POST" action={running ? '/clock?/switch' : '/clock?/in'}>
		<input type="hidden" name="project_id" value={projectId} />
		<input type="hidden" name="redirectTo" value={redirectTo} />
		<button class="clock-button">{running ? 'Switch to this project' : 'Clock in'}</button>
	</form>
{/if}

<style>
	.clock-button {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		min-block-size: var(--size-touch);
		padding-inline: 1.25rem;
		border: var(--line-strong);
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		letter-spacing: var(--letter-spacing-display);
		text-transform: uppercase;
		white-space: nowrap;
		cursor: pointer;
	}

	.clock-button.running {
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
	}

	.clock-button-dot {
		inline-size: 0.5rem;
		block-size: 0.5rem;
		border-radius: 50%;
		background-color: var(--color-status-overdue-text);
	}

	.clock-button-time {
		font-variant-numeric: tabular-nums;
	}
</style>
