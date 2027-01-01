<script lang="ts">
  import { api } from '$lib/api/client';
  import { locale } from '$lib/i18n/index.js';
  import { authCopy } from '$lib/i18n/auth.js';
  import { Button, Link } from '$lib/components/atoms/index.js';
  import { AlertInline } from '$lib/components/molecules/index.js';
  import { cardShellClass } from '$lib/components/organisms/shared.js';
  import { cn } from '$lib/utils.js';
  import { HugeiconsIcon } from '@hugeicons/svelte';
  import { Edit02Icon, ViewIcon, WhatsappIcon } from '@hugeicons/core-free-icons';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const copy = $derived(authCopy[$locale].consent);
  const check = $derived(data.check);
  let busy = $state<'allow' | 'deny' | null>(null);
  let failed = $state(false);

  async function decide(allow: boolean) {
    busy = allow ? 'allow' : 'deny';
    failed = false;
    try {
      const { redirectTo } = await api.decideMcpAuthorize(data.params, allow);
      window.location.assign(redirectTo);
    } catch {
      failed = true;
      busy = null;
    }
  }
</script>

<svelte:head>
  <title>{copy.metaTitle}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class={cn(cardShellClass, 'w-full border border-hairline p-6 md:p-8')}>
  {#if check.kind === 'consent'}
    <h1 class="ds-page-title text-balance break-words text-ink">{copy.title(check.app.name)}</h1>
    <p class="mt-2 break-words text-sm leading-relaxed text-mute">{copy.returnsTo(check.app.host)}</p>

    <div class="mt-5 border-y border-hairline py-4">
      <p class="text-sm text-mute">{copy.signedInAs}</p>
      <p class="mt-0.5 break-all text-sm font-semibold text-ink">{data.user?.email}</p>
      <Link href="/login?addAccount=1&redirect={encodeURIComponent(data.returnPath)}" class="mt-1 inline-block text-sm">
        {copy.switchAccount}
      </Link>
    </div>

    <h2 class="mt-5 text-sm font-semibold text-ink">{copy.allowsTitle}</h2>
    <ul class="mt-3 space-y-3 text-sm leading-relaxed text-body">
      <li class="flex gap-3">
        <HugeiconsIcon icon={ViewIcon} size={18} strokeWidth={1.8} class="mt-0.5 shrink-0 text-mute" />
        <span>{copy.read}</span>
      </li>
      {#if check.canWrite}
        <li class="flex gap-3">
          <HugeiconsIcon icon={Edit02Icon} size={18} strokeWidth={1.8} class="mt-0.5 shrink-0 text-mute" />
          <span>{copy.write}</span>
        </li>
        <li class="flex gap-3">
          <HugeiconsIcon icon={WhatsappIcon} size={18} strokeWidth={1.8} class="mt-0.5 shrink-0 text-mute" />
          <span>{copy.whatsapp}</span>
        </li>
      {/if}
    </ul>
    <p class="mt-4 text-sm leading-relaxed text-mute">{copy.limits}</p>

    {#if data.impersonator}
      <AlertInline tone="warning" class="mt-5">{copy.impersonating}</AlertInline>
    {:else if failed}
      <AlertInline tone="negative" class="mt-5">{copy.failed}</AlertInline>
    {/if}

    <div class="mt-6 grid grid-cols-2 gap-3">
      <Button variant="secondary" loading={busy === 'deny'} disabled={busy !== null} onclick={() => decide(false)}>
        {copy.deny}
      </Button>
      <Button
        variant="primary"
        loading={busy === 'allow'}
        disabled={busy !== null || Boolean(data.impersonator)}
        onclick={() => decide(true)}
      >
        {copy.allow}
      </Button>
    </div>
  {:else}
    <h1 class="ds-page-title text-ink">{copy.invalidTitle}</h1>
    <p class="mt-2 text-sm leading-relaxed text-mute">
      {check.kind === 'error' && check.error === 'unknown_app' ? copy.unknownApp : copy.invalidRedirect}
    </p>
    <Button variant="secondary" href="/dashboard" class="mt-6">{copy.back}</Button>
  {/if}
</div>
