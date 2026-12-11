<script>
	import { enhance } from '$app/forms'

	/**
	 * "Briefing removed · Undo" at the bottom of the screen, instead of
	 * asking "are you sure?" first. It goes away by itself after six seconds.
	 * @type {{ text: string, action: string, fields: Record<string, string | number | null> }}
	 */
	const { text, action, fields } = $props()

	let visible = $state(true)
	$effect(() => {
		const timer = setTimeout(() => (visible = false), 6000)
		return () => clearTimeout(timer)
	})
</script>

{#if visible}
	<form
		class="undo-toast"
		method="POST"
		{action}
		use:enhance={() => {
			visible = false
			return ({ update }) => update({ reset: false })
		}}
	>
		<span role="status">{text}</span>
		{#each Object.entries(fields) as [name, value] (name)}
			{#if value !== null}<input type="hidden" {name} {value} />{/if}
		{/each}
		<button>Undo</button>
	</form>
{/if}

<style>
	.undo-toast {
		position: fixed;
		inset-block-end: var(--space-l);
		inset-inline-start: 50%;
		z-index: var(--layer-modal);
		display: flex;
		align-items: center;
		gap: var(--space-m);
		padding: var(--space-xs) var(--space-xs) var(--space-xs) var(--space-m);
		border-radius: var(--radius-pill);
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
		font-size: var(--font-size-small);
		transform: translateX(-50%);
	}

	button {
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line-width) solid currentColor;
		border-radius: var(--radius-pill);
		background: transparent;
		color: inherit;
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
		cursor: pointer;
	}
</style>
