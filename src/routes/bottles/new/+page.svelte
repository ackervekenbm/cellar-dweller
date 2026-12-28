<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import BottleForm from '#lib/components/BottleForm.svelte'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
</script>

<svelte:head>
  <title>Add a bottle · Cellar Dweller</title>
</svelte:head>

<div class="narrow">
  <h1>Add a bottle</h1>
  <BottleForm values={form?.values ?? data.values} errors={form?.errors} button="Put it in the cellar" adding sendKey={form?.key ?? data.key} />
</div>
