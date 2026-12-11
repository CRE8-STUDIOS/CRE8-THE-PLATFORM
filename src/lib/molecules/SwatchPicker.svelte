<script>
	/**
	 * Preset colours plus "Your own": a colour wheel and a hex field.
	 * The value is always a hex colour.
	 * @type {{ name: string, presets: { name: string, hex: string }[], value?: string }}
	 */
	let { name, presets, value = $bindable(presets[0].hex) } = $props()

	const isPreset = $derived(presets.some((preset) => preset.hex === value.toLowerCase()))
	let hexText = $state('')

	$effect(() => {
		hexText = value.toUpperCase()
	})

	const pickHex = (/** @type {Event & { currentTarget: HTMLInputElement }} */ event) => {
		const typed = event.currentTarget.value.trim()
		const withHash = typed.startsWith('#') ? typed : `#${typed}`
		if (/^#[0-9a-f]{6}$/i.test(withHash)) value = withHash.toLowerCase()
	}
</script>

<fieldset class="swatch-picker">
	<legend class="visually-hidden">Project colour</legend>
	<div class="swatch-picker-options">
		{#each presets as preset (preset.hex)}
			<label class="swatch-picker-option">
				<input class="visually-hidden" type="radio" {name} value={preset.hex} bind:group={value} />
				<span class="swatch-picker-dot" style:background-color={preset.hex}></span>
				<span class="swatch-picker-name">{preset.name}</span>
			</label>
		{/each}
		<label class="swatch-picker-option" class:chosen={!isPreset}>
			<span
				class="swatch-picker-dot swatch-picker-own"
				style:background-color={isPreset ? null : value}
			>
				<span aria-hidden="true">+</span>
				<input
					type="color"
					aria-label="Choose your own colour"
					{value}
					oninput={(event) => (value = event.currentTarget.value)}
				/>
			</span>
			<span class="swatch-picker-name">Your own</span>
		</label>
	</div>
	{#if !isPreset}
		<div class="swatch-picker-hex">
			<label for="{name}-hex">Hex</label>
			<input id="{name}-hex" maxlength="7" bind:value={hexText} oninput={pickHex} />
			<span>Pick from the wheel or paste a code from your brand.</span>
		</div>
	{/if}
	{#if !isPreset}<input type="hidden" {name} {value} />{/if}
</fieldset>

<style>
	.swatch-picker {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
	}

	.swatch-picker-options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-s);
	}

	.swatch-picker-option {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs);
		border: var(--line-width-strong) solid transparent;
		border-radius: var(--radius-item);
		cursor: pointer;
	}

	.swatch-picker-option:has(input:checked),
	.swatch-picker-option.chosen {
		border-color: var(--line-color);
	}

	.swatch-picker-option:has(input:focus-visible) {
		outline: var(--focus-outline);
		outline-offset: var(--focus-offset);
	}

	.swatch-picker-dot {
		position: relative;
		display: grid;
		place-items: center;
		inline-size: 3rem;
		block-size: 3rem;
		border-radius: 50%;
	}

	.swatch-picker-own {
		overflow: hidden;
		border: var(--line-dashed);
		border-color: var(--line-color);
		font-size: 1.25rem;
	}

	.swatch-picker-own input {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		opacity: 0;
		cursor: pointer;
	}

	.swatch-picker-name {
		font-size: var(--font-size-agenda-label);
		font-weight: 700;
	}

	.swatch-picker-hex {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.swatch-picker-hex label {
		color: var(--color-text);
		font-size: var(--font-size-label);
		font-weight: var(--font-weight-heading);
		letter-spacing: var(--letter-spacing-display);
	}

	.swatch-picker-hex input {
		inline-size: 8rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		background: transparent;
		text-transform: uppercase;
	}
</style>
