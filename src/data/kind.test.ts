import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './db'
import { loadProjectDraft, saveProjectDraft } from './projectEditor'
import { createProject, createSection, createTask, sectionKind, tableRealSec } from './projects'
import { getWeeklyReport } from './report'
import { addManualEntry, getRealTime } from './sessions'
import { getWeekOverview } from './week'

// Lot 16 : section « piano » ou « table » ; le temps table compte dans le réel.

const WEEK = '2026-11-09'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 11, 17))
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.useRealTimers())

async function setup() {
  const p = await createProject({ name: 'Ballade' })
  const page = await createSection(p.id, 'Page 1')
  const analyse = await createSection(p.id, 'Analyse')
  await db.sections.update(analyse.id, { kind: 'table' })
  const a = await createTask(page.id, 'm. 1-8')
  const b = await createTask(analyse.id, 'Harmonies')
  return { p, page, analyse, a, b }
}

describe('piano ou table', () => {
  it('section sans type (données d’avant le lot 16) = piano', () => {
    expect(sectionKind({})).toBe('piano')
    expect(sectionKind({ kind: 'table' })).toBe('table')
  })

  it('aucune entrée ou rien sur table → null ; sinon la somme du temps table', async () => {
    const { a, b } = await setup()
    expect(await tableRealSec([])).toBeNull()
    expect(await tableRealSec([{ taskId: a.id, durationSec: 600 }])).toBeNull()
    expect(
      await tableRealSec([
        { taskId: a.id, durationSec: 600 },
        { taskId: b.id, durationSec: 1200 },
      ]),
    ).toBe(1200)
  })

  it('le temps table compte dans le réel ; Semaine et Bilan donnent la part table', async () => {
    const { a, b } = await setup()
    await addManualEntry(a.id, '2026-11-10', 3600)
    await addManualEntry(b.id, '2026-11-11', 1200)
    expect(await getRealTime({ days: ['2026-11-10', '2026-11-11'] })).toBe(4800)
    const week = await getWeekOverview(WEEK, Date.now())
    expect(week.week).toMatchObject({ real: 4800, realTable: 1200 })
    const report = await getWeeklyReport(WEEK, Date.now())
    expect(report.week).toMatchObject({ real: 4800, realTable: 1200 })
    expect(report.projects[0]).toMatchObject({ real: 4800, realTable: 1200 })
  })

  it('écran d’édition : le type se charge et s’enregistre ; nouvelle section = piano', async () => {
    const { p, page } = await setup()
    const draft = (await loadProjectDraft(p.id))!
    expect(draft.sections.map((s) => [s.name, s.kind])).toEqual([
      ['Page 1', 'piano'],
      ['Analyse', 'table'],
    ])
    draft.sections = [
      ...draft.sections.map((s) => (s.id === page.id ? { ...s, kind: 'table' as const } : s)),
      { name: 'Coda', tasks: [{ label: 'Arpèges' }] },
    ]
    await saveProjectDraft(draft)
    const kinds = (await db.sections.where('projectId').equals(p.id).toArray())
      .sort((x, y) => x.order - y.order)
      .map((s) => [s.name, sectionKind(s)])
    expect(kinds).toEqual([
      ['Page 1', 'table'],
      ['Analyse', 'table'],
      ['Coda', 'piano'],
    ])
  })
})
