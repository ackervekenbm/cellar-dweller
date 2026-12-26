<!-- Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
     SPDX-License-Identifier: AGPL-3.0-or-later -->

<script lang="ts">
  import { enhance } from '$app/forms'
  import { page } from '$app/state'

  let { bottle, main = false }: { bottle: { id: number; name: string; count: number }; main?: boolean } = $props()
</script>

<!-- The search and order on the page stay as they are. -->
<form method="POST" action="?/drink{page.url.search.replace('?', '&')}" {@attach enhance()}>
  <input type="hidden" name="id" value={bottle.id} />
  <input type="hidden" name="seen" value={bottle.count} />
  <button class={{ main }} aria-label="Drank one: {bottle.name}">Drank one</button>
</form>
