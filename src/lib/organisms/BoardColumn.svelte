<script>
	import { BOARD_COLUMNS } from '#lib/agenda/lists.js'

	/**
	 * One column of the project board: cards with a title and one status line.
	 * Each card can move to another column.
	 * @type {{ heading: string, status: string, moveAction: string, cards: { id: string, title: string, status: string, feedback?: string | null }[] }}
	 */
	const { heading, status, moveAction, cards } = $props()
	const moves = $derived(BOARD_COLUMNS.filter((column) => column.status !== status))
	const id = $derived(`board-${heading.toLowerCase().replaceAll(' ', '-')}`)
</script>

<section class="board-column" aria-labelledby={id}>
	<h2 {id}>{heading} <span>{cards.length}</span></h2>
	<ul>
		{#each cards as card (card.id)}
			<li>
				<a href="/agenda/{card.id}">
					<span class="board-card-title">{card.title}</span>
					{#if card.status}<span class="board-card-status">{card.status}</span>{/if}
					{#if card.feedback}<span class="board-card-status">"{card.feedback}"</span>{/if}
				</a>
				<form method="POST" action={moveAction}>
					<input type="hidden" name="id" value={card.id} />
					<select
						name="to"
						aria-label="Move {card.title}"
						onchange={(event) => event.currentTarget.form?.requestSubmit()}
					>
						<option value="">Move to…</option>
						{#each moves as move (move.status)}<option value={move.status}>
								{move.heading}
							</option>{/each}
					</select>
					<noscript><button>Move</button></noscript>
				</form>
			</li>
		{:else}
			<li class="board-empty">Nothing here</li>
		{/each}
	</ul>
</section>

<style>
	.board-column {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		min-inline-size: 0;
	}

	h2 {
		display: flex;
		align-items: baseline;
		gap: var(--space-xs);
		padding-block-end: var(--space-xs);
		border-block-end: var(--line-strong);
		font-size: var(--font-size-small);
		text-transform: uppercase;
	}

	h2 span {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	a {
		display: flex;
		flex-direction: column;
		gap: var(--space-2xs);
		padding: var(--space-s);
		border: var(--line);
		border-radius: var(--radius-item-small);
		color: var(--color-text);
		text-decoration: none;
	}

	a:hover .board-card-title {
		text-decoration: underline;
	}

	.board-card-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.board-card-status {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	select {
		inline-size: 100%;
		min-block-size: var(--size-touch);
		padding-inline: var(--space-s);
		border: 0;
		background: transparent;
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		cursor: pointer;
	}

	.board-empty {
		display: flex;
		align-items: center;
		min-block-size: 4.5rem;
		padding: var(--space-s);
		border: var(--line-dashed);
		border-radius: var(--radius-item-small);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
