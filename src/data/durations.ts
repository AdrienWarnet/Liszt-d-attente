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

/** Durée découpée pour la saisie en deux cases : heures et minutes, en texte. */
export interface DurationParts {
  hours: string
  minutes: string
}

/**
 * Durée → cases « h » et « min » (lot 10), arrondie à la minute comme l'affichage.
 * `null` → deux cases vides ; `0` → « 0 » h « 00 » min.
 */
export function durationToParts(sec: DurationSec | null): DurationParts {
  if (sec === null) return { hours: '', minutes: '' }
  const totalMinutes = Math.round(Math.max(0, sec) / 60)
  return {
    hours: String(Math.floor(totalMinutes / 60)),
    minutes: String(totalMinutes % 60).padStart(2, '0'),
  }
}

/**
 * Cases « h » et « min » → secondes. Deux cases vides → `null` (non saisi) ;
 * une case vide compte 0. Les minutes peuvent dépasser 59 : « 90 » min = 1:30.
 * Tout caractère autre qu'un chiffre est ignoré.
 */
export function durationFromParts({ hours, minutes }: DurationParts): DurationSec | null {
  const h = hours.replace(/\D/g, '')
  const m = minutes.replace(/\D/g, '')
  if (h === '' && m === '') return null
  return (Number(h || 0) * 60 + Number(m || 0)) * 60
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
