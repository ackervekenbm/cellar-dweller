<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { longDate } from '#lib/cellar/dates.ts'
  import type { Worth } from '#lib/server/bottles.ts'
  import { euros, money } from '#lib/show.ts'

  let { worth }: { worth: Worth } = $props()

  const KINDS = { sold: 'Sold for', 'for sale': 'Asking price or bid so far:', shop: 'In the shop for', own: '' }
</script>

<p><strong class="amount">{euros(worth.euros)}</strong> a bottle</p>
<p class="quiet">
  {#if worth.source}
    {KINDS[worth.kind]}
    {money(worth.amount, worth.currency)}{worth.bottles > 1 ? ` for ${worth.bottles} bottles` : ''} at
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
    <a href={worth.url} target="_blank" rel="noopener noreferrer">{worth.source}</a>, without shipping. Checked on
    {longDate(worth.on)}.
  {:else}
    Typed in by you on {longDate(worth.on)}.
  {/if}
</p>

<style>
  .amount {
    font: 800 1.8rem var(--slab);
  }
</style>
