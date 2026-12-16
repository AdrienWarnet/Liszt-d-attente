import { labels } from '../labels'
import {
  addDays,
  formatDayMonth,
  formatDayShort,
  formatDayTitle,
  formatWeekdayShort,
  parseDay,
  toDay,
  weekStart,
} from './dates'
import type { Day } from './types'

// Lot 27 : périodes du Bilan (semaine, mois, trimestre, année, dates libres, toute la vie
// d'un projet) et découpage en colonnes (jours, semaines ou mois). Fonctions pures.

export type PeriodKind = 'week' | 'month' | 'quarter' | 'year' | 'custom' | 'all'
/** Périodes qu'on fait défiler avec ‹ ›. */
export type SlidingKind = 'week' | 'month' | 'quarter' | 'year'
export type Granularity = 'day' | 'week' | 'month'

export interface Period {
  kind: PeriodKind
  start: Day
  end: Day
}

export interface PeriodColumn {
  start: Day
  end: Day
  /** Étiquette sous la colonne du graphique (peut être vide quand il y a beaucoup de colonnes). */
  label: string
  /** Étiquette d'une ligne (bilan d'un projet), ex. « lun. 7 », « 7–13 déc. », « janv. ». */
  rowLabel: string
  /** Libellé complet, ex. « Du 7 déc. au 13 déc. ». */
  full: string
}

export const isSliding = (kind: PeriodKind): kind is SlidingKind =>
  kind === 'week' || kind === 'month' || kind === 'quarter' || kind === 'year'

const monthStart = (y: number, m: number) => toDay(new Date(y, m, 1))
const monthEnd = (y: number, m: number) => toDay(new Date(y, m + 1, 0))

/** Période glissante contenant `anchor`. */
export function slidingPeriod(kind: SlidingKind, anchor: Day): Period {
  const d = parseDay(anchor)
  const y = d.getFullYear()
  const m = d.getMonth()
  if (kind === 'week') {
    const start = weekStart(anchor)
    return { kind, start, end: addDays(start, 6) }
  }
  if (kind === 'month') return { kind, start: monthStart(y, m), end: monthEnd(y, m) }
  if (kind === 'quarter') {
    const q = Math.floor(m / 3) * 3
    return { kind, start: monthStart(y, q), end: monthEnd(y, q + 2) }
  }
  return { kind, start: monthStart(y, 0), end: monthEnd(y, 11) }
}

/** Période précédente (`-1`) ou suivante (`1`). */
export function movePeriod(period: Period, delta: number): Period {
  if (!isSliding(period.kind)) return period
  const d = parseDay(period.start)
  if (period.kind === 'week') return slidingPeriod('week', addDays(period.start, 7 * delta))
  const months = { month: 1, quarter: 3, year: 12 }[period.kind]
  return slidingPeriod(
    period.kind,
    toDay(new Date(d.getFullYear(), d.getMonth() + months * delta, 1)),
  )
}

/** Dates libres, dans l'ordre même si on les a saisies à l'envers. */
export function customPeriod(from: Day, to: Day): Period {
  return from <= to
    ? { kind: 'custom', start: from, end: to }
    : { kind: 'custom', start: to, end: from }
}

export const dayCount = (p: { start: Day; end: Day }) =>
  Math.round((parseDay(p.end).getTime() - parseDay(p.start).getTime()) / 86_400_000) + 1

/** Une colonne par jour (semaine), par semaine (mois, trimestre) ou par mois (année) ; dates libres et toute la vie d'un projet selon la longueur. */
export function defaultGranularity(period: Period): Granularity {
  if (period.kind === 'week') return 'day'
  if (period.kind === 'month' || period.kind === 'quarter') return 'week'
  if (period.kind === 'year') return 'month'
  const n = dayCount(period)
  return n <= 31 ? 'day' : n <= 190 ? 'week' : 'month'
}

/**
 * Lot 31 (idée d'Adele) : barres au choix selon la période. Mois : par semaine ou par jour ;
 * trimestre : par semaine ou par mois ; dates libres : par jour (jusqu'à 2 mois), par semaine
 * (dès 8 jours), par mois (dès 45 jours). Vide = pas de choix (semaine, année).
 */
export function granularityChoices(period: Period): Granularity[] {
  if (period.kind === 'month') return ['week', 'day']
  if (period.kind === 'quarter') return ['week', 'month']
  if (period.kind !== 'custom') return []
  const n = dayCount(period)
  const choices: Granularity[] = []
  if (n <= 62) choices.push('day')
  if (n >= 8) choices.push('week')
  if (n >= 45) choices.push('month')
  return choices.length > 1 ? choices : []
}

const monthLong = new Intl.DateTimeFormat('fr-FR', { month: 'long' })
const monthShort = new Intl.DateTimeFormat('fr-FR', { month: 'short' })
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const dayOfMonth = (day: Day) => Number(day.slice(8))
const SPARSE_DAYS = new Set([1, 5, 10, 15, 20, 25, 30])

/**
 * Lot 36 (retour d'Adele) : jours couverts par le Bilan. Mois et trimestre « par semaine » :
 * semaines entières (lundi → dimanche), chacune rangée dans le mois qui contient son jeudi,
 * comme les objectifs par semaine ; ex. décembre 2026 = du 30 nov. au 3 janv. Sinon (et
 * « par jour », « par mois ») : la période elle-même.
 */
export function reportRange(period: Period, granularity: Granularity): Period {
  if (granularity !== 'week' || (period.kind !== 'month' && period.kind !== 'quarter'))
    return period
  const firstWeek = weekStart(period.start)
  const start = addDays(firstWeek, 3) < period.start ? addDays(firstWeek, 7) : firstWeek
  const lastWeek = weekStart(period.end)
  const end = addDays(lastWeek, 3) > period.end ? addDays(lastWeek, -1) : addDays(lastWeek, 6)
  return { ...period, start, end }
}

/** Colonnes de la période, coupées à ses bornes (une semaine à cheval sur deux mois est raccourcie). */
export function periodColumns(period: Period, granularity: Granularity): PeriodColumn[] {
  const cols: PeriodColumn[] = []
  if (granularity === 'day') {
    const sparse = dayCount(period) > 14
    for (let d = period.start; d <= period.end; d = addDays(d, 1)) {
      cols.push({
        start: d,
        end: d,
        label:
          period.kind === 'week'
            ? formatWeekdayShort(d)
            : !sparse || SPARSE_DAYS.has(dayOfMonth(d))
              ? String(dayOfMonth(d))
              : '',
        rowLabel: formatDayShort(d),
        full: formatDayTitle(d),
      })
    }
    return cols
  }
  if (granularity === 'week') {
    // Hors « Mois » (trimestre, dates libres), un numéro de jour seul ne dit rien (retour
    // d'Adele) : on écrit le mois sous la première semaine de chaque mois (celle dont le
    // jeudi tombe dans ce mois), les autres colonnes restent sans étiquette.
    let lastMonth = ''
    for (let d = period.start; d <= period.end;) {
      let end = addDays(weekStart(d), 6)
      if (end > period.end) end = period.end
      const sameMonth = d.slice(0, 7) === end.slice(0, 7)
      cols.push({
        start: d,
        end,
        label:
          period.kind === 'month'
            ? end !== d
              ? `${dayOfMonth(d)}–${dayOfMonth(end)}`
              : String(dayOfMonth(d))
            : monthLabel(d, end),
        rowLabel:
          end === d
            ? formatDayMonth(d)
            : sameMonth
              ? `${dayOfMonth(d)}–${formatDayMonth(end)}`
              : `${formatDayMonth(d)}–${formatDayMonth(end)}`,
        full: labels.report.range(formatDayMonth(d), formatDayMonth(end)),
      })
      d = addDays(end, 1)
    }
    return cols

    function monthLabel(start: Day, end: Day): string {
      const thursday = addDays(weekStart(start), 3)
      const ref = thursday < start ? start : thursday > end ? end : thursday
      const month = ref.slice(0, 7)
      if (month === lastMonth) return ''
      lastMonth = month
      return monthShort.format(parseDay(ref))
    }
  }
  for (let d = period.start; d <= period.end;) {
    const date = parseDay(d)
    let end = monthEnd(date.getFullYear(), date.getMonth())
    if (end > period.end) end = period.end
    cols.push({
      start: d,
      end,
      label: monthLong.format(date).charAt(0).toUpperCase(),
      rowLabel: monthShort.format(date),
      full: `${capitalize(monthLong.format(date))} ${date.getFullYear()}`,
    })
    d = addDays(end, 1)
  }
  // Lot 31 : peu de mois (trimestre par mois), place pour « oct. » plutôt que l'initiale.
  return cols.length <= 6 ? cols.map((c) => ({ ...c, label: c.rowLabel })) : cols
}

/** Titre de la période, ex. « Semaine du 7 déc. », « Décembre 2026 », « 4e trimestre 2026 ». */
export function periodTitle(period: Period): string {
  const d = parseDay(period.start)
  const words = labels.report.periods
  switch (period.kind) {
    case 'week':
      return `${labels.weekOf} ${formatDayMonth(period.start)}`
    case 'month':
      return `${capitalize(monthLong.format(d))} ${d.getFullYear()}`
    case 'quarter':
      return words.quarterTitle(Math.floor(d.getMonth() / 3) + 1, d.getFullYear())
    case 'year':
      return String(d.getFullYear())
    case 'all':
      return words.allTitle
    case 'custom':
      return labels.report.range(formatDayMonth(period.start), formatDayMonth(period.end))
  }
}

/** Jours de la période, dans l'ordre. */
export function periodDays(period: { start: Day; end: Day }): Day[] {
  const days: Day[] = []
  for (let d = period.start; d <= period.end; d = addDays(d, 1)) days.push(d)
  return days
}
