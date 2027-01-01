<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { api, ApiError } from '$lib/api/client';
  import { locale } from '$lib/i18n/index.js';
  import { authCopy, localizeAuthError } from '$lib/i18n/auth.js';
  import { Link } from '$lib/components/atoms/index.js';
  import { RegisterForm } from '$lib/components/organisms/index.js';
  import { withRedirect } from '$lib/safe-redirect.js';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let name = $state('');
  let email = $state(data.email ?? '');
  let phone = $state('');
  let password = $state('');
  let confirmPassword = $state('');
  let error = $state<string | undefined>(undefined);
  let loading = $state(false);
  const copy = $derived(authCopy[$locale].register);
  const oauthErrorMap = $derived<Record<string, string>>({
    oauth_failed: copy.errors.oauthFailed,
    oauth_cancelled: copy.errors.oauthCancelled,
    oauth_email_not_verified: copy.errors.oauthEmailNotVerified,
    oauth_state_mismatch: copy.errors.oauthStateMismatch
  });
  const oauthError = $derived(oauthErrorMap[$page.url.searchParams.get('error') ?? ''] ?? undefined);

  async function handleSubmit(payload: { name: string; email: string; phone: string; password: string }) {
    error = undefined;
    loading = true;
    // `data` is gone once invalidateAll() sees the new session and leaves this page.
    const { redirectTo } = data;
    try {
      await api.register(payload);
      await invalidateAll();
      await goto(redirectTo);
    } catch (err) {
      error = err instanceof ApiError ? localizeAuthError(err, copy.errors) : copy.errors.generic;
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>{authCopy[$locale].meta.registerTitle}</title>
  <meta name="description" content={authCopy[$locale].meta.registerDescription} />
</svelte:head>

<RegisterForm
  bind:name
  bind:email
  bind:phone
  bind:password
  bind:confirmPassword
  {copy}
  googleHref={`/api/auth/google?redirect=${encodeURIComponent(data.redirectTo)}`}
  error={error ?? oauthError}
  {loading}
  title={copy.title}
  subtitle={copy.subtitle}
  submitLabel={copy.submitLabel}
  onSubmit={handleSubmit}
>
  {#snippet footer()}
    {copy.footer.prompt}
    <Link href={withRedirect('/login', data.redirectTo)} class="font-semibold">{copy.footer.action}</Link>
  {/snippet}
</RegisterForm>
