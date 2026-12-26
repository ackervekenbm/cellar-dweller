// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

const AGENT = 'CellarDweller/0.1' // honest about what it is, and nothing about who runs it

/** A page or answer from another site. Throws when it does not come or is not a success. */
export async function get(url: string, fetchFn: typeof fetch, seconds: number): Promise<Response> {
  const response = await fetchFn(url, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(seconds * 1000) })
  if (!response.ok) throw new Error(`${new URL(url).hostname} answered ${response.status}`)
  return response
}
