import { addDays } from '../../data/dates'
import {
  customPeriod,
  defaultGranularity,
  granularityChoices,
  isSliding,
  slidingPeriod,
  type Granularity,
  type Period,
  type PeriodKind,
} from '../../data/period'
import type { Day } from '../../data/types'

// Lot 27 : période choisie, gardée dans l'adresse de l'écran (retour arrière, lien vers le
// bilan d'un projet sur la même période).

export interface PeriodState {
  kind: PeriodKind
  /** Jour repère des périodes glissantes (semaine, mois, trimestre, année). */
  day: Day
  from: Day
  to: Day
  /** Lot 31 : une barre par jour, semaine ou mois choisie ; `null` = selon la période. */
  granularity: Granularity | null
}

const KINDS: readonly PeriodKind[] = ['week', 'month', 'quarter', 'year', 'custom', 'all']
const isDay = (v: string | null): v is Day => v !== null && /^\d{4}-\d{2}-\d{2}$/.test(v)

export function readPeriodState(
  params: URLSearchParams,
  defaultKind: PeriodKind,
  today: Day,
): PeriodState {
  const p = params.get('p') as PeriodKind | null
  // `?w=` : ancienne adresse du Bilan de la semaine.
  const legacyWeek = params.get('w')
  const kind = p && KINDS.includes(p) ? p : isDay(legacyWeek) ? 'week' : defaultKind
  const d = params.get('d')
  const from = params.get('from')
  const to = params.get('to')
  return {
    kind,
    day: isDay(d) ? d : isDay(legacyWeek) ? legacyWeek : today,
    from: isDay(from) ? from : addDays(today, -29),
    to: isDay(to) ? to : today,
    granularity: (['day', 'week', 'month'] as const).find((g) => g === params.get('g')) ?? null,
  }
}

export function writePeriodState(s: PeriodState): Record<string, string> {
  const out: Record<string, string> = { p: s.kind }
  if (isSliding(s.kind)) out.d = s.day
  if (s.kind === 'custom') Object.assign(out, { from: s.from, to: s.to })
  if (s.granularity) out.g = s.granularity
  return out
}

/** Période à calculer. « Toute la vie du projet » : bornes fixées par la couche donnée. */
export function resolvePeriod(s: PeriodState, today: Day): Period {
  if (isSliding(s.kind)) return slidingPeriod(s.kind, s.day)
  if (s.kind === 'custom') return customPeriod(s.from, s.to)
  return { kind: 'all', start: today, end: today }
}

/** Barres choisies si la période les propose, sinon celles par défaut de la période. */
export function granularityOf(s: PeriodState, period: Period): Granularity {
  return s.granularity && granularityChoices(period).includes(s.granularity)
    ? s.granularity
    : defaultGranularity(period)
}
