<script lang="ts">
  import { page } from '$app/state';
  import { Badge, Button, Skeleton } from '$lib/components/atoms/index.js';
  import { AlertInline, Breadcrumb, CopyToClipboard, Tabs } from '$lib/components/molecules/index.js';
  import { Dialog } from '$lib/components/organisms/index.js';
  import { api, type ApiMcpConnection } from '$lib/api/client';
  import { dashboardIntlLocale, dashboardText } from '$lib/i18n/dashboard.js';
  import { locale } from '$lib/i18n/index.js';

  const tr = (key: string, values?: Record<string, string | number>) =>
    dashboardText($locale, key, values);

  let url = $state(`${page.url.origin}/mcp`);
  let connections = $state<ApiMcpConnection[]>([]);
  let loading = $state(true);
  let loadFailed = $state(false);
  let client = $state('claude');
  let leaving = $state<ApiMcpConnection | null>(null);
  let confirmOpen = $state(false);
  let removing = $state(false);
  let removeFailed = $state(false);
  let removedName = $state<string | null>(null);

  const clients = $derived([
    { value: 'claude', label: 'Claude' },
    { value: 'chatgpt', label: 'ChatGPT' },
    { value: 'other', label: tr('connectAi.other') }
  ]);
  const steps = $derived(
    client === 'other' ? [] : [1, 2, 3, 4].map((step) => tr(`connectAi.${client}${step}`))
  );
  const claudeCodeCommand = $derived(`claude mcp add --transport http actjom ${url}`);

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(dashboardIntlLocale($locale), { dateStyle: 'medium' }).format(new Date(value));

  async function load() {
    loadFailed = false;
    try {
      const response = await api.listMcpConnections();
      url = response.url;
      connections = response.connections;
    } catch {
      loadFailed = true;
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void load();
  });

  function askDisconnect(connection: ApiMcpConnection) {
    leaving = connection;
    removeFailed = false;
    confirmOpen = true;
  }

  async function disconnect() {
    if (!leaving) return;
    removing = true;
    removeFailed = false;
    try {
      await api.removeMcpConnection(leaving.id);
      removedName = leaving.name;
      confirmOpen = false;
      await load();
    } catch {
      removeFailed = true;
    } finally {
      removing = false;
    }
  }
</script>

<svelte:head>
  <title>{tr('connectAi.title')} — actjom</title>
</svelte:head>

<div class="space-y-6 sm:space-y-8">
  <header class="space-y-4">
    <Breadcrumb
      items={[
        { label: tr('common.dashboard'), href: '/dashboard' },
        { label: tr('settings.title'), href: '/dashboard/settings' },
        { label: tr('connectAi.title') }
      ]}
      showHomeIcon
    />
    <div class="space-y-2">
      <h1 class="ds-page-title text-ink">{tr('connectAi.title')}</h1>
      <p class="max-w-2xl text-sm font-normal leading-relaxed text-mute">{tr('connectAi.description')}</p>
    </div>
  </header>

  <section class="rounded-lg border border-hairline bg-card shadow-card">
    <div class="p-4 sm:p-6">
      <h2 class="ds-section-title text-ink">{tr('connectAi.urlTitle')}</h2>
      <p class="mt-1 text-sm leading-relaxed text-mute">{tr('connectAi.urlHelper')}</p>
      <CopyToClipboard value={url} class="mt-4" />
    </div>

    <div class="border-t border-hairline p-4 sm:p-6">
      <h2 class="ds-section-title text-ink">{tr('connectAi.stepsTitle')}</h2>
      <Tabs items={clients} bind:value={client} class="mt-3" />

      {#if client === 'other'}
        <div class="mt-5 max-w-2xl space-y-3 text-sm leading-relaxed text-body">
          <p>{tr('connectAi.other1')}</p>
          <p>{tr('connectAi.other2')}</p>
          <CopyToClipboard value={claudeCodeCommand} />
        </div>
      {:else}
        <ol class="mt-5 max-w-2xl space-y-3">
          {#each steps as step, index (step)}
            <li class="flex gap-3 text-sm leading-relaxed text-body">
              <span class="w-4 shrink-0 font-semibold tabular-nums text-ink">{index + 1}.</span>
              <span class="min-w-0 break-words">{step}</span>
            </li>
          {/each}
        </ol>
        <p class="mt-4 max-w-2xl text-sm leading-relaxed text-mute">{tr(`connectAi.${client}Note`)}</p>
      {/if}
    </div>

    <div class="border-t border-hairline p-4 sm:p-6">
      <h2 class="ds-section-title text-ink">{tr('connectAi.safetyTitle')}</h2>
      <p class="mt-2 max-w-2xl text-sm leading-relaxed text-body">{tr('connectAi.safety1')}</p>
      <p class="mt-2 max-w-2xl text-sm leading-relaxed text-body">{tr('connectAi.safety2')}</p>
    </div>
  </section>

  <section class="rounded-lg border border-hairline bg-card p-4 shadow-card sm:p-6">
    <h2 class="ds-section-title text-ink">{tr('connectAi.connectedTitle')}</h2>

    {#if removedName}
      <AlertInline tone="positive" class="mt-4">{tr('connectAi.disconnected', { name: removedName })}</AlertInline>
    {/if}

    {#if loading}
      <Skeleton class="mt-4 h-14 w-full" />
    {:else if loadFailed}
      <AlertInline tone="negative" class="mt-4">{tr('connectAi.loadError')}</AlertInline>
    {:else if connections.length === 0}
      <p class="mt-2 text-sm text-mute">{tr('connectAi.empty')}</p>
    {:else}
      <ul class="mt-2 divide-y divide-hairline">
        {#each connections as connection (connection.id)}
          <li class="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="break-words text-sm font-semibold text-ink">{connection.name}</span>
                <Badge tone={connection.canWrite ? 'progress' : 'idle'}>
                  {connection.canWrite ? tr('connectAi.readWrite') : tr('connectAi.readOnly')}
                </Badge>
              </div>
              <p class="mt-1 break-words text-sm text-mute">
                {connection.host} · {tr('connectAi.connectedOn', { date: formatDate(connection.createdAt) })} ·
                {connection.lastUsedAt
                  ? tr('connectAi.lastUsed', { date: formatDate(connection.lastUsedAt) })
                  : tr('connectAi.neverUsed')}
              </p>
            </div>
            <Button variant="secondary" size="sm" class="self-start sm:self-auto" onclick={() => askDisconnect(connection)}>
              {tr('connectAi.disconnect')}
            </Button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<Dialog
  bind:open={confirmOpen}
  title={tr('connectAi.disconnectTitle', { name: leaving?.name ?? '' })}
  description={tr('connectAi.disconnectDescription')}
  size="sm"
>
  {#if removeFailed}
    <AlertInline tone="negative">{tr('connectAi.disconnectError')}</AlertInline>
  {/if}
  {#snippet footer()}
    <Button variant="secondary" disabled={removing} onclick={() => (confirmOpen = false)}>{tr('common.cancel')}</Button>
    <Button variant="destructive" loading={removing} onclick={disconnect}>{tr('connectAi.disconnect')}</Button>
  {/snippet}
</Dialog>
