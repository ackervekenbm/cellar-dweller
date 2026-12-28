<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { resolve } from '$app/paths'
  import { askAboutBeer, readAnswer } from '#lib/cellar/paste.ts'
  import type { Beer } from '#lib/server/beers.ts'

  export interface Known extends Partial<Omit<Beer, 'name'>> {
    name: string
    sizeMl?: number | null
    barcode?: string
  }
  let { name, onfound }: { name: () => string; onfound: (beer: Known, from: 'scan' | 'paste') => void } = $props()

  let busy = $state(false)
  let message = $state('')
  let own = $state<{ id: number; count: number } | null>(null)
  let scanner: HTMLInputElement
  let question = $state('')
  let reply = $state('')
  let pasted = $state('')
  let copied = $state(false)

  async function scan() {
    const photo = scanner.files?.[0]
    if (!photo) return
    busy = true
    own = null
    message = 'Reading the barcode…'
    try {
      const { readBarcode } = await import('#lib/readBarcode.ts')
      const code = await readBarcode(photo)
      if (code) await lookUp(code)
      else message = 'No barcode found in that photo. Try again closer by, with good light, or type the name below.'
    } catch {
      message = 'That did not work. Type the name below, or try again.'
    } finally {
      busy = false
      scanner.value = '' // or the same photo could not be chosen again
    }
  }

  async function lookUp(code: string) {
    message = 'Looking it up…'
    const response = await fetch(`${resolve('/lookup/barcode')}?code=${encodeURIComponent(code)}`)
    if (!response.ok) throw new Error(String(response.status))
    const answer = await response.json()
    onfound({ ...answer.found, name: answer.found?.name ?? '', barcode: code }, 'scan')
    own = answer.own ?? null
    const silent = answer.failed.length ? ` (${answer.failed.join(' and ')} did not answer)` : ''
    message = answer.found
      ? `Found ${answer.found.name}, from ${answer.found.source}. Check it below.`
      : `Nobody knows barcode ${code}${silent}. Type the name below; next time Cellar Dweller knows it.`
  }

  async function copy() {
    await navigator.clipboard.writeText(question)
    copied = true
  }

  function use() {
    const beer = readAnswer(reply)
    pasted = beer ? `Filled in ${beer.name}. Check it below.` : "Couldn't find the answer in this text. Copy the AI's whole reply."
    if (beer) onfound(beer, 'paste')
  }
</script>

<div class="scan">
  <label class={['button', 'main', { busy }]}>
    <input bind:this={scanner} type="file" accept="image/*" capture="environment" disabled={busy} onchange={scan} />
    Scan the barcode
  </label>
  <span class="quiet">Take a sharp photo of it</span>
</div>
<div role="status">
  {#if message}
    <p class="notice">
      {message}
      {#if own}
        <a href={resolve('/bottles/[id]', { id: String(own.id) })}>
          {own.count ? `You have ${own.count} already` : 'You had it before'}
        </a>
      {/if}
    </p>
  {/if}
</div>

<details class="card" ontoggle={() => (question = askAboutBeer(name()))}>
  <summary>Can't find it? Ask an AI chat</summary>
  <ol>
    <li>
      <p>Copy this question into any AI chat that can search the web. You can add a photo of the label there.</p>
      <textarea readonly rows="6" aria-label="Question for the AI chat" value={question} onfocus={(e) => e.currentTarget.select()}></textarea>
      <!-- Browsers allow it only over HTTPS and on localhost; elsewhere, select the text. -->
      {#if navigator.clipboard}<button type="button" onclick={copy}>{copied ? 'Copied' : 'Copy the question'}</button>{/if}
    </li>
    <li>
      <label>Paste its reply <textarea rows="4" bind:value={reply}></textarea></label>
      <button type="button" onclick={use} disabled={!reply.trim()}>Fill in the form</button>
      <div role="status">{#if pasted}<p>{pasted}</p>{/if}</div>
    </li>
  </ol>
</details>

<style>
  .scan {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    margin-bottom: 1rem;
  }
  .scan label {
    position: relative;
    margin: 0;
  }
  .scan input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
  .scan label:focus-within {
    outline: 3px solid var(--link);
    outline-offset: 3px;
  }
  .busy {
    opacity: 0.6;
  }
  ol {
    padding-left: 1.25rem;
  }
  li {
    margin-bottom: 1.25rem;
  }
  li button {
    margin-top: 0.6rem;
  }
</style>
