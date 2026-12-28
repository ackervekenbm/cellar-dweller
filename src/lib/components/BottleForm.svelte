<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { onMount } from 'svelte'
  import { resolve } from '$app/paths'
  import { allFilled, FILLED, filledIn, fillIn, type Facts } from '#lib/cellar/fill.ts'
  import FindBeer, { type Known } from '#lib/components/FindBeer.svelte'
  import PhotoInput from '#lib/components/PhotoInput.svelte'
  import SaveForm from '#lib/components/SaveForm.svelte'
  import { focusOn } from '#lib/focusOn.ts'
  import type { Beer } from '#lib/server/beers.ts'
  import type { BottleValues } from '#lib/server/bottles.ts'

  interface Props {
    values: BottleValues
    errors?: string[]
    button: string
    adding?: boolean
    sendKey?: string // the same when the add form is sent again
    seen?: string // the count the edit form opened with
  }
  let { values, errors, button, adding = false, sendKey, seen }: Props = $props()

  let form = $state<HTMLFormElement>()
  const field = (name: keyof BottleValues) => form!.elements.namedItem(name) as HTMLInputElement
  // Only useful with JavaScript, so only shown then.
  let mounted = $state(false)
  onMount(() => {
    mounted = true
    return () => clearTimeout(timer) // no suggestions for a form that is gone
  })

  // What each way of finding a beer filled in last: only that makes room for its next find.
  let last: Partial<Record<'scan' | 'paste' | 'pick', Facts>> = {}
  function fill(beer: Known, from: keyof typeof last) {
    const known = { ...beer, sizeCl: beer.sizeMl && beer.sizeMl / 10 }
    const found: Facts = Object.fromEntries(FILLED.map((name) => [name, String(known[name] || '')]))
    const now: Facts = Object.fromEntries(FILLED.map((name) => [name, field(name).value]))
    if (from === 'pick') {
      // Style and strength from the label or the barcode are better than these; from an earlier pick they are not.
      for (const name of ['style', 'abv'] as const) if (now[name] && now[name] !== last.pick?.[name]) found[name] = ''
    }
    // Another barcode is another bottle: nothing that was found for the first one stays.
    if (from === 'scan' && now.barcode && now.barcode !== found.barcode) last = { scan: allFilled(now, Object.values(last)) }
    // The same barcode again: what is there is still right, also when nobody answers this time.
    const again = !!found.barcode && found.barcode === now.barcode
    const after = fillIn(now, found, again ? {} : last[from])
    for (const name of FILLED) field(name).value = after[name]!
    last[from] = filledIn(now, after, last[from])
    if (beer.name) {
      field('untappd').value = String(beer.untappd ?? '')
      if (!beer.untappd) suggest()
      else suggestions = []
    } else if (!field('name').value) {
      field('untappd').value = ''
      clearTimeout(timer)
      asked++
      suggestions = [] // they were for the name that is gone
    }
  }

  let suggestions = $state.raw<Beer[]>([])
  let timer: ReturnType<typeof setTimeout> | undefined
  let asked = 0
  function typed() {
    field('untappd').value = '' // it was the number of another name
    clearTimeout(timer)
    timer = setTimeout(suggest, 200)
  }
  async function suggest() {
    const mine = ++asked
    const response = await fetch(`${resolve('/lookup/beers')}?q=${encodeURIComponent(field('name').value)}`).catch(() => null)
    const beers = response?.ok ? ((await response.json()) as Beer[]) : []
    if (mine === asked) suggestions = beers // or a slow answer would replace a newer one
  }
  function pick(beer: Beer) {
    asked++
    suggestions = []
    fill(beer, 'pick')
    field('name').focus()
  }
</script>

{#if errors}
  <div class="notice alert" tabindex="-1" {@attach focusOn(errors)}>
    <p role="alert">Not saved yet. Change this and try again:</p>
    <ul>
      {#each errors as message (message)}
        <li>{message}</li>
      {/each}
    </ul>
  </div>
{/if}

{#if adding && mounted}
  <FindBeer name={() => field('name').value} onfound={fill} />
{/if}

<SaveForm enctype="multipart/form-data" bind:element={form}>
  {#if sendKey}
    <input type="hidden" name="key" value={sendKey} />
  {/if}
  {#if seen !== undefined}<input type="hidden" name="seen" value={seen} />{/if}
  <input type="hidden" name="untappd" value={values.untappd} />
  <p>
    <label>
      Name of the beer
      <input name="name" maxlength="120" required autocomplete="off" value={values.name} oninput={typed} />
    </label>
  </p>
  <div role="status">
    {#if suggestions.length}
      <p>Is it one of these? Tap it to fill in the rest.</p>
    {/if}
  </div>
  {#if suggestions.length}
    <ul class="suggestions" role="list">
      {#each suggestions as beer, i (i)}
        <li>
          <button type="button" onclick={() => pick(beer)}>
            <strong>{beer.name}</strong>
            <span>{[beer.brewery, beer.style, beer.abv && `${beer.abv}%`].filter(Boolean).join(' · ')}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="pair">
    <p><label>Number of bottles <input name="count" inputmode="numeric" required value={values.count} /></label></p>
    <p><label>Place <input name="place" maxlength="60" placeholder="Rack A" value={values.place} /></label></p>
  </div>
  <p>
    <label>Best before, as on the label <input name="bestBefore" type="date" value={values.bestBefore} /></label>
    Only a month on it? Take the last day of that month.
  </p>
  <PhotoInput label={values.name && !adding ? 'New photo of the label, if you like' : 'Photo of the label, if you like'} />

  <fieldset>
    <legend>About the beer</legend>
    <p><label>Brewery <input name="brewery" maxlength="120" value={values.brewery} /></label></p>
    <p><label>Style <input name="style" maxlength="80" placeholder="gueuze, tripel…" value={values.style} /></label></p>
    <div class="pair">
      <p><label>Alcohol, in % <input name="abv" inputmode="decimal" value={values.abv} /></label></p>
      <p><label>Size, in cl <input name="sizeCl" inputmode="decimal" value={values.sizeCl} /></label></p>
      <p><label>Year of bottling <input name="bottledYear" inputmode="numeric" value={values.bottledYear} /></label></p>
      <p><label>You paid, in € each <input name="paid" inputmode="decimal" value={values.paid} /></label></p>
    </div>
    <p><label>Barcode <input name="barcode" inputmode="numeric" maxlength="14" value={values.barcode} /></label></p>
  </fieldset>

  <fieldset>
    <legend>When to drink it</legend>
    <p>
      <label>
        Can it age?
        <select name="canAge" value={values.canAge}>
          <option value="">Decide from its style and strength</option>
          <option value="yes">Yes, it can age</option>
          <option value="no">No, drink it fresh</option>
        </select>
      </label>
      A beer that can age gets three years on top of its date.
    </p>
    <p>
      <label>Or choose the date to drink it by <input name="drinkBy" type="date" value={values.drinkBy} /></label>
      Leave it empty to follow the label.
    </p>
  </fieldset>
  <p><button class="main">{button}</button></p>
</SaveForm>

<style>
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: end;
    gap: 0 1rem;
  }
  .suggestions {
    display: grid;
    gap: 0.4rem;
    padding: 0;
    list-style: none;
  }
  .suggestions button {
    width: 100%;
    padding: 0.5rem 0.8rem;
    text-align: left;
  }
  .suggestions span {
    display: block;
    color: var(--quiet);
    font: 400 0.95rem/1.4 system-ui, sans-serif;
  }
</style>
