<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { afterNavigate } from '$app/navigation'
  import { resolve } from '$app/paths'
  import SaveForm from '#lib/components/SaveForm.svelte'
  import { focusOn } from '#lib/focusOn.ts'
  import StylePicker from '#lib/components/StylePicker.svelte'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  let message = $derived(form?.message ?? '') // gone once a new save starts
  let github = $derived(`https://github.com/${data.build.repo}`)

  // Back to the page you came from; Drink next when this one was opened directly.
  let cameFromApp = $state(false)
  afterNavigate(({ from }) => {
    cameFromApp = from !== null
  })
  function back(event: MouseEvent) {
    if (!cameFromApp) return
    event.preventDefault()
    history.back()
  }
</script>

<svelte:head>
  <title>Settings · Cellar Dweller</title>
</svelte:head>

{#snippet link(href: string, text: string)}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
  <a class="alone" {href} target="_blank" rel="noopener noreferrer">{text}</a>
{/snippet}

{#snippet state(on: boolean)}
  <span class={['state', { on }]}>{on ? 'Set up' : 'Not set up'}</span>
{/snippet}

<div class="narrow">
  <p><a class="alone" href={resolve('/')} onclick={back}>Back</a></p>
  <h1>Settings</h1>

  <StylePicker chosen={data.style} />

  <SaveForm class="card" action="?/special" onsubmit={() => (message = '')}>
    <h2>Special bottles</h2>
    <p>
      <label>
        Worth a look before you open it, from € <input name="specialFrom" inputmode="decimal" required value={data.specialFrom} />
      </label>
      For the value of one bottle.
    </p>
    <div class="row">
      <button>Save</button>
      <div role="status">{#if message}<span tabindex="-1" {@attach focusOn(form)}>{message}</span>{/if}</div>
    </div>
  </SaveForm>

  <section class="card">
    <div class="head">
      <h2>Monthly message</h2>
      {@render state(!data.telegramMissing.length)}
    </div>
    {#if data.telegramMissing.length}
      <p>With a Telegram bot, Cellar Dweller can tell you once a month which beers want drinking.</p>
      <p>
        Missing: {#each data.telegramMissing as name, i (name)}{i ? ' and ' : ''}<code>{name}</code>{/each}
      </p>
    {:else}
      <p>Telegram, on the 1st at {data.reminderHour}:00, if a beer is past its date or gets there within two months.</p>
    {/if}
    <p class="quiet">
      You change this on your server, not here.
      {@render link(`${github}#features-in-detail`, 'How to set it up')}
    </p>
  </section>

  <h2>About Cellar Dweller</h2>
  <dl class="card">
    <dt>Build</dt>
    <dd>
      {#if data.build.sha === 'dev'}
        development build
      {:else}
        {@render link(`${github}/commit/${data.build.sha}`, data.build.sha.slice(0, 7))}{data.build.time &&
          `, ${data.build.time}`}
      {/if}
    </dd>
    <dt>Beer facts</dt>
    <dd>
      {@render link('https://www.wikidata.org', 'Wikidata')} (CC0) and
      {@render link('https://world.openfoodfacts.org', 'Open Food Facts')} (ODbL)
    </dd>
    <dt>Source</dt>
    <dd>{@render link(github, data.build.repo)}</dd>
    <dt>Feedback</dt>
    <dd>{@render link(`${github}/issues/new?template=bug.yml&version=${data.build.sha}`, 'Report an issue')}</dd>
    <dt>Licence</dt>
    <dd>{@render link(`${github}/blob/main/LICENSE`, 'AGPL-3.0-or-later')}</dd>
  </dl>
</div>

<style>
  .head h2 {
    margin: 0;
  }
  .state {
    padding: 0.1rem 0.5rem;
    border: 2px solid var(--line);
    border-radius: var(--corner);
    background: var(--later);
    font: 700 0.95rem/1.5 var(--slab);
  }
  .state.on {
    background: var(--leaf);
    color: var(--on-leaf);
  }
</style>
