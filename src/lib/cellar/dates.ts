// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

/** The date in time zone `tz`, as YYYY-MM-DD. */
export function today(tz: string, now = new Date()): string {
  // en-CA writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** `date` (YYYY-MM-DD) plus `n` days. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`) // counted in UTC, which has no summer time
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** The same day `n` years later; 29 February becomes 28 February. */
export function addYears(date: string, n: number): string {
  const year = String(Number(date.slice(0, 4)) + n).padStart(4, '0')
  const same = `${year}${date.slice(4)}`
  return isDate(same) ? same : `${year}-02-28`
}

/** Whether this is a day that exists, as YYYY-MM-DD. */
export function isDate(text: string): boolean {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00Z`) : null
  return !!day && !isNaN(+day) && day.toISOString().startsWith(text)
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' })
  return (date: string) => formatter.format(new Date(date))
}
/** 26 December 2026 */
export const longDate = format({ day: 'numeric', month: 'long', year: 'numeric' })
/** December 2026 */
export const monthYear = format({ month: 'long', year: 'numeric' })
