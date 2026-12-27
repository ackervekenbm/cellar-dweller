<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import Drank from '#lib/components/Drank.svelte'
  import Shelf from '#lib/components/Shelf.svelte'
  import StylePicker from '#lib/components/StylePicker.svelte'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  let shelves = $derived(
    [
      { title: 'Drink these now', bottles: data.bottles.filter((b) => b.when === 'past' || b.when === 'soon') },
      { title: 'These can wait', bottles: data.bottles.filter((b) => b.when === 'later') },
      { title: 'No date yet', bottles: data.bottles.filter((b) => b.when === 'unknown') },
    ].filter((shelf) => shelf.bottles.length),
  )
</script>

<svelte:head>
  <title>Drink next · Cellar Dweller</title>
</svelte:head>

<div class="head">
  <h1>Drink next</h1>
  <a class="button main" href={resolve('/bottles/new')}>Add a bottle</a>
</div>

<Drank result={form} />

{#each shelves as { title, bottles } (title)}
  <h2>{title}</h2>
  <Shelf {bottles} />
{:else}
  <div class="card">
    <h2>Your cellar is empty</h2>
    <p>Add your first bottle: scan its barcode or type its name, and set the date on the label.</p>
  </div>
  {#if data.welcomeStyle}<StylePicker chosen={data.welcomeStyle} welcome />{/if}
{/each}

<style>
  h2 {
    margin-top: 1.25rem;
  }
  .card h2 {
    margin-top: 0;
  }
</style>
