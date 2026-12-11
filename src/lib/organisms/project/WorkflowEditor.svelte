<script>
	import { enhance } from '$app/forms'

	/**
	 * Change the steps of a project: rename, pick the type, move, remove,
	 * add, and use them for new projects too. Works without JavaScript.
	 * @type {{
	 *   steps: { id: string, label: string, step_type: string }[],
	 *   types: { value: string, label: string }[],
	 *   doneHref: string,
	 *   defaultSaved?: boolean
	 * }}
	 */
	const { steps, types, doneHref, defaultSaved = false } = $props()
	const keep =
		() =>
		(/** @type {any} */ { update }) =>
			update({ reset: false })
</script>

<section class="workflow-editor" aria-labelledby="workflow-editor-title">
	<div class="workflow-editor-top">
		<h2 id="workflow-editor-title">Edit workflow</h2>
		<a class="workflow-editor-done" href={doneHref}>Done</a>
	</div>
	<p class="workflow-editor-hint">
		Rename, move or remove steps. Don't work with a briefing? Just take it out. The type tells CRE8
		when a step is done: a document is written, the client approves, the appointment lands in your
		agenda, the payment comes in, or you tick it off.
	</p>

	<form method="POST" action="?/saveSteps" use:enhance={keep}>
		<!-- Enter in a name field saves, instead of pressing the first arrow -->
		<button class="visually-hidden" tabindex="-1" aria-hidden="true">Save</button>
		<ol>
			{#each steps as step, index (step.id)}
				<li>
					<input type="hidden" name="step_id" value={step.id} />
					<label class="visually-hidden" for="step-{step.id}">Name of step {index + 1}</label>
					<input id="step-{step.id}" name="label" value={step.label} maxlength="60" required />
					<label class="visually-hidden" for="type-{step.id}">Type of step {index + 1}</label>
					<select id="type-{step.id}" name="step_type">
						{#each types as type (type.value)}
							<option value={type.value} selected={type.value === step.step_type}>
								{type.label}
							</option>
						{/each}
					</select>
					<button
						class="round"
						formaction="?/moveStep"
						name="move"
						value="{step.id}|up"
						disabled={index === 0}
						aria-label="Move {step.label} up"
					>
						↑
					</button>
					<button
						class="round"
						formaction="?/moveStep"
						name="move"
						value="{step.id}|down"
						disabled={index === steps.length - 1}
						aria-label="Move {step.label} down"
					>
						↓
					</button>
					<button
						class="round"
						formaction="?/removeStep"
						name="id"
						value={step.id}
						aria-label="Remove {step.label}"
					>
						×
					</button>
				</li>
			{/each}
		</ol>
		{#if steps.length}<button class="workflow-editor-save">Save names and types</button>{/if}
	</form>

	<form class="workflow-editor-add" method="POST" action="?/addStep" use:enhance>
		<label class="visually-hidden" for="new-step">New step</label>
		<input
			id="new-step"
			name="label"
			maxlength="60"
			placeholder="New step, e.g. Shoot day or Call sheet"
		/>
		<label class="visually-hidden" for="new-step-type">Type of the new step</label>
		<select id="new-step-type" name="step_type">
			{#each types as type (type.value)}
				<option value={type.value} selected={type.value === 'checkbox'}>{type.label}</option>
			{/each}
		</select>
		<button class="workflow-editor-save">+ Add step</button>
	</form>

	<form class="workflow-editor-default" method="POST" action="?/saveDefault" use:enhance={keep}>
		<button>Use this workflow for my new projects too</button>
		{#if defaultSaved}<span role="status">Saved. New projects start with these steps.</span>{/if}
	</form>
</section>

<style>
	.workflow-editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	.workflow-editor-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	h2 {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-label);
		letter-spacing: var(--letter-spacing-label);
		text-transform: uppercase;
	}

	.workflow-editor-hint {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		line-height: 1.6;
	}

	ol {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li,
	.workflow-editor-add {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-xs) var(--space-xs) var(--space-m);
		border: var(--line-quiet);
		border-radius: var(--radius-item);
	}

	.workflow-editor-add {
		border-style: dashed;
		margin-block-start: var(--space-xs);
	}

	input {
		flex: 1 1 12rem;
		min-inline-size: 0;
		padding-inline: 0;
		border: 0;
		background: transparent;
		font-weight: 600;
	}

	select {
		inline-size: auto;
		min-block-size: var(--size-touch);
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-agenda-meta);
	}

	button,
	.workflow-editor-done {
		display: inline-grid;
		place-items: center;
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		text-decoration: none;
		text-transform: uppercase;
		cursor: pointer;
	}

	.round {
		inline-size: var(--size-touch);
		padding: 0;
		border: var(--line-quiet);
		font-size: var(--font-size-body);
	}

	button:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.workflow-editor-save {
		align-self: flex-start;
		margin-block-start: var(--space-s);
	}

	.workflow-editor-add .workflow-editor-save {
		margin-block-start: 0;
	}

	.workflow-editor-default {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		padding-block-start: var(--space-xs);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.workflow-editor-default button {
		border: var(--line-quiet);
		text-transform: none;
		font-weight: 600;
	}
</style>
