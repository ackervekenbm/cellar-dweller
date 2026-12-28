<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { onMount } from 'svelte'
  import { resizeImage } from '#lib/resizeImage.ts'

  let { label }: { label: string } = $props()

  let input: HTMLInputElement
  let problem = $state('')
  onMount(() => {
    // Chosen before this script was ready, so no change event was heard.
    if (input.files?.length) choose()
  })

  let queue = Promise.resolve()
  let pending = 0

  function choose() {
    const photo = input.files?.[0]
    // Holds the form back until the small copy is in the input.
    input.setCustomValidity('Still preparing the photo, one moment.')
    pending++
    queue = queue.then(() => prepare(photo))
  }

  async function prepare(photo?: File) {
    const files = new DataTransfer()
    problem = ''
    try {
      if (photo) files.items.add(await resizeImage(photo))
    } catch {
      problem = 'That file could not be read as a photo. Try another one.'
    }
    if (--pending) return
    input.files = files.files
    input.setCustomValidity('')
  }
</script>

<p>
  <label>
    {label}
    <input bind:this={input} type="file" name="photo" accept="image/*" onchange={choose} />
  </label>
</p>
{#if problem}
  <p class="notice alert" role="alert">{problem}</p>
{/if}
