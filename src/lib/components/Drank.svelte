<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { enhance } from '$app/forms'
  import { focusOn } from '#lib/focusOn.ts'
  import type { DrinkResult } from '#lib/server/drinkForm.ts'

  let { result }: { result: DrinkResult | null | undefined } = $props()
</script>

<div role="status">
  {#if result}
    <div class="notice" tabindex="-1" {@attach focusOn(result)}>
      <p><strong>{result.message}</strong></p>
      {#if result.drunk}
        <form method="POST" action="?/rate" {@attach enhance()}>
          <input type="hidden" name="drunk" value={result.drunk} />
          <fieldset>
            <legend>How was it? If you like</legend>
            {#each [1, 2, 3, 4, 5] as rating (rating)}
              <label><input type="radio" name="rating" value={rating} /><span>{rating}</span></label>
            {/each}
          </fieldset>
          <p><label>Note <input name="note" maxlength="500" /></label></p>
          <div class="row">
            <button class="main">Save</button>
            <button formaction="?/undo">Undo, put it back</button>
          </div>
        </form>
      {/if}
    </div>
  {/if}
</div>

<style>
  form p {
    color: inherit;
  }
  form label {
    color: inherit;
  }
  fieldset {
    display: flex;
    gap: 0.5rem;
    padding: 0;
    border: 0;
  }
  fieldset label {
    position: relative;
    margin: 0;
  }
  [type='radio'] {
    position: absolute;
    inset: 0;
    min-height: 0;
    opacity: 0;
    cursor: pointer;
  }
  span {
    display: grid;
    place-content: center;
    width: 2.9rem;
    height: 2.9rem;
    border: 2px solid var(--on-amber);
    border-radius: 50%;
    font: 700 1.1rem var(--slab);
  }
  :checked + span {
    background: var(--on-amber);
    color: var(--amber);
  }
  :focus-visible + span {
    outline: 3px solid var(--on-amber);
    outline-offset: 3px;
  }
</style>
