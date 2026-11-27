import { toDay } from './dates'
import { getDayWordStats, pickDayWord, RECENT_SIZE, type DayWord } from './dayWord'
import type { Timestamp } from './types'

// Lot 15 : ouvertures de l'app et mémoire du « Mot du jour ». Gardé dans le navigateur
// (comme le thème), hors des données de piano et des sauvegardes.

export const DAY_WORD_STORAGE_KEY = 'piano.dayWord'

interface Stored {
  lastOpenAt: Timestamp | null
  recent: string[]
  /** Jour où le mot d'Adrien daté a été montré. */
  datedShownDay: string | null
}

const EMPTY: Stored = { lastOpenAt: null, recent: [], datedShownDay: null }

function read(): Stored {
  try {
    const raw = localStorage.getItem(DAY_WORD_STORAGE_KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Stored>) } : EMPTY
  } catch {
    return EMPTY
  }
}

function write(value: Stored) {
  try {
    localStorage.setItem(DAY_WORD_STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Stockage indisponible : la mémoire vaut pour cette ouverture seulement.
  }
}

export interface Opening {
  /** 0 = aucune ouverture enregistrée. */
  id: number
  at: Timestamp
  previousAt: Timestamp | null
}

let opening: Opening = { id: 0, at: 0, previousAt: null }
const listeners = new Set<() => void>()
const words = new Map<number, Promise<DayWord>>()
const closed = new Set<number>()

/** Une ouverture : lancement de l'app ou retour au premier plan. */
export function registerOpening(now: Timestamp = Date.now()) {
  const stored = read()
  opening = { id: opening.id + 1, at: now, previousAt: stored.lastOpenAt }
  write({ ...stored, lastOpenAt: now })
  listeners.forEach((l) => l())
}

export function subscribeOpenings(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getOpening = () => opening

/**
 * Message de l'ouverture `o`, choisi une seule fois (même message si on revient sur
 * l'accueil pendant la même ouverture), puis mémorisé pour éviter les répétitions.
 */
export function dayWordFor(o: Opening, random: () => number = Math.random): Promise<DayWord> {
  const cached = words.get(o.id)
  if (cached) return cached
  const promise = (async () => {
    const stored = read()
    const today = toDay(o.at)
    const word = pickDayWord({
      now: o.at,
      previousOpenAt: o.previousAt,
      recent: stored.recent,
      datedShownToday: stored.datedShownDay === today,
      stats: await getDayWordStats(today, o.at),
      random,
    })
    const latest = read()
    write({
      ...latest,
      recent: [word.id, ...latest.recent.filter((id) => id !== word.id)].slice(0, RECENT_SIZE),
      datedShownDay: word.id === 'adrien-dated' ? today : latest.datedShownDay,
    })
    return word
  })()
  words.set(o.id, promise)
  return promise
}

export const isDayWordClosed = (id: number) => closed.has(id)
export function closeDayWord(id: number) {
  closed.add(id)
  listeners.forEach((l) => l())
}

/** Pour les tests : repart d'une app jamais ouverte. */
export function resetOpenings() {
  opening = { id: 0, at: 0, previousAt: null }
  words.clear()
  closed.clear()
}
