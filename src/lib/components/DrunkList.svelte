<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import { longDate } from '#lib/cellar/dates.ts'
  import type { listDrunk } from '#lib/server/bottles.ts'

  let { drunk, named = false }: { drunk: ReturnType<typeof listDrunk>; named?: boolean } = $props()
</script>

<ul role="list">
  {#each drunk as { id, bottleId, name, brewery, bottledYear, date, rating, note } (id)}
    <li>
      <div>
        {#if named}
          <a href={resolve('/bottles/[id]', { id: String(bottleId) })}>{name}</a>
          <span class="quiet">{[brewery, bottledYear].filter(Boolean).join(' · ')}</span>
        {/if}
        <span>{longDate(date)}</span>
        {#if note}<span class="note">{note}</span>{/if}
      </div>
      {#if rating}<span class="rating"><span aria-hidden="true">{rating}/5</span><span class="hidden">{rating} out of 5</span></span>{/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    padding: 0;
    list-style: none;
  }
  li {
    position: relative;
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.8rem 0;
    border-bottom: 1px solid var(--line);
  }
  div > * {
    display: block;
  }
  a {
    color: inherit;
    font: 700 1.15rem/1.3 var(--slab);
  }
  /* The whole row opens the bottle, not only the name. */
  a::after {
    position: absolute;
    inset: 0;
    content: '';
  }
  .note {
    font-style: italic;
  }
  .rating {
    font: 800 1.4rem var(--slab);
    white-space: nowrap;
  }
  .hidden {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }
</style>
