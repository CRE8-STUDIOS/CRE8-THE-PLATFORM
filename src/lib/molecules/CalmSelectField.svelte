<script>
	import Select from '#lib/atoms/Select.svelte'

	/**
	 * A labelled select in the calm style: a line, no fill.
	 * @type {{ label: string, name: string, options: { value: string, label: string }[], value?: string | null, empty?: string, hint?: string, optional?: boolean } & import('svelte/elements').HTMLSelectAttributes}
	 */
	const { label, name, hint, optional = false, id = `field-${name}`, ...rest } = $props()
</script>

<div class="calm-select-field">
	<label for={id}>
		{label}{#if optional}<span class="calm-select-field-optional"> optional</span>{/if}
	</label>
	<Select {id} {name} aria-describedby={hint ? `${id}-hint` : undefined} {...rest} />
	{#if hint}<p id="{id}-hint" class="calm-select-field-hint">{hint}</p>{/if}
</div>

<style>
	.calm-select-field {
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

	.calm-select-field-optional {
		color: var(--color-text-calm);
		font-weight: 500;
		text-transform: none;
	}

	.calm-select-field :global(select) {
		min-block-size: var(--size-touch);
		padding-inline: var(--space-s);
		border: var(--line);
		border-radius: var(--radius-pill);
		background: transparent;
	}

	.calm-select-field-hint {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}
</style>
