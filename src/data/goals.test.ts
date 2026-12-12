import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { exportData, importData } from './backup'
import { archiveCategory, ensureCategories } from './categories'
import { db } from './db'
import {
  GENERAL_GOAL,
  effectiveGoal,
  getGoalsReport,
  listGoals,
  saveGoalSheet,
  setGoalFromThisWeek,
  setRecurringGoal,
  setWeekGoal,
  weekGoal,
} from './goals'
import { slidingPeriod } from './period'
import { loadProjectDraft, saveProjectDraft } from './projectEditor'
import { createProject, createSection, createTask, deleteProject } from './projects'
import { addManualEntry } from './sessions'
import type { Goal } from './types'
import { getWeekOverview, planTaskOnDay } from './week'

const H = 3600
const NOW = Date.UTC(2026, 10, 18, 17) // mercredi 18 nov. 18:00, semaine du 16 nov.

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.useRealTimers())

const from = (key: string, weekStart: string, durationSec: number | null): Goal => ({
  key,
  weekStart,
  kind: 'from',
  durationSec,
})

describe('Objectifs par semaine (lot 28) : règles', () => {
  it('pas d’objectif avant le premier réglage ; le dernier « toutes les semaines » commencé vaut', () => {
    const rows = [from('p', '2026-11-02', 1 * H), from('p', '2026-11-16', 2 * H)]
    expect(effectiveGoal(rows, 'p', '2026-10-26')).toEqual({
      goal: null,
      recurring: null,
      override: null,
    })
    expect(effectiveGoal(rows, 'p', '2026-11-09').goal).toBe(1 * H)
    expect(effectiveGoal(rows, 'p', '2026-11-23').goal).toBe(2 * H)
    expect(effectiveGoal(rows, 'autre', '2026-11-23').goal).toBeNull()
  })

  it('cette semaine seulement : remplace l’habitude ; 0 = pas d’objectif cette semaine', () => {
    const rows: Goal[] = [
      from('p', '2026-11-02', 1 * H),
      { key: 'p', weekStart: '2026-11-09', kind: 'week', durationSec: 1800 },
      { key: 'p', weekStart: '2026-11-16', kind: 'week', durationSec: 0 },
    ]
    expect(effectiveGoal(rows, 'p', '2026-11-09')).toEqual({
      goal: 1800,
      recurring: 1 * H,
      override: 1800,
    })
    expect(effectiveGoal(rows, 'p', '2026-11-16')).toEqual({
      goal: null,
      recurring: 1 * H,
      override: 0,
    })
    expect(effectiveGoal(rows, 'p', '2026-11-23').goal).toBe(1 * H)
  })

  it('atteint seulement sur le réel ; sinon le prévu y arrive, il en manque, rien de prévu, ou semaine finie', () => {
    const g = { goal: 2 * H, recurring: 2 * H, override: null }
    expect(weekGoal(g, 2 * H, null, false).status).toBe('reached')
    expect(weekGoal(g, 1 * H, 2.5 * H, false).status).toBe('onTrack')
    expect(weekGoal(g, null, 1.5 * H, false)).toMatchObject({ status: 'short', missingSec: 1800 })
    expect(weekGoal(g, 1 * H, null, false).status).toBe('nothingPlanned')
    expect(weekGoal(g, 1 * H, 3 * H, true).status).toBe('missed')
    expect(weekGoal({ goal: null, recurring: null, override: null }, 0, 0, false).status).toBeNull()
  })

  it('régler « toutes les semaines » efface les réglages qui commençaient plus tard', async () => {
    await setRecurringGoal('p', '2026-11-02', 1 * H)
    await setRecurringGoal('p', '2026-11-23', 3 * H)
    await setRecurringGoal('p', '2026-11-16', 2 * H)
    expect((await db.goals.toArray()).map((r) => [r.weekStart, r.durationSec])).toEqual([
      ['2026-11-02', 1 * H],
      ['2026-11-16', 2 * H],
    ])
    // Même valeur que l'habitude : rien à écrire.
    await setRecurringGoal('p', '2026-11-30', 2 * H)
    expect(await db.goals.count()).toBe(2)
    // Vider : plus d'objectif à partir de cette semaine, les semaines d'avant gardent le leur.
    await setRecurringGoal('p', '2026-11-16', null)
    const rows = await db.goals.toArray()
    expect(effectiveGoal(rows, 'p', '2026-11-09').goal).toBe(1 * H)
    expect(effectiveGoal(rows, 'p', '2026-11-16').goal).toBeNull()
    await setWeekGoal('p', '2026-11-09', 1800)
    await setWeekGoal('p', '2026-11-09', null)
    expect((await db.goals.toArray()).some((r) => r.kind === 'week')).toBe(false)
  })
})

async function setup() {
  const ballade = await createProject({ name: 'Ballade' })
  const liszt = await createProject({ name: 'Liszt' })
  const a = await createTask((await createSection(ballade.id, 'Expo')).id, 'm. 1-35')
  const b = await createTask((await createSection(liszt.id, 'Étude')).id, 'Sauts')
  return { ballade, liszt, a, b }
}

describe('Objectifs dans la Semaine et le Bilan (lot 28)', () => {
  it('Semaine : objectif général et par projet, avec leur état', async () => {
    const { ballade, liszt, a, b } = await setup()
    await setRecurringGoal(GENERAL_GOAL, '2026-11-02', 4 * H)
    await setRecurringGoal(ballade.id, '2026-11-02', 1 * H)
    await setRecurringGoal(liszt.id, '2026-11-02', 2 * H)
    await addManualEntry(a.id, '2026-11-16', 1.5 * H)
    await planTaskOnDay(b.id, '2026-11-20', 1.5 * H)

    const week = await getWeekOverview('2026-11-16', NOW)
    expect(week.week.goal).toMatchObject({ goal: 4 * H, status: 'short', missingSec: 2.5 * H })
    expect(week.projects.map((p) => [p.project.name, p.goal.status, p.goal.missingSec])).toEqual([
      ['Ballade', 'reached', null],
      ['Liszt', 'short', 1800],
    ])
    // Semaine finie : plus de « prévu », seulement atteint ou pas.
    const past = await getWeekOverview('2026-11-09', NOW)
    expect(past.projects.map((p) => p.goal.status)).toEqual(['missed', 'missed'])
    // Rien de saisi : pas d'objectif, pas de 0.
    const before = await getWeekOverview('2026-10-26', NOW)
    expect(before.week.goal).toMatchObject({ goal: null, status: null })
  })

  it('création et modification du projet : l’objectif vaut à partir de cette semaine', async () => {
    const draft = { name: 'Nocturne', startDate: null, endDate: null, sections: [] }
    // Création sans objectif : rien n'est écrit (pas de 0).
    const sans = await saveProjectDraft({ ...draft, goal: null }, NOW)
    expect(await listGoals()).toEqual([])
    expect((await loadProjectDraft(sans, NOW))!.goal).toBeNull()

    const id = await saveProjectDraft({ ...draft, goal: 2 * H }, NOW)
    expect(await listGoals()).toEqual([from(id, '2026-11-16', 2 * H)])
    expect((await loadProjectDraft(id, NOW))!.goal).toBe(2 * H)

    // Objectif inchangé : un réglage futur n'est pas effacé.
    await setRecurringGoal(id, '2026-11-30', 3 * H)
    await saveProjectDraft({ ...(await loadProjectDraft(id, NOW))!, name: 'Nocturne op. 9' }, NOW)
    expect(await listGoals()).toHaveLength(2)

    // Changé : à partir de cette semaine, les semaines passées gardent le leur.
    await db.goals.put(from(id, '2026-11-02', 1 * H))
    await saveProjectDraft({ ...(await loadProjectDraft(id, NOW))!, goal: null }, NOW)
    const rows = await listGoals()
    expect(effectiveGoal(rows, id, '2026-11-09').goal).toBe(1 * H)
    expect(effectiveGoal(rows, id, '2026-11-16').goal).toBeNull()
    expect(effectiveGoal(rows, id, '2026-12-07').goal).toBeNull()
  })

  it('feuille d’objectif : seul ce qui a changé est enregistré', async () => {
    await setRecurringGoal('p', '2026-11-30', 3 * H) // réglage futur
    const before = effectiveGoal(await listGoals(), 'p', '2026-11-16')
    await saveGoalSheet('p', '2026-11-16', before, null, 1800)
    expect(await listGoals()).toEqual([
      { key: 'p', weekStart: '2026-11-16', kind: 'week', durationSec: 1800 },
      from('p', '2026-11-30', 3 * H),
    ])
  })

  it('Bilan : une case par semaine avec objectif, semaine en cours à part, projet supprimé gardé', async () => {
    const { ballade, liszt, a, b } = await setup()
    await setRecurringGoal(GENERAL_GOAL, '2026-11-09', 2 * H)
    await setRecurringGoal(liszt.id, '2026-11-02', 1 * H)
    await addManualEntry(a.id, '2026-11-03', 3 * H) // semaine du 2 : pas d'objectif général
    await addManualEntry(b.id, '2026-11-04', 1 * H) // Liszt atteint la semaine du 2
    await addManualEntry(b.id, '2026-11-15', 0.5 * H) // dimanche 15 : semaine du 9
    await addManualEntry(a.id, '2026-11-17', 2 * H) // semaine en cours : général atteint
    await setWeekGoal(liszt.id, '2026-11-16', 1800) // « / sem. » montre l'habitude (1:00)
    await deleteProject(liszt.id)

    const rows = await getGoalsReport(slidingPeriod('month', '2026-11-18'), NOW)
    expect(
      rows.map((r) => [
        r.project?.name ?? 'général',
        r.deleted,
        r.goal,
        r.weeks.map((w) => [w.weekStart, w.reached, w.current]),
        r.reachedCount,
        r.countedWeeks,
      ]),
    ).toEqual([
      [
        'général',
        false,
        2 * H,
        [
          ['2026-11-09', false, false],
          ['2026-11-16', true, true],
        ],
        1,
        2,
      ],
      [
        'Liszt',
        true,
        1 * H,
        [
          ['2026-11-02', true, false],
          ['2026-11-09', false, false],
          ['2026-11-16', false, true],
        ],
        1,
        2,
      ],
    ])
    expect(rows.some((r) => r.project?.id === ballade.id)).toBe(false)
    // Semaine du 26 oct. (déborde sur novembre) : comptée dans novembre seulement si elle a un objectif.
    expect(await getGoalsReport(slidingPeriod('month', '2026-10-01'), NOW)).toEqual([])
  })

  it('sauvegarde : les objectifs partent et reviennent ; une ancienne sauvegarde sans objectifs se restaure', async () => {
    await setRecurringGoal(GENERAL_GOAL, '2026-11-02', 2 * H)
    await setWeekGoal(GENERAL_GOAL, '2026-11-16', 0)
    const file = await exportData({ markExported: false })
    expect(file.tables.goals).toHaveLength(2)
    await db.goals.clear()
    await importData(file)
    expect(await db.goals.count()).toBe(2)
    const old = { ...file, tables: { ...file.tables } }
    delete old.tables.goals
    await importData(old)
    expect(await db.goals.count()).toBe(0)
  })
})

describe('Objectifs par catégorie (lot 30)', () => {
  async function withCategories() {
    const [piano, table] = await ensureCategories()
    const { ballade, liszt, a, b } = await setup()
    // La section de Liszt passe en Table ; Ballade reste en Piano (catégorie par défaut).
    await db.sections.update((await db.tasks.get(b.id))!.sectionId, { categoryId: table.id })
    return { piano, table, ballade, liszt, a, b }
  }

  it('Semaine : réel et prévu de la catégorie ; sans objectif ou archivée, pas de ligne', async () => {
    const { piano, table, a, b } = await withCategories()
    await setGoalFromThisWeek(piano.id, 3 * H, NOW)
    await addManualEntry(a.id, '2026-11-16', 1 * H) // Piano
    await addManualEntry(b.id, '2026-11-17', 2 * H) // Table : ne compte pas pour Piano
    await planTaskOnDay(a.id, '2026-11-20', 2.5 * H)

    const week = await getWeekOverview('2026-11-16', NOW)
    expect(week.week.categoryGoals.map((c) => [c.category.name, c.real, c.planned])).toEqual([
      ['Piano', 1 * H, 2.5 * H],
    ])
    expect(week.week.categoryGoals[0].goal).toMatchObject({
      goal: 3 * H,
      status: 'short',
      missingSec: 0.5 * H,
    })

    // Table sans objectif : pas de ligne. Piano archivé : sa ligne disparaît, l'objectif reste.
    await setGoalFromThisWeek(table.id, null, NOW)
    expect(await listGoals()).toHaveLength(1)
    await archiveCategory(piano.id)
    expect((await getWeekOverview('2026-11-16', NOW)).week.categoryGoals).toEqual([])
    expect(await listGoals()).toHaveLength(1)
  })

  it('Bilan : les catégories juste après toute la musique', async () => {
    const { piano, table, ballade, a, b } = await withCategories()
    await setRecurringGoal(GENERAL_GOAL, '2026-11-09', 2 * H)
    await setRecurringGoal(ballade.id, '2026-11-09', 1 * H)
    await setRecurringGoal(table.id, '2026-11-09', 1 * H)
    await setRecurringGoal(piano.id, '2026-11-09', 1 * H)
    await addManualEntry(a.id, '2026-11-10', 1.5 * H)
    await addManualEntry(b.id, '2026-11-11', 0.5 * H)

    const rows = await getGoalsReport(slidingPeriod('week', '2026-11-09'), NOW)
    expect(
      rows.map((r) => [r.project?.name ?? r.category?.name ?? 'général', r.weeks[0].real]),
    ).toEqual([
      ['général', 2 * H],
      ['Piano', 1.5 * H],
      ['Table', 0.5 * H],
      ['Ballade', 1.5 * H],
    ])
    expect(rows.map((r) => r.reachedCount)).toEqual([1, 1, 0, 1])
  })
})
