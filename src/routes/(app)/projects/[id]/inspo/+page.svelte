<script>
	import { enhance } from '$app/forms'
	import CalmSection from '#lib/molecules/CalmSection.svelte'

	const { data, form } = $props()
	const base = $derived(`/projects/${data.project.id}`)
</script>

<svelte:head><title>Inspo and notes · {data.project.title} · CRE8</title></svelte:head>

<CalmSection id="inspo-moodboards" heading="Moodboard and inspo">
	{#snippet aside()}
		<form method="POST" action="/moodboards?/create">
			<input type="hidden" name="project_id" value={data.project.id} />
			<input type="hidden" name="title" value="{data.project.title} moodboard" />
			<button class="inspo-add">+ Moodboard</button>
		</form>
	{/snippet}
	{#if data.moodboards.length}
		<ul class="inspo-boards">
			{#each data.moodboards as board (board.id)}
				<li>
					<a href="/moodboards/{board.id}">
						<span class="inspo-board-title">{board.title}</span>
						<span class="inspo-quiet">{board.items} {board.items === 1 ? 'item' : 'items'}</span>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="inspo-empty">
			Start a moodboard, drop references, colours and words. Everything about {data.project.title} lives
			here.
		</p>
	{/if}
</CalmSection>

<CalmSection id="inspo-notes" heading="Notes">
	{#snippet aside()}<a href="/notes?project={data.project.id}">All notes</a>{/snippet}
	<form class="inspo-note" method="POST" action="?/addNote" use:enhance>
		<label class="visually-hidden" for="note-body">New note</label>
		<input
			id="note-body"
			name="body"
			placeholder="Write down what you heard in the call..."
			required
		/>
		<button class="inspo-add">+ Note</button>
	</form>
	{#if form?.message}<p class="inspo-error" role="alert">{form.message}</p>{/if}
	{#if data.notes.length}
		<ul class="inspo-rows">
			{#each data.notes as note (note.id)}
				<li><span>{note.text}</span><span class="inspo-quiet">{note.updated}</span></li>
			{/each}
		</ul>
	{/if}
</CalmSection>

<CalmSection id="inspo-files" heading="Files">
	{#snippet aside()}<a href="{base}/files">
			{data.fileCount ? `All ${data.fileCount} files` : '+ File'}
		</a>{/snippet}
	{#if data.files.length}
		<ul class="inspo-rows">
			{#each data.files as file (file.id)}
				<li><span>{file.name}</span><span class="inspo-quiet">{file.size}</span></li>
			{/each}
		</ul>
	{:else}
		<p class="inspo-empty">No files yet. Logos, photos, brand colours: upload them under Files.</p>
	{/if}
</CalmSection>

<style>
	.inspo-boards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr));
		gap: var(--space-s);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.inspo-boards a {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: var(--space-2xs);
		aspect-ratio: 1;
		padding: var(--space-s);
		border: var(--line);
		border-radius: var(--radius-item);
		color: var(--color-text);
		text-decoration: none;
	}

	.inspo-board-title {
		font-size: var(--font-size-small);
		font-weight: 700;
	}

	.inspo-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.inspo-empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
		line-height: 1.6;
	}

	.inspo-add {
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--color-text);
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
		cursor: pointer;
	}

	.inspo-note {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
	}

	.inspo-note input {
		flex: 1 1 16rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	.inspo-error {
		color: var(--color-error);
		font-size: var(--font-size-small);
	}

	.inspo-rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.inspo-rows li {
		display: flex;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
		font-size: var(--font-size-small);
	}
</style>
