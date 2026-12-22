<script>
	import Button from '#lib/atoms/Button.svelte'
	import Input from '#lib/atoms/Input.svelte'
	import PasswordInput from '#lib/atoms/PasswordInput.svelte'
	import AuthField from '#lib/molecules/AuthField.svelte'

	/** @type {{ kind: 'freelancer' | 'client', form: { message?: string, success?: string, email?: string | null, exists?: boolean, waiting?: boolean } | null | undefined }} */
	const { kind, form } = $props()

	const error = $derived(form?.message ?? '')
	const describedby = $derived(error ? 'signup-error' : undefined)
	const invalid = $derived(error ? 'true' : undefined)
	const waiting = $derived(Boolean(form?.success || form?.waiting))
</script>

{#if error}
	<p id="signup-error" class="auth-message" role="alert">
		{error}
		{#if form?.exists}
			<a href="/login/form?as={kind}">Log in</a> or
			<a href="/login/forgot">reset your password</a>.
		{/if}
	</p>
{/if}

{#if waiting}
	{#if form?.success}<p class="auth-message" role="status">{form.success}</p>{/if}
	<form class="signup-resend" method="POST" action="?/resend">
		<Input type="hidden" name="email" value={form?.email ?? ''} />
		<p class="signup-switch">No email after a few minutes? Check your spam folder or</p>
		<Button variant="light">Send it again</Button>
	</form>
{:else}
	<form class="signup-form" method="POST" action="?/create">
		<AuthField
			label="Email"
			id="signup-email"
			name="email"
			type="email"
			autocomplete="email"
			defaultValue={form?.email ?? ''}
			aria-describedby={describedby}
			aria-invalid={invalid}
			required
		/>
		<PasswordInput
			label="Password"
			id="signup-password"
			name="password"
			autocomplete="new-password"
			minlength={8}
			hint="At least 8 characters"
			error={describedby}
			required
		/>
		<Button variant="light">
			{kind === 'client' ? 'Create portal account' : 'Create account'}
		</Button>
	</form>
{/if}

{#if !waiting}
	<p class="signup-terms">
		By making an account you agree to the <a href="/terms">terms</a>. Read what happens with your
		data in <a href="/privacy">privacy</a>.
	</p>
{/if}

<p class="signup-switch">
	Already have an account? <a href="/login/form?as={kind}">Log in</a>
</p>

<style>
	.signup-form,
	.signup-resend {
		display: grid;
		justify-items: center;
		max-inline-size: var(--size-auth-form);
		gap: var(--space-s);
		inline-size: 100%;
	}

	.signup-terms {
		max-inline-size: var(--size-auth-form);
		font-size: var(--font-size-small);
	}

	.signup-switch {
		font-size: var(--font-size-small);
		text-transform: uppercase;
	}
</style>
