<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import { longDate } from '#lib/cellar/dates.ts'
  import BottleArt from '#lib/components/BottleArt.svelte'
  import Drank from '#lib/components/Drank.svelte'
  import DrinkButton from '#lib/components/DrinkButton.svelte'
  import DrunkList from '#lib/components/DrunkList.svelte'
  import SaveForm from '#lib/components/SaveForm.svelte'
  import Worth from '#lib/components/Worth.svelte'
  import { elsewhere } from '#lib/links.ts'
  import { advice, euros, facts } from '#lib/show.ts'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  let { bottle } = $derived(data)
  let id = $derived(String(bottle.id))
  let links = $derived(elsewhere(bottle))
  let more = $derived(
    [
      ['Style', bottle.style],
      ['Alcohol', bottle.abv !== null && `${bottle.abv}%`],
      ['Best before', bottle.bestBefore && longDate(bottle.bestBefore)],
      ['Drink by', bottle.until && longDate(bottle.until)],
      ['Keeps', bottle.ages ? 'Can age' : 'Drink it fresh'],
      ['You paid', bottle.paid !== null && `${euros(bottle.paid)} each`],
      ['Barcode', bottle.barcode],
    ].filter(([, value]) => value) as [string, string][],
  )
</script>

<svelte:head>
  <title>{bottle.name} · Cellar Dweller</title>
</svelte:head>

{#snippet out(href: string, text: string)}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
  <a class="alone" {href} target="_blank" rel="noopener noreferrer">{text}</a>
{/snippet}

<div class="narrow">
  <Drank result={form} />

  <div class="top">
    <BottleArt {bottle} photo={data.photo} large />
    <div>
      <h1>{bottle.name}</h1>
      {#if bottle.brewery}<p class="quiet">{bottle.brewery}</p>{/if}
      <p>{facts(bottle)}</p>
      {#if bottle.count}<p><span class={['tag', bottle.when]}>{advice(bottle)}</span></p>{/if}
      {#if bottle.count && bottle.special}<p><span class="tag special">Worth a look before you open it</span></p>{/if}
    </div>
  </div>
  <div class="plank"></div>

  <div class="row">
    {#if bottle.count}<DrinkButton {bottle} main />{/if}
    <a class="button" href={resolve('/bottles/[id]/edit', { id })}>Edit</a>
    <a class="button" href="{resolve('/bottles/new')}?like={id}">Add another year or size</a>
  </div>

  <section class="card">
    <h2>Worth</h2>
    {#if bottle.worth}
      <Worth worth={bottle.worth} />
    {:else}
      <p>Not looked up yet.</p>
    {/if}
    <a class="button" href={resolve('/bottles/[id]/price', { id })}>{bottle.worth ? 'Check again' : 'Check price'}</a>
  </section>

  <dl class="card facts">
    {#each more as [name, value] (name)}
      <div>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    {/each}
  </dl>

  <section class="card">
    <h2>Look it up</h2>
    <div class="row links">
      {@render out(links.untappd, bottle.untappd ? 'Ratings on Untappd' : 'Search Untappd')}
      {@render out(links.catawiki, 'Auctions on Catawiki')}
      {@render out(links.whalez, 'Belgian Whalez, for lambic')}
    </div>
  </section>

  {#if data.drunk.length}
    <h2>You drank it before</h2>
    <DrunkList drunk={data.drunk} />
  {/if}

  <div class="delete">
    <SaveForm action="?/delete">
      <button class="danger">Delete this entry</button>
      <p>For a mistake. {#if bottle.count}Did you drink it? Then use Drank one.{/if}
        {#if data.drunk.length}Deleting also removes what you drank of it, with your ratings and notes.{/if}</p>
    </SaveForm>
  </div>
</div>

<style>
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0 1.25rem;
  }
  .top > div {
    flex: 1 1 12rem;
    align-self: center;
  }
  .top p {
    margin-bottom: 0.4rem;
  }
  .top .tag:not(.past, .soon, .special) {
    background: var(--card);
  }
  .plank {
    height: 1.1rem;
    margin-bottom: 1.25rem;
    border-top: 5px solid var(--wood-dark);
    background: var(--wood);
  }
  .row {
    margin-bottom: 1.25rem;
  }
  .links {
    gap: 0 1.5rem;
    margin: 0;
  }
  .delete {
    margin-top: 1.5rem;
  }
</style>
