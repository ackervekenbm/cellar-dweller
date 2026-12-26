// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { json } from '@sveltejs/kit'
import { searchBeers } from '#lib/server/beers.ts'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = ({ url }) => json(searchBeers((url.searchParams.get('q') ?? '').slice(0, 120)))
