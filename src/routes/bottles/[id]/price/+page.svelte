<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { enhance } from '$app/forms'
  import { resolve } from '$app/paths'
  import { focusOn } from '#lib/focusOn.ts'
  import { elsewhere } from '#lib/links.ts'
  import type { Listing } from '#lib/server/prices.ts'
  import { money } from '#lib/show.ts'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  let busy = $state(false)
  // Kept while another form on the page is answered.
  let results = $state.raw<{ listings: Listing[]; failed: string[]; query: string } | null>(null)
  let shown = $derived(form && 'listings' in form ? (form as NonNullable<typeof results>) : results)
  let message = $derived(form && 'message' in form ? form.message : undefined)
  let links = $derived(elsewhere(data.bottle))

  const GROUPS = [
    ['sold', 'Sold to collectors', 'What somebody really paid: the best clue for an old bottle.'],
    ['for sale', 'For sale by collectors', 'What somebody asks. For an auction, the bid so far.'],
    ['shop', 'In shops', 'For a bottle you can still buy.'],
  ] as const
  let groups = $derived(
    GROUPS.map(([kind, title, hint]) => ({ title, hint, listings: shown?.listings.filter((l) => l.kind === kind) ?? [] })),
  )
</script>

<svelte:head>
  <title>Price of {data.bottle.name} · Cellar Dweller</title>
</svelte:head>

<div class="narrow">
  <p><a class="alone" href={resolve('/bottles/[id]', { id: String(data.bottle.id) })}>Back to {data.bottle.name}</a></p>
  <h1>What is it worth?</h1>

  {#if message}
    <p class="notice alert" role="alert">{message}</p>
  {/if}

  <form
    class="card"
    method="POST"
    action="?/search"
    {@attach enhance(() => {
      busy = true
      return async ({ result, update }) => {
        busy = false
        if (result.type === 'success') results = result.data as NonNullable<typeof results>
        await update({ reset: false })
      }
    })}
  >
    <p>
      <label>Search for <input name="q" maxlength="120" required value={shown?.query ?? data.query} /></label>
      Fewer words find more. Add the year for an old bottle.
    </p>
    <button class="main" disabled={busy}>{busy ? 'Searching, up to half a minute…' : 'Search prices'}</button>
  </form>

  <div role="status">
    {#if shown}
      <p tabindex="-1" {@attach focusOn(shown)}>
        {shown.listings.length ? `${shown.listings.length} found. Pick the one that matches your bottle.` : 'Nothing found.'}
        {#if shown.failed.length}
          <strong>No answer from {shown.failed.join(' and ')}</strong>, so there may be more.
        {/if}
      </p>
    {/if}
  </div>

  {#each groups as { title, hint, listings } (title)}
    {#if listings.length}
      <h2>{title}</h2>
      <p class="quiet">{hint}</p>
      <ul role="list">
        {#each listings as { title, url, amount, currency, bottles, bids, source, kind }, i (i)}
          <li class="card">
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
            <a class="alone" href={url} target="_blank" rel="noopener noreferrer">{title}</a>
            <span class="quiet">{source}{bids === null ? '' : `, auction with ${bids} ${bids === 1 ? 'bid' : 'bids'}`}</span>
            <form method="POST" action="?/use" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
              <strong>{money(amount, currency)}</strong>
              <label>for <input name="bottles" inputmode="numeric" value={bottles} aria-label="Number of bottles" /> {bottles === 1 ? 'bottle' : 'bottles'}</label>
              {#each Object.entries({ amount, currency, source, url, kind }) as [name, value] (name)}
                <input type="hidden" {name} {value} />
              {/each}
              <button aria-label="Use this price: {title}">Use this</button>
            </form>
          </li>
        {/each}
      </ul>
    {/if}
  {/each}

  <section class="card">
    <h2>Or type it in</h2>
    <p>
      For what you saw elsewhere, such as
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
      <a href={links.catawiki} target="_blank" rel="noopener noreferrer">Catawiki</a>.
    </p>
    <form method="POST" action="?/own" {@attach enhance()}>
      <p>
        <label>Value of one bottle, in € <input name="euros" inputmode="decimal" value={data.bottle.worth?.euros ?? ''} /></label>
        Empty takes the value away.
      </p>
      <button>Save the value</button>
    </form>
  </section>
</div>

<style>
  ul {
    padding: 0;
    list-style: none;
  }
  li.card {
    margin-bottom: 0.75rem;
    padding: 0.4rem 1rem 0.8rem;
  }
  li > a {
    padding-bottom: 0.5rem;
    font-weight: 600;
  }
  li > span {
    display: block;
    font-size: 0.95rem;
  }
  li form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    margin-top: 0.5rem;
  }
  li strong {
    font: 800 1.25rem var(--slab);
  }
  li label {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin: 0;
    font-weight: 400;
  }
  li input {
    width: 3.5rem;
    text-align: center;
  }
  li button {
    margin-left: auto;
  }
</style>
