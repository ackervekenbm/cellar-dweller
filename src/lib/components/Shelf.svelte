<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import BottleArt from '#lib/components/BottleArt.svelte'
  import DrinkButton from '#lib/components/DrinkButton.svelte'
  import type { Bottle } from '#lib/server/bottles.ts'
  import { advice, euros, facts } from '#lib/show.ts'

  let { bottles }: { bottles: (Bottle & { photo: number | null })[] } = $props()
</script>

<ul role="list">
  {#each bottles as bottle (bottle.id)}
    <li>
      <div class="bottle">
        <BottleArt {bottle} photo={bottle.photo} />
        <div class="about">
          <a href={resolve('/bottles/[id]', { id: String(bottle.id) })}>{bottle.name}</a>
          {#if bottle.brewery}<span class="quiet">{bottle.brewery}</span>{/if}
          <span>{facts(bottle)}</span>
          {#if bottle.count}<span><span class={['tag', bottle.when]}>{advice(bottle)}</span></span>{/if}
          {#if bottle.count && bottle.special}
            <span class="look"><strong>{euros(bottle.worth!.euros)}</strong>: worth a look before you open it</span>
          {/if}
        </div>
      </div>
      {#if bottle.count}<DrinkButton {bottle} />{:else}<div class="none"></div>{/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr));
    gap: 1.25rem 1.5rem;
    padding: 0;
    list-style: none;
  }
  /* The bottles stand on a plank. */
  li {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 0.9rem 0.9rem 0;
    border-radius: var(--corner) var(--corner) 0 0;
    background: var(--card);
    box-shadow: 0 3px 6px var(--shadow);
  }
  li > :global(form),
  .none {
    margin: 0 -0.9rem;
    padding: 0.3rem 0.5rem;
    border-top: 5px solid var(--wood-dark);
    background: var(--wood);
    text-align: right;
  }
  .none {
    min-height: 3.9rem; /* as high as the plank with a button */
  }
  li > :global(form :focus-visible) {
    outline-color: #fff;
  }
  .bottle {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 0.9rem;
    margin-bottom: -0.6rem;
  }
  .about {
    display: grid;
    gap: 0.2rem;
    min-width: 0;
    align-self: center;
    padding-bottom: 0.7rem;
  }
  .about > span {
    font-size: 0.98rem;
  }
  a {
    color: inherit;
    font: 700 1.25rem/1.25 var(--slab);
    text-decoration-color: var(--line);
  }
  /* The whole bottle opens its page, not only the name. */
  a::after {
    position: absolute;
    inset: 0;
    content: '';
  }
  .look {
    padding-left: 0.6rem;
    border-left: 4px solid var(--amber);
  }
</style>
