import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { listCategories } from './categories'
import { db } from './db'
import { customPeriod, slidingPeriod } from './period'
import {
  archiveTask,
  createProject,
  createSection,
  createTask,
  deleteProject,
  updateSection,
} from './projects'
import { defaultSelection, getPeriodReport, getProjectPeriodReport } from './report'
import { addManualEntry, startSession, startTask } from './sessions'
import { planTaskOnDay, setDailyBudget } from './week'

const H = 3600
const NOV = slidingPeriod('month', '2026-11-18')
const NOW = Date.UTC(2026, 10, 18, 17) // mercredi 18 nov. 18:00

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.useRealTimers())

async function setup() {
  const ballade = await createProject({ name: 'Ballade', startDate: '2026-10-20' })
  const sonate = await createProject({ name: 'Sonate' })
  const expo = await createSection(ballade.id, 'Exposition')
  const analyse = await createSection(ballade.id, 'Analyse')
  const mvt = await createSection(sonate.id, 'Mvt 2')
  const [, table] = await listCategories()
  await db.sections.update(analyse.id, { categoryId: table.id })
  await updateSection(expo.id, { progress: 'Tempo 60' })
  const a = await createTask(expo.id, 'm. 1-35')
  const b = await createTask(expo.id, 'Coda')
  const c = await createTask(analyse.id, 'Plan tonal')
  const d = await createTask(mvt.id, 'Thème')
  return { ballade, sonate, expo, analyse, table, a, b, c, d }
}

describe('Bilan sur une période (lot 27)', () => {
  it('période vide : vide, réel et budget null (jamais 0), aucun projet', async () => {
    await setup()
    const r = await getPeriodReport(NOV, 'week', [], NOW)
    expect(r.isEmpty).toBe(true)
    expect([r.real, r.budget]).toEqual([null, null])
    expect(r.projects).toEqual([])
    expect(r.columns.map((c) => [c.real, c.budget])).toEqual(Array(6).fill([null, null]))
  })

  it('mois par semaine : budget = somme des budgets du jour, réel par semaine, projets et parts', async () => {
    const { ballade, sonate, a, b, c, d } = await setup()
    await setDailyBudget('2026-11-02', 1 * H)
    await setDailyBudget('2026-11-17', 2 * H)
    await addManualEntry(a.id, '2026-11-03', 1 * H)
    await addManualEntry(b.id, '2026-11-17', 0.5 * H)
    await addManualEntry(c.id, '2026-11-17', 0.5 * H)
    await addManualEntry(d.id, '2026-11-10', 2 * H)
    await addManualEntry(d.id, '2026-10-30', 5 * H) // hors période
    await planTaskOnDay(a.id, '2026-11-20', 1.5 * H)
    await archiveTask(b.id) // le temps des tâches archivées compte
    await deleteProject(sonate.id) // et celui des projets supprimés

    const r = await getPeriodReport(NOV, 'week', [], NOW)
    expect(r.isEmpty).toBe(false)
    expect(r.budget).toBe(3 * H)
    expect(r.real).toBe(4 * H)
    expect(r.columns.map((c) => c.label)).toEqual(['1', '2–8', '9–15', '16–22', '23–29', '30'])
    expect(r.columns.map((c) => c.real)).toEqual([null, 1 * H, 2 * H, 1 * H, null, null])
    expect(r.columns.map((c) => c.budget)).toEqual([null, 1 * H, null, 2 * H, null, null])
    expect(r.defaultSelected).toBe(3) // semaine d'aujourd'hui
    expect(r.categories.map((s) => [s.name, s.realSec])).toEqual([
      ['Piano', 3.5 * H],
      ['Table', 0.5 * H],
    ])
    expect(
      r.projects.map((p) => [p.project.name, p.real, p.planned, p.sharePct, p.deleted]),
    ).toEqual([
      ['Ballade', 2 * H, 1.5 * H, 50, false],
      ['Sonate', 2 * H, null, 50, true],
    ])
    expect(r.projects[0].project.id).toBe(ballade.id)
  })

  it('filtre : une catégorie masquée sort du réel et du prévu, jamais du budget', async () => {
    const { table, a, c } = await setup()
    await setDailyBudget('2026-11-17', 2 * H)
    await addManualEntry(a.id, '2026-11-17', 1 * H)
    await addManualEntry(c.id, '2026-11-17', 1 * H)
    await planTaskOnDay(c.id, '2026-11-19', 1 * H)
    const r = await getPeriodReport(NOV, 'week', [table.id], NOW)
    expect(r.real).toBe(1 * H)
    expect(r.budget).toBe(2 * H)
    expect(r.categories.map((s) => s.name)).toEqual(['Piano'])
    expect(r.projects.map((p) => [p.real, p.planned])).toEqual([[1 * H, null]])
  })

  it('une session en cours compte en direct dans sa période', async () => {
    const { a } = await setup()
    const session = await startSession()
    await startTask(session.id, a.id)
    const r = await getPeriodReport(NOV, 'day', [], NOW + 25 * 60_000)
    expect(r.live).toBe(true)
    expect(r.real).toBe(25 * 60)
    expect(r.columns).toHaveLength(30)
    expect(
      (await getPeriodReport(slidingPeriod('month', '2026-10-01'), 'week', [], NOW)).live,
    ).toBe(false)
  })

  it('colonne par défaut : aujourd’hui, sinon la dernière avec des données', () => {
    const col = (highlight: boolean, hasData: boolean) => ({ highlight, hasData })
    expect(defaultSelection([col(false, true), col(true, false), col(false, true)])).toBe(1)
    expect(defaultSelection([col(false, true), col(false, true), col(false, false)])).toBe(1)
    expect(defaultSelection([col(false, false), col(false, false)])).toBe(0)
  })
})

describe('Bilan d’un projet sur une période (lot 27)', () => {
  it('mois : travaillé face au prévu, semaine par semaine, fin du mois à venir résumée', async () => {
    const { ballade, d, a, b, c } = await setup()
    await addManualEntry(a.id, '2026-11-03', 1 * H)
    await addManualEntry(b.id, '2026-11-17', 0.5 * H)
    await addManualEntry(c.id, '2026-11-18', 0.5 * H)
    await addManualEntry(d.id, '2026-11-10', 2 * H)
    await planTaskOnDay(a.id, '2026-11-04', 0.5 * H)
    await planTaskOnDay(a.id, '2026-11-20', 1 * H)
    await archiveTask(b.id)

    const r = (await getProjectPeriodReport(ballade.id, NOV, null, [], NOW))!
    expect(r.granularity).toBe('week')
    expect([r.real, r.planned, r.sharePct]).toEqual([2 * H, 1.5 * H, 50])
    // 23–29 et 30 nov. : à venir, rien de prévu → une seule phrase.
    expect(r.rows.map((x) => [x.rowLabel, x.real, x.planned, x.isCurrent])).toEqual([
      ['1 nov.', null, null, false],
      ['2–8 nov.', 1 * H, 0.5 * H, false],
      ['9–15 nov.', null, null, false],
      ['16–22 nov.', 1 * H, 1 * H, true],
    ])
    expect(r.upcoming).toEqual({ start: '2026-11-23', end: '2026-11-30' })
    expect(
      r.sections.map((s) => [
        s.section.name,
        s.categoryName,
        s.real,
        s.sharePct,
        s.progress,
        s.tasks.map((t) => [t.task.label, t.real, t.archived]),
      ]),
    ).toEqual([
      [
        'Exposition',
        null,
        1.5 * H,
        75,
        'Tempo 60',
        [
          ['m. 1-35', 1 * H, false],
          ['Coda', 0.5 * H, true],
        ],
      ],
      ['Analyse', 'Table', 0.5 * H, 25, null, [['Plan tonal', 0.5 * H, false]]],
    ])
  })

  it('rien sur la période : null partout, aucune section', async () => {
    const { ballade } = await setup()
    const r = (await getProjectPeriodReport(ballade.id, NOV, null, [], NOW))!
    expect([r.real, r.planned, r.sharePct]).toEqual([null, null, null])
    expect(r.sections).toEqual([])
    expect(r.rows.every((x) => x.real === null && x.planned === null)).toBe(true)
  })

  it('filtre : les sections de la catégorie masquée disparaissent', async () => {
    const { ballade, table, a, c } = await setup()
    await addManualEntry(a.id, '2026-11-17', 1 * H)
    await addManualEntry(c.id, '2026-11-17', 1 * H)
    const r = (await getProjectPeriodReport(ballade.id, NOV, null, [table.id], NOW))!
    expect(r.real).toBe(1 * H)
    expect(r.sections.map((s) => s.section.name)).toEqual(['Exposition'])
  })

  it('toute la vie du projet : de sa date de début à aujourd’hui, un mois par ligne', async () => {
    const { ballade, a } = await setup()
    await addManualEntry(a.id, '2026-09-15', 1 * H) // avant la date de début : compte aussi
    await addManualEntry(a.id, '2026-11-03', 1 * H)
    const all = { kind: 'all' as const, start: '2026-11-18', end: '2026-11-18' }
    const r = (await getProjectPeriodReport(ballade.id, all, null, [], NOW))!
    expect([r.period.start, r.period.end]).toEqual(['2026-09-15', '2026-11-18'])
    expect(r.granularity).toBe('week')
    expect(r.real).toBe(2 * H)
    const months = (await getProjectPeriodReport(ballade.id, all, 'month', [], NOW))!.rows.map(
      (x) => [x.rowLabel, x.real],
    )
    expect(months).toEqual([
      ['sept.', 1 * H],
      ['oct.', null],
      ['nov.', 1 * H],
    ])
  })

  it('dates libres : un jour par ligne', async () => {
    const { ballade, a } = await setup()
    await addManualEntry(a.id, '2026-11-17', 1 * H)
    const r = (await getProjectPeriodReport(
      ballade.id,
      customPeriod('2026-11-16', '2026-11-18'),
      null,
      [],
      NOW,
    ))!
    expect(r.rows.map((x) => [x.rowLabel, x.real, x.isCurrent])).toEqual([
      ['lun. 16', null, false],
      ['mar. 17', 1 * H, false],
      ['mer. 18', null, true],
    ])
  })
})
