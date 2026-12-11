<script>
	/**
	 * The tabs of one project, as links. A small number shows when a tab needs you.
	 * The "?" opens one line about the tab you are on.
	 * @type {{
	 *   tabs: { href: string, text: string, help: string, badge?: number, also?: string[] }[],
	 *   current: string,
	 *   help?: import('svelte').Snippet<[string]>
	 * }}
	 */
	const { tabs, current, help } = $props()

	/** The overview is the base address; the other tabs also match their sub pages */
	const active = $derived(
		[...tabs]
			.reverse()
			.find((tab) =>
				[tab.href, ...(tab.also ?? [])].some(
					(href, i) =>
						current === href || (i > 0 || tab !== tabs[0] ? current.startsWith(`${href}/`) : false)
				)
			) ?? tabs[0]
	)
</script>

<div class="project-tabs">
	<nav aria-label="Project sections">
		{#each tabs as tab (tab.href)}
			<a href={tab.href} aria-current={tab === active ? 'page' : undefined}>
				{tab.text}
				{#if tab.badge}
					<span class="project-tabs-badge">
						{tab.badge}<span class="visually-hidden"> needs your attention</span>
					</span>
				{/if}
			</a>
		{/each}
	</nav>
	{@render help?.(active.help)}
</div>

<style>
	.project-tabs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		column-gap: var(--space-l);
	}

	a {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		min-block-size: var(--size-touch);
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}

	a:hover {
		color: var(--color-text);
	}

	a[aria-current='page'] {
		color: var(--color-text);
		text-decoration: underline;
		text-decoration-thickness: var(--line-width-strong);
		text-underline-offset: 0.5em;
	}

	.project-tabs-badge {
		display: inline-grid;
		place-items: center;
		min-inline-size: 1.375rem;
		block-size: 1.375rem;
		padding-inline: 0.375rem;
		border-radius: var(--radius-pill);
		background-color: var(--color-button-primary);
		color: var(--color-button-primary-text);
		font-size: var(--font-size-agenda-label);
		text-decoration: none;
	}
</style>
