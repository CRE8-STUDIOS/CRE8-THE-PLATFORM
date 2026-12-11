<script>
	import Mascot from '#lib/atoms/Mascot.svelte'

	/**
	 * The assistant in the project colour with one sentence and one button.
	 * @type {{
	 *   kicker: string,
	 *   text: string,
	 *   action: { label: string, href: string, strong: boolean } | null
	 * }}
	 */
	const { kicker, text, action } = $props()
</script>

<section class="next-step" aria-labelledby="next-step-kicker">
	<span class="next-step-face" aria-hidden="true"><Mascot size="3.75rem" /></span>
	<div class="next-step-words">
		<h2 id="next-step-kicker">{kicker}</h2>
		<p>{text}</p>
	</div>
	{#if action}
		<a class={['button', action.strong ? 'button-primary' : 'button-light']} href={action.href}>
			{action.label}
		</a>
	{/if}
</section>

<style>
	.next-step {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-m);
		padding-block-start: var(--space-l);
		border-block-start: var(--line-quiet);
	}

	.next-step-face {
		display: flex;
		flex: none;
	}

	.next-step-words {
		display: flex;
		flex: 1 1 18rem;
		flex-direction: column;
		gap: var(--space-2xs);
	}

	h2 {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	p {
		font-size: clamp(1rem, 0.95rem + 0.3vw, 1.25rem);
		font-weight: 500;
		line-height: 1.4;
	}

	.button-light {
		border: var(--line);
	}
</style>
