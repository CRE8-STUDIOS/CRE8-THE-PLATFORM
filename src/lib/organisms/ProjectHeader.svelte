<script>
	import StatusLabel from '#lib/atoms/StatusLabel.svelte'
	import ClockButton from '#lib/molecules/ClockButton.svelte'

	/**
	 * The top of a project: big name with the deadline, who it is for and
	 * the status, then Saved, View as client and the clock.
	 * @type {{
	 *   project: { id: string, title: string, status: string, color: string | null, project_type: string, clients: { id: string, name: string } | null },
	 *   who: string,
	 *   deadline: string | null,
	 *   clock: { started_at: string, project_id: string | null } | null,
	 *   saved?: boolean,
	 *   current: string
	 * }}
	 */
	const { project, who, deadline, clock, saved = false, current } = $props()
</script>

<header class="project-header">
	<a class="project-header-back" href="/projects">← All projects</a>
	<div class="project-header-main">
		<div class="project-header-titles">
			<div class="project-header-name">
				<h1>{project.title}</h1>
				{#if deadline}<span class="project-header-deadline">deadline {deadline}</span>{/if}
			</div>
			<p class="project-header-meta">
				{#if project.color}<span
						class="project-header-dot"
						style:background-color={project.color}
						aria-hidden="true"
					></span>{/if}
				{#if project.project_type === 'client' && project.clients}
					<span>for <a href="/clients/{project.clients.id}">{project.clients.name}</a></span>
				{:else}
					<span>{who}</span>
				{/if}
				<StatusLabel status={project.status} />
			</p>
		</div>
		<div class="project-header-actions">
			<span class="project-header-saved" aria-live="polite">
				{#if saved}<span aria-hidden="true">✓</span> Saved{/if}
			</span>
			{#if project.project_type === 'client'}
				<a class="project-header-quiet" href="/projects/{project.id}/portal">View as client</a>
			{/if}
			{#if project.status !== 'archived'}
				<ClockButton projectId={project.id} running={clock} redirectTo={current} />
			{/if}
		</div>
	</div>
</header>

<style>
	.project-header {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	.project-header-back {
		align-self: flex-start;
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}

	.project-header-main {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-m);
	}

	.project-header-titles {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		min-inline-size: 0;
	}

	.project-header-name {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-s) var(--space-m);
	}

	h1 {
		font-size: clamp(2rem, 1.5rem + 2.5vw, 3.5rem);
		line-height: 1;
		text-transform: uppercase;
		overflow-wrap: anywhere;
	}

	.project-header-deadline,
	.project-header-meta {
		color: var(--color-text-calm);
		font-size: var(--font-size-small);
	}

	.project-header-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-xs) var(--space-s);
	}

	.project-header-dot {
		inline-size: 0.75rem;
		block-size: 0.75rem;
		border-radius: 50%;
	}

	.project-header-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
	}

	.project-header-saved {
		color: var(--color-text-calm);
		font-size: var(--font-size-agenda-meta);
	}

	.project-header-quiet {
		display: inline-flex;
		align-items: center;
		min-block-size: var(--size-touch);
		padding-inline: 1.125rem;
		border: var(--line-quiet);
		border-radius: var(--radius-pill);
		font-size: var(--font-size-label);
		font-weight: 700;
		text-decoration: none;
		text-transform: uppercase;
	}
</style>
