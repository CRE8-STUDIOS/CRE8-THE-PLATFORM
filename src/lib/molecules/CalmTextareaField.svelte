<script>
	/**
	 * A labelled textarea in the calm style: a line, no fill.
	 * @type {{ label: string, name: string, hint?: string, optional?: boolean } & import('svelte/elements').HTMLTextareaAttributes}
	 */
	const { label, name, hint, optional = false, id = `field-${name}`, ...rest } = $props()
</script>

<div class="calm-textarea-field">
	<label for={id}>
		{label}{#if optional}<span class="calm-textarea-field-optional"> optional</span>{/if}
	</label>
	<textarea {id} {name} aria-describedby={hint ? `${id}-hint` : undefined} {...rest}></textarea>
	{#if hint}<p id="{id}-hint" class="calm-textarea-field-hint">{hint}</p>{/if}
</div>

<style>
	.calm-textarea-field {
		display: flex;
		flex-direction: column;
		gap: var(--space-2xs);
		min-inline-size: 0;
	}

	label {
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		letter-spacing: var(--letter-spacing-display);
		text-transform: uppercase;
	}

	.calm-textarea-field-optional {
		color: var(--color-text-calm);
		font-weight: 500;
		text-transform: none;
	}

	textarea {
		padding: var(--space-xs) var(--space-s);
		border: var(--line);
		border-radius: var(--radius-item-small);
		background: transparent;
		resize: vertical;
	}

	.calm-textarea-field-hint {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
