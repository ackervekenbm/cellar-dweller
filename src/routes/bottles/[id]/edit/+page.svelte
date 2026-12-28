<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import BottleForm from '#lib/components/BottleForm.svelte'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
</script>

<svelte:head>
  <title>Edit {data.name} · Cellar Dweller</title>
</svelte:head>

<div class="narrow">
  <p><a class="alone" href={resolve('/bottles/[id]', { id: String(data.id) })}>Back without saving</a></p>
  <h1>Edit {data.name}</h1>
  <BottleForm values={form?.values ?? data.values} errors={form?.errors} button="Save" seen={form?.seen ?? data.values.count} />
</div>
