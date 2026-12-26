<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import DrunkList from '#lib/components/DrunkList.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Drunk · Cellar Dweller</title>
</svelte:head>

<div class="narrow">
  <h1>Drunk</h1>
  {#if data.drunk.length}
    <DrunkList drunk={data.drunk} named />
  {:else}
    <p>Nothing yet. Tap <strong>Drank one</strong> when you open a bottle, and it shows up here with your rating.</p>
  {/if}
</div>
