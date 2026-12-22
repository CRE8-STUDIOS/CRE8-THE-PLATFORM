<script>
	import { enhance } from '$app/forms'
	import FormNotice from '#lib/molecules/FormNotice.svelte'
	import CalmSection from '#lib/molecules/CalmSection.svelte'
	import DateTime from '#lib/atoms/DateTime.svelte'

	const { data, form } = $props()
</script>

<svelte:head><title>Updates · {data.project.title} · CRE8</title></svelte:head>

<FormNotice {form} />

<CalmSection id="updates-new" heading="Post an update">
	<form class="updates-new" method="POST" action="?/create" use:enhance>
		<label class="visually-hidden" for="update-title">Title</label>
		<input id="update-title" name="title" placeholder="What did you finish?" required />
		<label class="visually-hidden" for="update-body">Text</label>
		<textarea id="update-body" name="body" rows="3" placeholder="A few words for your client"
		></textarea>
		<div class="updates-new-end">
			<label class="updates-visible">
				<input type="checkbox" name="visible_to_client" checked />
				Share in the portal
			</label>
			<button>Post update</button>
		</div>
	</form>
</CalmSection>

<CalmSection id="updates-list" heading="Updates">
	{#snippet aside()}{data.updates.length || ''}{/snippet}
	{#if data.updates.length}
		<ul class="updates-rows">
			{#each data.updates as update (update.id)}
				<li>
					<div class="updates-text">
						<p class="updates-title">{update.title}</p>
						<p class="updates-quiet">
							<DateTime value={update.created_at} timeZone={data.timezone} /> · {update.visible_to_client
								? 'in the portal'
								: 'only you'}
						</p>
						{#if update.body}<p class="updates-body">{update.body}</p>{/if}
					</div>
					<div class="updates-actions">
						<form method="POST" action="?/toggle" use:enhance>
							<input type="hidden" name="id" value={update.id} />
							<input type="hidden" name="visible" value={!update.visible_to_client} />
							<button>{update.visible_to_client ? 'Hide' : 'Share'}</button>
						</form>
						<form
							method="POST"
							action="?/delete"
							use:enhance={({ cancel }) => {
								if (!confirm('Delete this update?')) cancel()
							}}
						>
							<input type="hidden" name="id" value={update.id} />
							<button aria-label="Delete {update.title}">×</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="updates-empty">
			No updates yet. Post what you finished, so your client knows where the project is.
		</p>
	{/if}
</CalmSection>

<style>
	.updates-new {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.updates-new input:not([type='checkbox']),
	.updates-new textarea {
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	.updates-new textarea {
		border-radius: var(--radius-item-small);
		resize: vertical;
	}

	.updates-new-end {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.updates-visible {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		min-block-size: var(--size-touch);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	button {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--color-text);
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-transform: uppercase;
		white-space: nowrap;
		cursor: pointer;
	}

	.updates-rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.updates-rows li {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-s);
		padding-block: var(--space-s);
		border-block-end: var(--line-quiet);
	}

	.updates-text {
		display: flex;
		flex: 1 1 14rem;
		flex-direction: column;
		gap: 2px;
	}

	.updates-title {
		font-size: var(--font-size-body);
		font-weight: 700;
	}

	.updates-quiet {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.updates-body {
		font-size: var(--font-size-small);
		line-height: 1.6;
		white-space: pre-wrap;
	}

	.updates-actions {
		display: flex;
		gap: var(--space-xs);
	}

	.updates-empty {
		padding: var(--space-m);
		border: var(--line-dashed);
		border-radius: var(--radius-item);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
		line-height: 1.6;
	}
</style>
