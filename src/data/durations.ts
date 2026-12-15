import { labels } from '../labels'
import type { DurationSec } from './types'

/**
 * Formate une durée en `h:mm` (ex. `1:05`), précision minute.
 * Arrondi à la minute la plus proche (30 s et plus → minute suivante). `null` → « — ».
 */
export function formatDuration(sec: DurationSec | null): string {
  if (sec === null) return labels.emptyValue
  const totalMinutes = Math.round(Math.abs(sec) / 60)
  const sign = sec < 0 && totalMinutes > 0 ? '-' : ''
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${sign}${hours}:${String(minutes).padStart(2, '0')}`
}

/** Lot 35 (« Liszt de l'année ») : durée en `52h03`, même arrondi que `formatDuration`. */
export function formatDurationHours(sec: DurationSec): string {
  return formatDuration(sec).replace(':', 'h')
}

// Saisie « micro-ondes » (lot 10) : les chiffres entrent par la droite, sans « : »
// (absent du pavé numérique d'Android). 1 → 0:01, 13 → 0:13, 130 → 1:30.

/** Nombre maximal de chiffres saisis (99:59). */
export const MAX_DURATION_DIGITS = 4

/** Durée → chiffres à éditer (`1:30` → « 130 », `0:45` → « 45 », `0` → « 0 », `null` → « »). */
export function durationToDigits(sec: DurationSec | null): string {
  if (sec === null) return ''
  return formatDuration(Math.max(0, sec))
    .replace(':', '')
    .replace(/^0+(?=\d)/, '')
}

/** Chiffres en cours de saisie → affichage `h:mm` (« 13 » → `0:13`, « 90 » → `0:90`). */
export function formatDurationDigits(digits: string): string {
  if (digits === '') return ''
  const padded = digits.padStart(3, '0')
  return `${Number(padded.slice(0, -2))}:${padded.slice(-2)}`
}

/** Chiffres → secondes. « » → `null` (non saisi). Minutes au-delà de 59 reportées : « 90 » = 1:30. */
export function durationFromDigits(digits: string): DurationSec | null {
  if (digits === '') return null
  const padded = digits.padStart(3, '0')
  return (Number(padded.slice(0, -2)) * 60 + Number(padded.slice(-2))) * 60
}

const cleanDigits = (text: string) =>
  text
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_DURATION_DIGITS)

/**
 * Nouveaux chiffres après une frappe dans la case.
 * - `raw` : texte de la case après la frappe (« 0:134 » après avoir tapé 4 sur « 0:13 »).
 * - `typed` : caractères tapés, si le navigateur les donne.
 * - `fresh` : première frappe depuis le focus : ce qui est tapé remplace la valeur.
 * Lettres et zéros de tête ignorés ; 4 chiffres au plus.
 */
export function editDurationDigits(
  digits: string,
  input: { raw: string; deleting: boolean; typed?: string | null },
  fresh: boolean,
): string {
  if (input.deleting) return /\d/.test(input.raw) ? digits.slice(0, -1) : ''
  if (fresh && input.typed) return cleanDigits(input.typed)
  return cleanDigits(input.raw)
}

/** `null` si toutes les valeurs sont `null` (ou liste vide), sinon somme des non-`null`. */
export function sumNullable(values: readonly (number | null)[]): number | null {
  let total: number | null = null
  for (const v of values) {
    if (v !== null) total = (total ?? 0) + v
  }
  return total
}

/** Chrono en cours : `h:mm:ss` (ex. `0:12:34`), secondes tronquées. */
export function formatClock(sec: DurationSec): string {
  const s = Math.max(0, Math.floor(sec))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}
