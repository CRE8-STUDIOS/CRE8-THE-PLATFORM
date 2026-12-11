<script>
	import Mascot from '#lib/atoms/Mascot.svelte'

	/**
	 * A "?" that folds open one line from the assistant, with a link to the Guide.
	 * Built on details and summary, so it works without JavaScript.
	 * @type {{ text: string, label?: string }}
	 */
	const { text, label = 'What is this for?' } = $props()
</script>

<details class="help-bubble">
	<summary aria-label={label}>?</summary>
	<div class="help-bubble-panel">
		<span aria-hidden="true"><Mascot size="2.25rem" animate={false} /></span>
		<p>{text}</p>
		<a href="/guide">More in the Guide</a>
	</div>
</details>

<style>
	.help-bubble {
		position: relative;
	}

	summary {
		display: grid;
		place-items: center;
		inline-size: var(--size-touch);
		block-size: var(--size-touch);
		border: var(--line-quiet);
		border-radius: 50%;
		font-weight: 800;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	[open] summary {
		border: var(--line);
	}

	.help-bubble-panel {
		position: absolute;
		inset-block-start: calc(100% + var(--space-xs));
		inset-inline-end: 0;
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		inline-size: min(28rem, 80vw);
		padding: var(--space-s) var(--space-m);
		border: var(--line);
		border-radius: var(--radius-item);
		background-color: var(--color-background);
	}

	p {
		flex: 1 1 14rem;
		font-size: var(--font-size-small);
		line-height: 1.5;
	}

	a {
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
	}
</style>
