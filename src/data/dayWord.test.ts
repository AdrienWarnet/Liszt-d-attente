import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { labels } from '../labels'
import { db } from './db'
import {
  AGAIN_DELAY_MS,
  applicableCategories,
  getDayWordStats,
  pickDayWord,
  type DayWordContext,
  type DayWordStats,
} from './dayWord'
import { createProject, createSection, createTask } from './projects'
import { addManualEntry } from './sessions'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())

/** Heure de Paris → ms (novembre = UTC+1). */
const paris = (d: number, h: number, m = 0) => Date.UTC(2026, 10, d, h - 1, m)
/** Tirages au hasard dans l'ordre donné, puis 0.5. */
const queue =
  (...values: number[]) =>
  () =>
    values.shift() ?? 0.5

const STATS: DayWordStats = {
  yesterdayReal: null,
  yesterdayBudget: null,
  yesterdayAllDone: false,
  streak: 0,
  daysWithout: 0,
  todayPlannedCount: 1,
  pieces: [],
  exercises: [],
}

const ctx = (over: Partial<DayWordContext> = {}): DayWordContext => ({
  now: paris(11, 15), // mercredi 11 nov. 15:00
  previousOpenAt: null,
  recent: [],
  datedShownToday: false,
  stats: STATS,
  random: queue(),
  ...over,
})

describe('choix du message (lot 15)', () => {
  it('réouverture en moins de 10 min : message « déjà » ; à 10 min : message normal', () => {
    const now = paris(11, 15)
    const again = pickDayWord(ctx({ now, previousOpenAt: now - 2 * 60_000 }))
    expect(again.id).toMatch(/^again-/)
    expect(labels.dayWord.again.map((t) => t())).toContain(again.text)
    const later = pickDayWord(ctx({ now, previousOpenAt: now - AGAIN_DELAY_MS }))
    expect(later.id).not.toMatch(/^again-/)
  })

  it('jamais deux fois de suite le même message « déjà »', () => {
    const now = paris(11, 15)
    const recent = ['again-0', 'again-1', 'again-2', 'again-3']
    const word = pickDayWord(ctx({ now, previousOpenAt: now - 60_000, recent, random: () => 0 }))
    expect(word.id).toBe('again-4')
  })

  it('mot d’Adrien daté : à la première ouverture du jour seulement', () => {
    labels.dayWord.adrienDated['11-11'] = 'Bon anniversaire !'
    try {
      expect(pickDayWord(ctx())).toEqual({
        id: 'adrien-dated',
        text: 'Bon anniversaire !',
        fromAdrien: true,
      })
      expect(pickDayWord(ctx({ datedShownToday: true })).id).not.toBe('adrien-dated')
    } finally {
      delete labels.dayWord.adrienDated['11-11']
    }
  })

  it('nuit (23h–8h) : message de nuit avec l’heure ; avant 8h parfois « déjà au piano »', () => {
    const late = pickDayWord(ctx({ now: paris(11, 23, 40), random: () => 0 }))
    expect(late).toEqual({ id: 'night-0', text: '23:40. RIP tes voisins.', fromAdrien: false })
    const early = pickDayWord(ctx({ now: paris(11, 6, 45), random: () => 0 }))
    expect(early.text).toBe('6:45 et déjà au piano. Le café est pour quand ?')
  })

  it('environ une ouverture sur cinq : un mot d’Adrien (cœur)', () => {
    // Tirages : compositeur, pianiste, puis le tirage « mot d'Adrien » (< 0,2).
    const word = pickDayWord(ctx({ random: queue(0, 0, 0.1, 0) }))
    expect(word).toEqual({ id: 'adrien-0', text: 'T’es super forte.', fromAdrien: true })
    expect(pickDayWord(ctx({ random: queue(0, 0, 0.25) })).fromAdrien).toBe(false)
  })

  it('hier au-delà du budget : chiffres mis en forme', () => {
    const stats = { ...STATS, yesterdayReal: 130 * 60, yesterdayBudget: 90 * 60 }
    expect(applicableCategories(ctx({ stats }))[0]).toBe('beyond')
    const word = pickDayWord(ctx({ stats, random: queue(0, 0, 0.5, 0, 0) }))
    expect(word.text).toBe('2:10 hier pour 1:30 prévu. Les voisins ont adoré.')
  })

  it('valeurs absentes (null) : ni « au-delà » ni « pile » ; les autres catégories restent', () => {
    const cats = applicableCategories(ctx())
    expect(cats).not.toContain('beyond')
    expect(cats).not.toContain('even')
    expect(cats).toContain('default')
  })

  it('catégories selon la veille, l’heure, le jour et les projets', () => {
    const stats: DayWordStats = {
      ...STATS,
      yesterdayAllDone: true,
      streak: 4,
      todayPlannedCount: 0,
      pieces: ['Ballade n°1'],
      exercises: ['Déchiffrage'],
    }
    const cats = applicableCategories(ctx({ stats, now: paris(13, 19) })) // vendredi 19h
    expect(cats).toEqual(
      expect.arrayContaining([
        'allDone',
        'streak',
        'herbalTea',
        'friday',
        'noPlan',
        'piece',
        'exercise',
      ]),
    )
    expect(cats).not.toContain('teapot')
    expect(applicableCategories(ctx({ now: paris(11, 10) }))).toContain('teapot')
    expect(applicableCategories(ctx({ stats: { ...STATS, daysWithout: 1 } }))).toContain('restDay')
    const missed = pickDayWord(
      ctx({ stats: { ...STATS, daysWithout: 3 }, random: queue(0, 0, 0.5, 0, 0.5) }),
    )
    expect(missed.text).toBe('3 jours sans se voir. Tu m’as manqué. Signé : ton piano.')
  })
})

describe('statistiques pour le mot du jour (lot 15)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(paris(11, 15))
    await Promise.all(db.tables.map((t) => t.clear()))
  })
  afterEach(() => vi.useRealTimers())

  it('base vide : tout à null / 0, aucun « jours sans piano » (elle n’a jamais joué)', async () => {
    expect(await getDayWordStats('2026-11-11', Date.now())).toEqual({
      ...STATS,
      todayPlannedCount: 0,
    })
  })

  it('série, jours sans piano, tout coché hier, morceaux et exercices', async () => {
    const ballade = await createProject({ name: 'Ballade n°1' })
    await createProject({ name: 'Déchiffrage' })
    const t = await createTask((await createSection(ballade.id, 'Page 1')).id, 'm. 1-8')
    for (const day of ['2026-11-08', '2026-11-09', '2026-11-10'])
      await addManualEntry(t.id, day, 1800)
    await db.taskDayPlans.put({ taskId: t.id, day: '2026-11-10', durationSec: 1800 })
    await db.dailyBudgets.put({ day: '2026-11-10', durationSec: 3600 })

    const stats = await getDayWordStats('2026-11-11', Date.now())
    expect(stats).toMatchObject({
      yesterdayReal: 1800,
      yesterdayBudget: 3600,
      yesterdayAllDone: true,
      streak: 3,
      daysWithout: 0,
      pieces: ['Ballade n°1'],
      exercises: ['Déchiffrage'],
    })
    expect((await getDayWordStats('2026-11-14', Date.now())).daysWithout).toBe(3)
  })
})
