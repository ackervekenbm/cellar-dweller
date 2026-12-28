<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'

  interface Props {
    bottle: { id: number; name: string; style: string; sizeMl: number | null }
    photo: number | null // its version; null: no photo, so a drawing
    large?: boolean
  }
  let { bottle, photo, large = false }: Props = $props()

  // The first match wins. Label, then the ink on it.
  const LABELS: [RegExp, string, string][] = [
    [/kriek|fruit|framboise|red/i, '#c23a4a', '#ffe9dc'],
    [/lambi|gu?euze|sour|wild|brett/i, '#e9c94e', '#3a2c07'],
    [/stout|porter|schwarz/i, '#2b2523', '#f2d7a8'],
    [/quad|dubbel|dark|bruin|brown|scotch|barley|bock/i, '#7c2f2b', '#f6dcb4'],
    [/ipa|india|pale ale|amber/i, '#e2762e', '#2c1504'],
    [/tripel|blond|saison|wit|wheat|weizen/i, '#f3dc9a', '#4a3208'],
    [/pils|lager|helles/i, '#4f8a6a', '#f4fbf2'],
  ]
  let [, label, ink] = $derived(LABELS.find(([style]) => style.test(bottle.style)) ?? [null, '#f1ead8', '#3b3325'])
  let corked = $derived((bottle.sizeMl ?? 330) >= 370)
</script>

{#if photo}
  <img class={{ large }} loading="lazy" src="{resolve('/bottles/[id]/photo', { id: String(bottle.id) })}?v={photo}" alt="Photo of {bottle.name}" />
{:else}
  <svg class={{ large }} viewBox="0 0 60 120" aria-hidden="true">
    {#if corked}
      <path class="cork" d="M25 9q0-5 5-5t5 5l-1 9h-8Z" />
      <path class="glass" d="M25 16h10v14c0 13 12 18 12 34v44q0 6-6 6H19q-6 0-6-6V64c0-16 12-21 12-34Z" />
      <path class="foil" d="M24.5 17h11v12h-11Z" />
    {:else}
      <path class="cap" d="M23.5 26h13l1.5 7H22Z" />
      <path class="glass" d="M25 32h10v13c0 9 9 11 9 23v40q0 6-6 6H22q-6 0-6-6V68c0-12 9-14 9-23Z" />
    {/if}
    <path fill={label} d={corked ? 'M13 72h34v28H13Z' : 'M16 74h28v25H16Z'} />
    <g fill="none" stroke={ink} stroke-width="2.4" stroke-linecap="round"><path d="M22 81h16M25 87h10M27 93h6" /></g>
    <path class="shine" d={corked ? 'M18 66v40' : 'M20.500 69v36'} />
  </svg>
{/if}

<style>
  img,
  svg {
    display: block;
    flex: none;
    width: 3.5rem;
    height: 7rem;
  }
  img {
    border-radius: var(--corner);
    object-fit: cover;
  }
  .large {
    width: 7rem;
    height: 14rem;
  }
  img.large {
    width: 12rem;
    height: 16rem;
  }
  .glass {
    fill: #4a2d14;
  }
  .foil,
  .cap {
    fill: #c9962f;
  }
  .cork {
    fill: #c79a68;
  }
  .shine {
    fill: none;
    stroke: #ffffff59;
    stroke-width: 2.5;
    stroke-linecap: round;
  }
  @media (prefers-color-scheme: dark) {
    .glass {
      fill: #a0672f;
    }
  }
</style>
