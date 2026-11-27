import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './db'
import { loadProjectDraft, saveProjectDraft } from './projectEditor'
import {
  archiveProject,
  archiveSection,
  createProject,
  createSection,
  createTask,
  isArchived,
  listActiveTasksGrouped,
  listProjects,
  reactivateProject,
  reactivateSection,
} from './projects'
import { addManualEntry, getRealTime } from './sessions'
import { getDayPlan, getWeekOverview, planTaskOnDay } from './week'

// Lot 14 : archiver un projet ou une section (réversible, le temps reste compté).

const DAY = '2026-11-10'
const WEEK = '2026-11-09'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 10, 17))
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.useRealTimers())

async function setup() {
  const ballade = await createProject({ name: 'Ballade' })
  const sonatine = await createProject({ name: 'Sonatine' })
  const page1 = await createSection(ballade.id, 'Page 1')
  const coda = await createSection(ballade.id, 'Coda')
  const a = await createTask(page1.id, 'm. 1-8')
  const b = await createTask(coda.id, 'Arpèges')
  const c = await createTask((await createSection(sonatine.id, 'Mvt 1')).id, 'Exposition')
  return { ballade, sonatine, page1, coda, a, b, c }
}

const names = async () =>
  (await listActiveTasksGrouped()).map((g) => [
    g.project.name,
    g.sections.map((s) => [s.section.name, s.tasks.map((t) => t.label)]),
  ])

describe('archiver un projet', () => {
  it('donnée d’avant le lot 14 (champ absent) = non archivé', () => {
    expect(isArchived({})).toBe(false)
    expect(isArchived({ archivedAt: null })).toBe(false)
    expect(isArchived({ archivedAt: 1 })).toBe(true)
  })

  it('sort des listes de tâches, reste dans la liste des projets (marqué), réactivable', async () => {
    const { sonatine } = await setup()
    await archiveProject(sonatine.id)
    expect((await names()).map(([p]) => p)).toEqual(['Ballade'])
    const listed = await listProjects()
    expect(listed.map((p) => [p.project.name, p.archived])).toEqual([
      ['Ballade', false],
      ['Sonatine', true],
    ])
    await reactivateProject(sonatine.id)
    expect((await names()).map(([p]) => p)).toEqual(['Ballade', 'Sonatine'])
    expect((await db.projects.get(sonatine.id))?.archivedAt).toBeNull()
  })

  it('le temps passé reste compté ; Semaine : visible seulement s’il a du prévu ou du réel', async () => {
    const { sonatine, c } = await setup()
    await archiveProject(sonatine.id)
    let week = await getWeekOverview(WEEK, Date.now())
    expect(week.projects.map((p) => p.project.name)).toEqual(['Ballade'])

    await addManualEntry(c.id, DAY, 1200)
    expect(await getRealTime({ days: [DAY] })).toBe(1200)
    week = await getWeekOverview(WEEK, Date.now())
    expect(week.projects.map((p) => [p.project.name, p.real])).toEqual([
      ['Ballade', null],
      ['Sonatine', 1200],
    ])
  })
})

describe('archiver une section', () => {
  it('ses tâches sortent des listes ; le nombre de tâches actives du projet baisse ; réactivable', async () => {
    const { ballade, coda } = await setup()
    await archiveSection(coda.id)
    expect(await names()).toEqual([
      ['Ballade', [['Page 1', ['m. 1-8']]]],
      ['Sonatine', [['Mvt 1', ['Exposition']]]],
    ])
    expect((await listProjects()).find((p) => p.project.id === ballade.id)?.activeTaskCount).toBe(1)
    await reactivateSection(coda.id)
    expect((await names())[0][1]).toEqual([
      ['Page 1', ['m. 1-8']],
      ['Coda', ['Arpèges']],
    ])
  })

  it('tâche d’une section archivée déjà prévue : reste dans le jour, marquée archivée', async () => {
    const { coda, b } = await setup()
    await planTaskOnDay(b.id, DAY, 600)
    await archiveSection(coda.id)
    const [group] = await getDayPlan(DAY)
    expect(group.items).toMatchObject([{ task: { label: 'Arpèges' }, archived: true }])
  })
})

describe('écran d’édition et sections archivées', () => {
  it('section archivée absente de l’éditeur et jamais supprimée à l’enregistrement', async () => {
    const { ballade, coda, b } = await setup()
    await addManualEntry(b.id, DAY, 600)
    await archiveSection(coda.id)
    const draft = (await loadProjectDraft(ballade.id))!
    expect(draft.sections.map((s) => s.name)).toEqual(['Page 1'])
    await saveProjectDraft(draft)
    expect(await db.sections.get(coda.id)).toMatchObject({ name: 'Coda' })
    expect(await db.tasks.get(b.id)).toMatchObject({ status: 'active' })
  })

  it('« Archiver » une section dans l’éditeur : archivée, ses tâches gardées', async () => {
    const { ballade, page1, a } = await setup()
    const draft = (await loadProjectDraft(ballade.id))!
    draft.sections = draft.sections.map((s) => (s.id === page1.id ? { ...s, archive: true } : s))
    await saveProjectDraft(draft)
    expect(isArchived((await db.sections.get(page1.id))!)).toBe(true)
    expect(await db.tasks.get(a.id)).toMatchObject({ status: 'active' })
    expect((await loadProjectDraft(ballade.id))!.sections.map((s) => s.name)).toEqual(['Coda'])
  })
})
