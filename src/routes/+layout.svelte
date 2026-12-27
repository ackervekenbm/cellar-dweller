<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { afterNavigate } from '$app/navigation'
  import { asset, resolve } from '$app/paths'
  import { page } from '$app/state'
  import { onOrigin } from '#lib/address.ts'
  import type { LayoutProps } from './$types'
  import '../app.css'

  let { data, children }: LayoutProps = $props()

  // Only the browser knows which address was opened: behind a proxy the server may not.
  let elsewhere = $state<string | null>(null)
  afterNavigate(() => {
    elsewhere = onOrigin(data.origin, location)
  })

  const current = (...starts: string[]) =>
    starts.some((start) => page.route.id === start || page.route.id?.startsWith(`${start}/`)) ? 'page' : undefined
</script>

<header>
  <a class="brand" href={resolve('/')}>
    <img src={asset('favicon.svg')} alt="" width="40" height="40" />
    Cellar Dweller
  </a>
  <nav>
    <a href={resolve('/')} aria-current={page.route.id === '/' ? 'page' : undefined}>Drink next</a>
    <a href={resolve('/bottles')} aria-current={current('/bottles')}>Bottles</a>
    <a href={resolve('/drunk')} aria-current={current('/drunk')}>Drunk</a>
  </nav>
  <a class="gear" href={resolve('/settings')} aria-label="Settings" aria-current={current('/settings')}>
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke-width="3.6" stroke-dasharray="3.7 3.37" />
      <circle cx="12" cy="12" r="5.6" stroke-width="4" />
    </svg>
  </a>
</header>

<main>
  {#if elsewhere}
    <p class="notice alert" role="alert">
      You opened Cellar Dweller at a different address, and saving only works at
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another address -->
      <a href={elsewhere}>{data.origin}</a>.
    </p>
  {/if}

  {@render children()}
</main>

<style>
  header,
  main {
    max-width: 68rem;
    margin: 0 auto;
    padding: 0.75rem max(1rem, env(safe-area-inset-right)) 0.75rem max(1rem, env(safe-area-inset-left));
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: calc(0.75rem + var(--top));
    padding-bottom: 0;
  }
  main {
    padding-bottom: calc(var(--bar) + env(safe-area-inset-bottom) + 1.5rem);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
    color: inherit;
    font: 800 1.2rem var(--slab);
    text-decoration: none;
  }
  .gear {
    display: grid;
    place-content: center;
    width: 2.75rem;
    height: 2.75rem;
    margin-right: -0.5rem;
    color: var(--quiet);
  }
  .gear[aria-current] {
    color: var(--link);
  }
  .gear svg {
    fill: none;
    stroke: currentColor;
  }

  nav {
    display: flex;
  }
  nav a {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: var(--bar);
    font: 700 1.0625rem/1.4 var(--slab);
    font-size: min(1.0625rem, 7vw); /* large text must not break a word */
    text-decoration: none;
  }
  /* A crown cap, in amber on the current page */
  nav a::before {
    content: '';
    width: 1.35rem;
    height: 1.35rem;
    margin-bottom: 0.15rem;
    border: 3px dotted currentColor;
    border-radius: 50%;
    opacity: 0.6;
  }
  nav a[aria-current]::before {
    border: 3px dotted var(--wood);
    background: var(--amber);
    opacity: 1;
  }

  @media (max-width: 47.99rem) {
    nav {
      position: fixed;
      z-index: 2;
      inset: auto 0 0;
      padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
      background: var(--bar-ground);
    }
    nav a {
      color: var(--on-bar);
    }
    nav a[aria-current] {
      color: var(--amber);
    }
    nav a:focus-visible {
      outline-color: var(--amber);
      outline-offset: -5px;
    }
  }

  @media (min-width: 48rem) {
    nav {
      margin-left: auto;
    }
    nav a {
      min-width: 7rem;
      color: inherit;
    }
    main {
      padding-bottom: 1.5rem;
    }
  }

  /* Forced colours drop every background: the current page needs one of the system's own. */
  @media (forced-colors: active) {
    nav {
      border-top: 1px solid CanvasText;
    }
    nav a[aria-current]::before {
      background: Highlight;
    }
  }
</style>
