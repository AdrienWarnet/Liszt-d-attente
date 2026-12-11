import { toDay } from './dates'
import { db } from './db'
import { sumNullable } from './durations'
import {
  defaultCategory,
  groupShares,
  listCategories,
  sectionCategoryId,
  type CategoryShare,
} from './categories'
import {
  defaultGranularity,
  periodColumns,
  periodDays,
  type Granularity,
  type Period,
  type PeriodColumn,
} from './period'
import { byTaskOrder, projectColorMap, type ProjectColor } from './projects'
import {
  getCurrentSession,
  listRealEntries,
  listRealEntriesForTasks,
  type RealEntry,
} from './sessions'
import type { Category, Day, DurationSec, Project, Section, Task, Timestamp } from './types'

// Bilan : tableau de bord calculé à la volée (R23, R25). Les écrans ne font qu'afficher.
// Lot 27 : sur une période au choix (semaine, mois, trimestre, année, dates libres), avec un
// filtre par catégorie de section qui s'applique au réel et au prévu, jamais au budget.

const pct = (part: number | null, whole: number | null): number | null =>
  part === null || whole === null || whole === 0 ? null : Math.round((part / whole) * 100)

/** Indice sélectionné par défaut : le repère (aujourd'hui, semaine courante), sinon la dernière colonne avec données. */
export function defaultSelection(
  cols: readonly { highlight: boolean; hasData: boolean }[],
): number {
  const marked = cols.findIndex((c) => c.highlight)
  if (marked >= 0) return marked
  for (let i = cols.length - 1; i > 0; i--) if (cols[i].hasData) return i
  return 0
}

const inColumn = (day: Day, c: { start: Day; end: Day }) => c.start <= day && day <= c.end
const sumIn = <T extends { day: Day }>(
  items: readonly T[],
  c: { start: Day; end: Day },
  value: (x: T) => DurationSec | null,
) => sumNullable(items.filter((x) => inColumn(x.day, c)).map(value))

/** Catégorie de chaque tâche (celle de sa section ; la 1re catégorie active si absente). */
async function taskCategories(taskIds: readonly string[], categories: readonly Category[]) {
  const tasks = new Map(
    (await db.tasks.bulkGet([...new Set(taskIds)]))
      .filter((t): t is Task => !!t)
      .map((t) => [t.id, t]),
  )
  const sections = new Map(
    (await db.sections.bulkGet([...new Set([...tasks.values()].map((t) => t.sectionId))]))
      .filter((s): s is Section => !!s)
      .map((s) => [s.id, s]),
  )
  const fallback = defaultCategory(categories)?.id ?? null
  const categoryOf = (taskId: string) => {
    const section = sections.get(tasks.get(taskId)?.sectionId ?? '')
    return section ? sectionCategoryId(section, categories) : fallback
  }
  return { tasks, categoryOf }
}

// ---------- Bilan sur une période ----------

export interface ReportColumn extends PeriodColumn {
  real: DurationSec | null
  budget: DurationSec | null
  /** La colonne contient aujourd'hui. */
  isCurrent: boolean
}

export interface ReportProjectRow {
  project: Project
  color: ProjectColor
  deleted: boolean
  real: DurationSec | null
  planned: DurationSec | null
  /** Part du réel de la période, en %. */
  sharePct: number | null
}

export interface PeriodReport {
  isEmpty: boolean
  /** Une session en cours compte dans cette période. */
  live: boolean
  real: DurationSec | null
  /** Budget de la période = somme des budgets du jour (jamais filtré par catégorie). */
  budget: DurationSec | null
  /** Temps réel par catégorie (seulement celles qui ont du temps). */
  categories: CategoryShare[]
  columns: ReportColumn[]
  defaultSelected: number
  projects: ReportProjectRow[]
}

/**
 * Bilan d'une période. `hiddenCategoryIds` : catégories décochées dans le filtre (leur temps
 * réel et prévu ne compte pas ; le budget reste entier).
 */
export async function getPeriodReport(
  period: Period,
  granularity: Granularity,
  hiddenCategoryIds: readonly string[],
  now: Timestamp,
): Promise<PeriodReport> {
  const days = periodDays(period)
  const todayDay = toDay(now)
  const hidden = new Set(hiddenCategoryIds)
  const categories = await listCategories()
  const allEntries = await listRealEntries(days, now)
  const allPlans = await db.taskDayPlans.where('day').anyOf(days).toArray()
  const budgets = await db.dailyBudgets.bulkGet(days)
  const { tasks, categoryOf } = await taskCategories(
    [...allEntries.map((e) => e.taskId), ...allPlans.map((p) => p.taskId)],
    categories,
  )
  const shown = (taskId: string) => !hidden.has(categoryOf(taskId) ?? '')
  const entries = allEntries.filter((e) => shown(e.taskId))
  const plans = allPlans.filter((p) => shown(p.taskId))
  const budgetDays = days.map((day, i) => ({ day, durationSec: budgets[i]?.durationSec ?? null }))

  const columns: ReportColumn[] = periodColumns(period, granularity).map((c) => ({
    ...c,
    real: sumIn(entries, c, (e) => e.durationSec),
    budget: sumIn(budgetDays, c, (b) => b.durationSec),
    isCurrent: inColumn(todayDay, c),
  }))
  const real = sumNullable(entries.map((e) => e.durationSec))

  const allProjects = await db.projects.toArray()
  const colors = projectColorMap(allProjects)
  const projectOf = (taskId: string) => tasks.get(taskId)?.projectId
  const projects = allProjects
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
    .map((project): ReportProjectRow => {
      const own = entries.filter((e) => projectOf(e.taskId) === project.id)
      const ownReal = sumNullable(own.map((e) => e.durationSec))
      return {
        project,
        color: colors.get(project.id)!,
        deleted: project.deletedAt !== null,
        real: ownReal,
        planned: sumNullable(
          plans.filter((p) => projectOf(p.taskId) === project.id).map((p) => p.durationSec),
        ),
        sharePct: pct(ownReal, real),
      }
    })
    .filter((p) => p.real !== null || p.planned !== null)

  const budget = sumNullable(budgetDays.map((b) => b.durationSec))
  const current = await getCurrentSession()
  return {
    isEmpty: real === null && budget === null && projects.length === 0,
    live: !!current && days.includes(current.day),
    real,
    budget,
    categories: groupShares(
      entries.map((e) => ({ categoryId: categoryOf(e.taskId), realSec: e.durationSec })),
      categories,
    ),
    columns,
    defaultSelected: defaultSelection(
      columns.map((c) => ({
        highlight: c.isCurrent,
        hasData: c.real !== null || c.budget !== null,
      })),
    ),
    projects,
  }
}

// ---------- Bilan d'un projet sur une période ----------

export interface ProjectReportRow extends PeriodColumn {
  real: DurationSec | null
  planned: DurationSec | null
  isCurrent: boolean
}

export interface ProjectReportTask {
  task: Task
  real: DurationSec | null
  archived: boolean
}

export interface ProjectReportSection {
  section: Section
  /** Catégorie affichée à côté du nom, sauf la catégorie par défaut. */
  categoryName: string | null
  real: DurationSec | null
  /** Part du réel du projet sur la période, en %. */
  sharePct: number | null
  progress: string | null
  tasks: ProjectReportTask[]
}

export interface ProjectPeriodReport {
  project: Project
  color: ProjectColor
  /** Période réelle (pour « toute la vie du projet » : du premier jour utile à aujourd'hui). */
  period: Period
  /** Une ligne par jour, par semaine ou par mois. */
  granularity: Granularity
  real: DurationSec | null
  planned: DurationSec | null
  /** Part du projet dans le réel de toute la période (tous projets), en %. */
  sharePct: number | null
  rows: ProjectReportRow[]
  /** Fin de période à venir sans rien de prévu : résumée en une phrase au lieu de lignes vides. */
  upcoming: { start: Day; end: Day } | null
  sections: ProjectReportSection[]
}

/**
 * Bilan d'un projet sur une période (lot 27). `period.kind === 'all'` : toute la vie du projet,
 * de sa date de début (ou de son premier temps réel ou prévu) jusqu'à aujourd'hui, ou au
 * dernier jour prévu s'il est plus tard. `granularity` absente : selon la période.
 */
export async function getProjectPeriodReport(
  projectId: string,
  requested: Period,
  granularity: Granularity | null,
  hiddenCategoryIds: readonly string[],
  now: Timestamp,
): Promise<ProjectPeriodReport | null> {
  const project = await db.projects.get(projectId)
  if (!project) return null
  const todayDay = toDay(now)
  const hidden = new Set(hiddenCategoryIds)
  const categories = await listCategories()
  const fallback = defaultCategory(categories)?.id ?? null
  const colors = projectColorMap(await db.projects.toArray())
  const sections = (await db.sections.where('projectId').equals(projectId).toArray()).sort(
    (a, b) => a.order - b.order || a.createdAt - b.createdAt,
  )
  const sectionById = new Map(sections.map((s) => [s.id, s]))
  const tasks = (await db.tasks.where('projectId').equals(projectId).toArray()).sort(byTaskOrder)
  const categoryOfTask = (t: Task) => {
    const s = sectionById.get(t.sectionId)
    return s ? sectionCategoryId(s, categories) : fallback
  }
  const shownTasks = tasks.filter((t) => !hidden.has(categoryOfTask(t) ?? ''))
  const ids = new Set(shownTasks.map((t) => t.id))
  const allEntries: RealEntry[] = await listRealEntriesForTasks([...ids], now)
  const allPlans = await db.taskDayPlans.filter((p) => ids.has(p.taskId)).toArray()

  let period = requested
  if (requested.kind === 'all') {
    const known = [
      todayDay,
      ...(project.startDate ? [project.startDate] : []),
      ...allEntries.map((e) => e.day),
      ...allPlans.map((p) => p.day),
    ].sort()
    period = {
      kind: 'all',
      start: known[0],
      end: [todayDay, ...allPlans.map((p) => p.day)].sort().at(-1)!,
    }
  }
  const inPeriod = (day: Day) => period.start <= day && day <= period.end
  const entries = allEntries.filter((e) => inPeriod(e.day))
  const plans = allPlans.filter((p) => inPeriod(p.day))
  const real = sumNullable(entries.map((e) => e.durationSec))

  const rowGranularity = granularity ?? defaultGranularity(period)
  const rows: ProjectReportRow[] = periodColumns(period, rowGranularity).map((c) => ({
    ...c,
    real: sumIn(entries, c, (e) => e.durationSec),
    planned: sumIn(plans, c, (p) => p.durationSec),
    isCurrent: inColumn(todayDay, c),
  }))
  // Lignes à venir sans prévu, en fin de période : une seule phrase.
  let cut = rows.length
  while (cut > 0 && rows[cut - 1].start > todayDay && rows[cut - 1].planned === null) cut--
  const upcoming = cut < rows.length ? { start: rows[cut].start, end: rows.at(-1)!.end } : null

  // Part du projet dans tout le réel de la période (mêmes catégories).
  const periodReal = await getPeriodRealTotal(period, hidden, categories, now)

  const realByTask = new Map<string, DurationSec>()
  for (const e of entries) realByTask.set(e.taskId, (realByTask.get(e.taskId) ?? 0) + e.durationSec)
  const reportSections = sections
    .filter((s) => !hidden.has(sectionCategoryId(s, categories) ?? ''))
    .map((section): ProjectReportSection => {
      const sectionTasks = shownTasks
        .filter((t) => t.sectionId === section.id && realByTask.has(t.id))
        .map((task) => ({
          task,
          real: realByTask.get(task.id)!,
          archived: task.status === 'archived',
        }))
      const sectionReal = sumNullable(sectionTasks.map((t) => t.real))
      const categoryId = sectionCategoryId(section, categories)
      return {
        section,
        categoryName:
          categoryId && categoryId !== fallback
            ? (categories.find((c) => c.id === categoryId)?.name ?? null)
            : null,
        real: sectionReal,
        sharePct: pct(sectionReal, real),
        progress: section.progress,
        tasks: sectionTasks,
      }
    })
    .filter((s) => s.real !== null)

  return {
    project,
    color: colors.get(projectId)!,
    period,
    granularity: rowGranularity,
    real,
    planned: sumNullable(plans.map((p) => p.durationSec)),
    sharePct: pct(real, periodReal),
    rows: rows.slice(0, cut),
    upcoming,
    sections: reportSections,
  }
}

/** Réel de tous les projets sur la période, sans les catégories masquées. */
async function getPeriodRealTotal(
  period: Period,
  hidden: ReadonlySet<string>,
  categories: readonly Category[],
  now: Timestamp,
): Promise<DurationSec | null> {
  const entries = await listRealEntries(periodDays(period), now)
  const { categoryOf } = await taskCategories(
    entries.map((e) => e.taskId),
    categories,
  )
  return sumNullable(
    entries.filter((e) => !hidden.has(categoryOf(e.taskId) ?? '')).map((e) => e.durationSec),
  )
}
