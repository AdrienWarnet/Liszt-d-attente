import { toDay } from './dates'
import type { Day, Timestamp } from './types'

// Lot 35 : quand le « Liszt de l'année » est proposé. Story complète du 1er décembre au
// 31 janvier (la 1re année, à partir du 16/12/2026 à 23h30, heure du téléphone : décision PO du
// 16/12/2026, au lieu du 19/12) ; ensuite, seule
// la fiche récap de chaque année reste dans Plus. « Vu » (arrivée jusqu'à la fiche) et « bulle
// fermée aujourd'hui » sont gardés dans le navigateur, comme le thème : hors des données et
// des sauvegardes.

export const FIRST_RECAP_YEAR = 2026
/** Ouverture de la 1re année : mercredi 16/12/2026 à 23h30 (heure locale du téléphone). */
const firstOpening = () => new Date(2026, 11, 16, 23, 30).getTime()
export const YEAR_RECAP_STORAGE_KEY = 'piano.yearRecap'

const opening = (year: number): Timestamp =>
  year === FIRST_RECAP_YEAR ? firstOpening() : new Date(year, 11, 1).getTime()

/** Année dont la story est ouverte à ce moment (décembre ou janvier), sinon `null`. */
export function storyYear(now: Timestamp): number | null {
  const day = toDay(now)
  const y = Number(day.slice(0, 4))
  const month = Number(day.slice(5, 7))
  const year = month === 12 ? y : month === 1 ? y - 1 : null
  if (year === null || year < FIRST_RECAP_YEAR) return null
  return now >= opening(year) ? year : null
}

/** Années dont il ne reste que la fiche (story finie au 31 janvier), de la plus récente à la plus ancienne. */
export function cardYears(day: Day): number[] {
  const years: number[] = []
  for (let y = Number(day.slice(0, 4)) - 1; y >= FIRST_RECAP_YEAR; y--)
    if (day >= `${y + 1}-02-01`) years.push(y)
  return years
}

export interface YearRecapState {
  /** Années dont la story a été vue jusqu'à la fiche. */
  seen: number[]
  /** Jour où la bulle a été fermée. */
  closedDay: Day | null
}

const EMPTY: YearRecapState = { seen: [], closedDay: null }

/** Bulle sur Session : story ouverte, pas encore vue jusqu'à la fiche, pas fermée aujourd'hui. */
export function bubbleYear(now: Timestamp, state: YearRecapState): number | null {
  const day = toDay(now)
  const year = storyYear(now)
  if (year === null || state.seen.includes(year) || state.closedDay === day) return null
  return year
}

export function readYearRecapState(): YearRecapState {
  try {
    const raw = localStorage.getItem(YEAR_RECAP_STORAGE_KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<YearRecapState>) } : EMPTY
  } catch {
    return EMPTY
  }
}

function write(state: YearRecapState) {
  try {
    localStorage.setItem(YEAR_RECAP_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Stockage indisponible : vaut pour cette ouverture seulement.
  }
}

export function markYearRecapSeen(year: number) {
  const state = readYearRecapState()
  if (!state.seen.includes(year)) write({ ...state, seen: [...state.seen, year] })
}

export function closeYearRecapBubble(day: Day) {
  write({ ...readYearRecapState(), closedDay: day })
}
