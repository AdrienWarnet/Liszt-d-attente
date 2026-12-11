import { Dexie } from 'dexie'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { exportData, importData } from './backup'
import {
  archiveCategory,
  createCategory,
  listCategories,
  listCategoryRows,
  reactivateCategory,
  realByCategory,
  renameCategory,
} from './categories'
import { assignMissingColors, colorUsage, pickColor } from './colors'
import { db, PianoDB } from './db'
import { isValidationError } from './errors'
import { migrateSections, migrateToCategories } from './migrations'
import { loadProjectDraft, saveProjectDraft } from './projectEditor'
import { archiveProject, createProject, createSection, createTask, deleteProject } from './projects'
import { getWeeklyReport } from './report'
import { addManualEntry, getRealTime } from './sessions'
import type { Project, Section } from './types'
import { getWeekOverview } from './week'

// Lot 26 : catégories de sections (remplacent piano / table) et couleurs de projet.

const WEEK = '2026-11-09'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 11, 17))
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.useRealTimers())

const project = (id: string, createdAt: number, extra: Partial<Project> = {}): Project => ({
  id,
  name: id,
  startDate: null,
  endDate: null,
  deletedAt: null,
  createdAt,
  ...extra,
})

describe('couleurs de projet', () => {
  it('nouveau projet : la couleur la moins utilisée par les projets en cours', async () => {
    const colors = []
    for (let i = 0; i < 13; i++) colors.push((await createProject({ name: `P${i}` })).color)
    expect(colors).toEqual([
      'c0',
      'c1',
      'c2',
      'c3',
      'c4',
      'c5',
      'c6',
      'c7',
      'c8',
      'c9',
      'c10',
      'c11',
      'c0',
    ])
  })

  it('un projet supprimé ou archivé libère sa couleur', async () => {
    const a = await createProject({ name: 'A' })
    const b = await createProject({ name: 'B' })
    await deleteProject(a.id)
    await archiveProject(b.id)
    expect((await createProject({ name: 'C' })).color).toBe('c0')
    expect(colorUsage(await db.projects.toArray()).get('c0')).toBe(1)
  })

  it('le projet modifié ne compte pas dans les couleurs déjà prises', () => {
    const all = [project('a', 1, { color: 'c0' }), project('b', 2, { color: 'c1' })]
    expect(colorUsage(all, 'a').get('c0')).toBe(0)
    expect(pickColor(all, 'a')).toBe('c0')
  })

  it('mise à jour : couleurs d’avant gardées, doublons entre projets en cours corrigés', () => {
    const all = [
      ...Array.from({ length: 8 }, (_, i) => project(`p${i}`, i)),
      project('supprimé', 8, { deletedAt: 1 }), // ancienne règle : c2, gardée
    ]
    expect(assignMissingColors(all).map((p) => p.color)).toEqual([
      'c0',
      'c1',
      'c2',
      'c3',
      'c4',
      'c5',
      'c6',
      'c7',
      'c2',
    ])
  })

  it('mise à jour : un projet archivé garde sa couleur, même en doublon', () => {
    const all = [
      ...Array.from({ length: 6 }, (_, i) => project(`p${i}`, i)),
      project('archivé', 6, { archivedAt: 1 }),
    ]
    expect(assignMissingColors(all).at(-1)!.color).toBe('c0')
  })

  it('les couleurs déjà enregistrées ne bougent pas', () => {
    const all = [project('a', 1, { color: 'c5' }), project('b', 2, { color: 'c5' })]
    expect(assignMissingColors(all).map((p) => p.color)).toEqual(['c5', 'c5'])
  })
})

describe('mise à jour des données vers les catégories', () => {
  it('table → Table, piano ou rien → Piano ; le champ kind disparaît', () => {
    const { categories, sections } = migrateToCategories(
      {
        projects: [],
        sections: [
          { id: 'a', kind: 'table' } as Section,
          { id: 'b', kind: 'piano' } as Section,
          { id: 'c' } as Section,
        ],
      },
      1000,
    )
    expect(categories.map((c) => [c.name, c.order, c.archivedAt])).toEqual([
      ['Piano', 0, null],
      ['Table', 1, null],
    ])
    const [piano, table] = categories
    expect(sections).toEqual([
      { id: 'a', categoryId: table.id },
      { id: 'b', categoryId: piano.id },
      { id: 'c', categoryId: piano.id },
    ])
  })

  it('une section qui a déjà une catégorie ne bouge pas', () => {
    const cats = migrateToCategories({ projects: [], sections: [] }, 1).categories
    expect(migrateSections([{ id: 'a', categoryId: 'x' } as Section], cats)).toEqual([
      { id: 'a', categoryId: 'x' },
    ])
  })

  it('la base d’avant le lot 26 (version 2) est mise à jour à l’ouverture', async () => {
    const name = 'piano-test-upgrade'
    const old = new Dexie(name)
    old.version(2).stores({
      projects: 'id, deletedAt',
      sections: 'id, projectId',
      feedbacks: 'id, createdAt',
    })
    await old.table('projects').bulkAdd(Array.from({ length: 7 }, (_, i) => project(`p${i}`, i)))
    await old.table('sections').bulkAdd([
      { id: 's1', projectId: 'p0', name: 'Page 1', progress: null, order: 0, createdAt: 1 },
      {
        id: 's2',
        projectId: 'p0',
        name: 'Analyse',
        progress: null,
        order: 1,
        kind: 'table',
        createdAt: 2,
      },
    ])
    old.close()

    const upgraded = new PianoDB(name)
    try {
      await upgraded.open()
      const cats = await upgraded.categories.toArray()
      expect(cats.map((c) => c.name).sort()).toEqual(['Piano', 'Table'])
      const byName = Object.fromEntries(cats.map((c) => [c.name, c.id]))
      expect(await upgraded.sections.get('s1')).toMatchObject({ categoryId: byName.Piano })
      expect(await upgraded.sections.get('s2')).toEqual(
        expect.objectContaining({ categoryId: byName.Table }),
      )
      expect((await upgraded.sections.get('s2'))!.kind).toBeUndefined()
      const colors = (await upgraded.projects.orderBy('id').toArray()).map((p) => p.color)
      expect(colors).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6'])
    } finally {
      await upgraded.delete()
    }
  })

  it('base neuve : Piano et Table créées', async () => {
    const fresh = new PianoDB('piano-test-populate')
    try {
      await fresh.open()
      expect(
        (await fresh.categories.orderBy('id').toArray())
          .sort((a, b) => a.order - b.order)
          .map((c) => c.name),
      ).toEqual(['Piano', 'Table'])
    } finally {
      await fresh.delete()
    }
  })

  it('restaurer une sauvegarde d’avant le lot 26 : catégories, sections et couleurs mises à jour', async () => {
    const file = await exportData({ markExported: false })
    file.schemaVersion = 2
    delete file.tables.categories
    file.tables.projects = [project('p0', 1), project('p1', 2)] as never
    file.tables.sections = [
      {
        id: 's1',
        projectId: 'p0',
        name: 'Analyse',
        progress: null,
        order: 0,
        kind: 'table',
        createdAt: 1,
      },
    ]
    await importData(file)
    const [piano, table] = await listCategories()
    expect([piano.name, table.name]).toEqual(['Piano', 'Table'])
    expect(await db.sections.get('s1')).toEqual(expect.objectContaining({ categoryId: table.id }))
    expect((await db.projects.toArray()).map((p) => p.color)).toEqual(['c0', 'c1'])
  })

  it('une sauvegarde du lot 26 se restaure telle quelle (catégories comprises)', async () => {
    const violon = await createCategory('Violon')
    const p = await createProject({ name: 'Bach' })
    const file = await exportData({ markExported: false })
    await Promise.all(db.tables.map((t) => t.clear()))
    await importData(file)
    expect((await listCategories()).map((c) => c.name)).toEqual(['Piano', 'Table', 'Violon'])
    expect((await db.categories.get(violon.id))?.name).toBe('Violon')
    expect((await db.projects.get(p.id))?.color).toBe(p.color)
  })
})

describe('Plus › Catégories', () => {
  it('ajouter, renommer, archiver, réactiver ; nombre de sections par catégorie', async () => {
    const p = await createProject({ name: 'Ballade' })
    await createSection(p.id, 'Page 1')
    const [piano, table] = await listCategories()
    const violon = await createCategory('  Violon ')
    expect(violon).toMatchObject({ name: 'Violon', order: 2, archivedAt: null })
    await renameCategory(table.id, 'Écrit')
    await archiveCategory(violon.id)
    const rows = await listCategoryRows()
    expect(rows.map((r) => [r.category.name, r.sectionCount, r.archived])).toEqual([
      ['Piano', 1, false],
      ['Écrit', 0, false],
      ['Violon', 0, true],
    ])
    await reactivateCategory(violon.id)
    expect((await db.categories.get(violon.id))?.archivedAt).toBeNull()
    expect(piano.name).toBe('Piano')
  })

  it('nom vide refusé ; la dernière catégorie active ne s’archive pas', async () => {
    await expect(createCategory('  ')).rejects.toSatisfy((e) =>
      isValidationError(e, 'nameRequired'),
    )
    const x = await createCategory('Violon')
    const [piano, table] = await listCategories()
    await archiveCategory(table.id)
    await archiveCategory(x.id)
    await expect(archiveCategory(piano.id)).rejects.toSatisfy((e) =>
      isValidationError(e, 'lastCategory'),
    )
  })

  it('nouvelle section = la première catégorie active', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Page 1')
    const [piano, table] = await listCategories()
    expect(s1.categoryId).toBe(piano.id)
    await archiveCategory(piano.id)
    expect((await createSection(p.id, 'Page 2')).categoryId).toBe(table.id)
  })
})

describe('temps réel par catégorie', () => {
  async function setup() {
    const p = await createProject({ name: 'Ballade' })
    const page = await createSection(p.id, 'Page 1')
    const analyse = await createSection(p.id, 'Analyse')
    const [, table] = await listCategories()
    await renameCategory(table.id, 'Écrit')
    await db.sections.update(analyse.id, { categoryId: table.id })
    const a = await createTask(page.id, 'm. 1-8')
    const b = await createTask(analyse.id, 'Harmonies')
    return { p, page, analyse, a, b }
  }

  it('aucune entrée → liste vide (rien d’affiché) ; sinon une ligne par catégorie avec du temps', async () => {
    const { a, b } = await setup()
    expect(await realByCategory([])).toEqual([])
    expect((await realByCategory([{ taskId: a.id, durationSec: 600 }])).map((c) => c.name)).toEqual(
      ['Piano'],
    )
    const shares = await realByCategory([
      { taskId: b.id, durationSec: 1200 },
      { taskId: a.id, durationSec: 600 },
    ])
    expect(shares.map((c) => [c.name, c.realSec, c.isDefault])).toEqual([
      ['Piano', 600, true],
      ['Écrit', 1200, false],
    ])
  })

  it('tout compte dans le réel ; Semaine et Bilan donnent la part de chaque catégorie', async () => {
    const { a, b } = await setup()
    await addManualEntry(a.id, '2026-11-10', 3600)
    await addManualEntry(b.id, '2026-11-11', 1200)
    expect(await getRealTime({ days: ['2026-11-10', '2026-11-11'] })).toBe(4800)
    const split = (shares: { name: string; realSec: number }[]) =>
      shares.map((c) => [c.name, c.realSec])
    const week = await getWeekOverview(WEEK, Date.now())
    expect(week.week.real).toBe(4800)
    expect(split(week.week.categories)).toEqual([
      ['Piano', 3600],
      ['Écrit', 1200],
    ])
    const report = await getWeeklyReport(WEEK, Date.now())
    expect(split(report.week.categories)).toEqual([
      ['Piano', 3600],
      ['Écrit', 1200],
    ])
    expect(split(report.projects[0].categories)).toEqual([
      ['Piano', 3600],
      ['Écrit', 1200],
    ])
  })

  it('écran d’édition : la catégorie se charge et s’enregistre ; nouvelle section = Piano', async () => {
    const { p, page } = await setup()
    const [piano, ecrit] = await listCategories()
    const draft = (await loadProjectDraft(p.id))!
    expect(draft.color).toBe('c0')
    expect(draft.sections.map((s) => [s.name, s.categoryId])).toEqual([
      ['Page 1', piano.id],
      ['Analyse', ecrit.id],
    ])
    draft.sections = [
      ...draft.sections.map((s) => (s.id === page.id ? { ...s, categoryId: ecrit.id } : s)),
      { name: 'Coda', tasks: [{ label: 'Arpèges' }] },
    ]
    await saveProjectDraft(draft)
    const cats = (await db.sections.where('projectId').equals(p.id).toArray())
      .sort((x, y) => x.order - y.order)
      .map((s) => [s.name, s.categoryId])
    expect(cats).toEqual([
      ['Page 1', ecrit.id],
      ['Analyse', ecrit.id],
      ['Coda', piano.id],
    ])
  })
})
