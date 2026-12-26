// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { listDrunk } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = () => ({ drunk: listDrunk(getDb()) })
