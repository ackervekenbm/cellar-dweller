<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import Drank from '#lib/components/Drank.svelte'
  import SaveForm from '#lib/components/SaveForm.svelte'
  import Shelf from '#lib/components/Shelf.svelte'
  import { focusOn } from '#lib/focusOn.ts'
  import { euros } from '#lib/show.ts'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
</script>

<svelte:head>
  <title>Bottles · Cellar Dweller</title>
</svelte:head>

<div class="head">
  <h1>Bottles</h1>
  <a class="button main" href={resolve('/bottles/new')}>Add a bottle</a>
</div>

<Drank result={form} />

{#if data.deleted}
  <div class="notice" tabindex="-1" {@attach focusOn(data.deleted.id)}>
    <SaveForm action="?/restore">
      <input type="hidden" name="id" value={data.deleted.id} />
      <div class="row">
        <span>Deleted {data.deleted.name}.</span>
        <button>Undo</button>
      </div>
    </SaveForm>
  </div>
{/if}

<dl class="facts card">
  <div>
    <dt>In your cellar</dt>
    <dd>{data.total} {data.total === 1 ? 'bottle' : 'bottles'}</dd>
  </div>
  <div>
    <dt>Known value</dt>
    <dd>{euros(data.worth)}</dd>
    {#if data.unpriced}<dd class="quiet">{data.unpriced} without a price</dd>{/if}
  </div>
</dl>

<!-- The focus stays on Order, or every step with the arrow keys would lose it. Not on Search: a phone's keyboard would cover what was found. -->
<form class="filter" data-sveltekit-reset="false" onsubmit={(event) => event.currentTarget.q.blur()}>
  <label>Search <input type="search" name="q" value={data.query} /></label>
  <label>
    Order
    <select name="sort" value={data.sort} onchange={(event) => event.currentTarget.form?.requestSubmit()}>
      <option value="date">Drink first</option>
      <option value="name">Name</option>
      <option value="value">Value</option>
    </select>
  </label>
  <button>Search</button>
</form>

{#if data.bottles.length}
  <Shelf bottles={data.bottles} />
{:else}
  <p>{data.query ? `Nothing found for "${data.query}".` : 'No bottles yet.'}</p>
{/if}

<style>
  .facts > div {
    min-width: 0;
  }
  dd:not(.quiet) {
    font: 700 1.5rem var(--slab);
  }
  dd.quiet {
    font-weight: 400;
  }
  .filter {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: end;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
  }
  .filter label {
    margin: 0;
  }
  @media (max-width: 30rem) {
    .filter button {
      grid-column: 1 / -1;
    }
  }
  @media (min-width: 30.01rem) {
    .filter {
      grid-template-columns: 1fr auto auto;
    }
  }
</style>
