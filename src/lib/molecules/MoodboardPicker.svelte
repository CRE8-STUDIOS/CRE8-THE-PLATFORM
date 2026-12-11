<script>
	/**
	 * A dialog with the pictures from the moodboards of this project.
	 * Choosing one puts it in the section you are writing in.
	 * @type {{
	 *   images: { id: string, url: string, board: string }[],
	 *   open: boolean,
	 *   onpick: (id: string) => void,
	 *   onclose: () => void
	 * }}
	 */
	const { images, open, onpick, onclose } = $props()

	/** @type {HTMLDialogElement | undefined} */
	let dialog = $state()

	$effect(() => {
		if (!dialog) return
		if (open && !dialog.open) dialog.showModal()
		if (!open && dialog.open) dialog.close()
	})
</script>

<dialog
	class="moodboard-picker"
	bind:this={dialog}
	{onclose}
	aria-labelledby="moodboard-picker-title"
>
	<div class="moodboard-picker-top">
		<h2 id="moodboard-picker-title">From your moodboards</h2>
		<button type="button" class="moodboard-picker-close" onclick={onclose}>Close</button>
	</div>
	{#if images.length}
		<ul>
			{#each images as image (image.id)}
				<li>
					<button type="button" onclick={() => onpick(image.id)}>
						<img src={image.url} alt="" loading="lazy" />
						<span>{image.board}</span>
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p>No pictures on the moodboards of this project yet.</p>
	{/if}
</dialog>

<style>
	.moodboard-picker {
		inline-size: min(48rem, 92vw);
		max-block-size: 80dvh;
		padding: var(--space-m);
		border: var(--line);
		border-radius: var(--radius-item);
		background-color: var(--color-background);
		color: var(--color-text);
	}

	.moodboard-picker::backdrop {
		background: rgb(20 20 20 / 0.35);
	}

	.moodboard-picker-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-block-end: var(--space-s);
	}

	h2 {
		font-size: var(--font-size-small);
		text-transform: uppercase;
	}

	.moodboard-picker-close {
		min-block-size: var(--size-touch);
		padding-inline: 1rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
		font-weight: 700;
		cursor: pointer;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
		gap: var(--space-s);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li button {
		display: flex;
		flex-direction: column;
		gap: var(--space-2xs);
		inline-size: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		text-align: start;
		cursor: pointer;
	}

	img {
		inline-size: 100%;
		aspect-ratio: 1;
		border-radius: var(--radius-item-small);
		object-fit: cover;
	}

	li button:hover img,
	li button:focus-visible img {
		outline: var(--line-strong);
	}

	li span,
	p {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
