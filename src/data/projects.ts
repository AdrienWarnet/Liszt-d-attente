import { monotonicNow } from './clock'
import { db } from './db'
import { ValidationError } from './errors'
import type { Day, DurationSec, Project, Section, SectionKind, Task, Timestamp } from './types'

// ---------- Couleurs de projet ----------

export const PROJECT_COLORS = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'] as const
export type ProjectColor = (typeof PROJECT_COLORS)[number]

const byCreation = (a: { createdAt: number; id: string }, b: { createdAt: number; id: string }) =>
  a.createdAt - b.createdAt || a.id.localeCompare(b.id)

/**
 * Ordre des tâches (lot 18) : rang choisi dans l'écran d'édition, puis celles sans rang
 * (créées ailleurs ou avant le lot 18) par date de création.
 */
export const byTaskOrder = (
  a: { order?: number; createdAt: number; id: string },
  b: { order?: number; createdAt: number; id: string },
) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || byCreation(a, b)

/**
 * Couleur de chaque projet selon son rang de création parmi TOUS les projets
 * (supprimés compris), modulo 6. Ne dépend jamais de l'ordre d'affichage.
 */
export function projectColorMap(allProjects: readonly Project[]): Map<string, ProjectColor> {
  const sorted = [...allProjects].sort(byCreation)
  return new Map(sorted.map((p, i) => [p.id, PROJECT_COLORS[i % PROJECT_COLORS.length]]))
}

export async function getProjectColors(): Promise<Map<string, ProjectColor>> {
  return projectColorMap(await db.projects.toArray())
}

// ---------- Archivage d'un projet ou d'une section (lot 13) ----------

/** Projet ou section archivé (champ absent dans les données d'avant le lot 13 = non). */
export const isArchived = (item: { archivedAt?: Timestamp | null }) => item.archivedAt != null

/** Tâche proposée dans les listes : active, dans une section et un projet non archivés. */
export const isTaskAvailable = (ctx: { task: Task; section: Section; project: Project }) =>
  ctx.task.status === 'active' && !isArchived(ctx.section) && !isArchived(ctx.project)

export async function archiveProject(id: string): Promise<void> {
  await getLiveProject(id)
  await db.projects.update(id, { archivedAt: Date.now() })
}

export async function reactivateProject(id: string): Promise<void> {
  await getLiveProject(id)
  await db.projects.update(id, { archivedAt: null })
}

export async function archiveSection(id: string): Promise<void> {
  if (!(await db.sections.get(id))) throw new ValidationError('notFound')
  await db.sections.update(id, { archivedAt: Date.now() })
}

export async function reactivateSection(id: string): Promise<void> {
  if (!(await db.sections.get(id))) throw new ValidationError('notFound')
  await db.sections.update(id, { archivedAt: null })
}

// ---------- Piano ou table (lot 16) ----------

/** Type d'une section ; absent (données d'avant le lot 16) = piano. */
export const sectionKind = (s: { kind?: SectionKind }): SectionKind => s.kind ?? 'piano'

/**
 * Temps « table » parmi des entrées de temps réel (tâches des sections de type table).
 * `null` s'il n'y en a pas.
 */
export async function tableRealSec(
  entries: readonly { taskId: string; durationSec: DurationSec }[],
): Promise<DurationSec | null> {
  if (entries.length === 0) return null
  const tasks = (await db.tasks.bulkGet([...new Set(entries.map((e) => e.taskId))])).filter(
    (t): t is Task => !!t,
  )
  const sections = new Map(
    (await db.sections.bulkGet([...new Set(tasks.map((t) => t.sectionId))]))
      .filter((s): s is Section => !!s)
      .map((s) => [s.id, s]),
  )
  const onTable = new Set(
    tasks.filter((t) => sectionKind(sections.get(t.sectionId) ?? {}) === 'table').map((t) => t.id),
  )
  const table = entries.filter((e) => onTable.has(e.taskId))
  return table.length > 0 ? table.reduce((sum, e) => sum + e.durationSec, 0) : null
}

// ---------- Validation ----------

function cleanName(name: string, code: 'nameRequired' | 'labelRequired'): string {
  const trimmed = name.trim()
  if (trimmed === '') throw new ValidationError(code)
  return trimmed
}

const cleanDate = (d: Day | null | undefined): Day | null => (d ? d : null)

function checkDates(startDate: Day | null, endDate: Day | null) {
  if (startDate !== null && endDate !== null && endDate < startDate) {
    throw new ValidationError('endBeforeStart')
  }
}

async function getLiveProject(projectId: string): Promise<Project> {
  const project = await db.projects.get(projectId)
  if (!project) throw new ValidationError('notFound')
  if (project.deletedAt !== null) throw new ValidationError('projectDeleted')
  return project
}

// ---------- Projets ----------

export interface ProjectInput {
  name: string
  startDate?: Day | null
  endDate?: Day | null
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const project: Project = {
    id: crypto.randomUUID(),
    name: cleanName(input.name, 'nameRequired'),
    startDate: cleanDate(input.startDate),
    endDate: cleanDate(input.endDate),
    deletedAt: null,
    createdAt: monotonicNow(),
  }
  checkDates(project.startDate, project.endDate)
  await db.projects.add(project)
  return project
}

export async function updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project> {
  const current = await getLiveProject(id)
  const next: Project = {
    ...current,
    name: patch.name === undefined ? current.name : cleanName(patch.name, 'nameRequired'),
    startDate: patch.startDate === undefined ? current.startDate : cleanDate(patch.startDate),
    endDate: patch.endDate === undefined ? current.endDate : cleanDate(patch.endDate),
  }
  checkDates(next.startDate, next.endDate)
  await db.projects.put(next)
  return next
}

/** Suppression logique : sections, tâches et temps restent en base. */
export async function deleteProject(id: string): Promise<void> {
  await getLiveProject(id)
  await db.projects.update(id, { deletedAt: Date.now() })
}

export async function getProject(id: string): Promise<Project | undefined> {
  return db.projects.get(id)
}

export interface ProjectSummary {
  project: Project
  color: ProjectColor
  activeTaskCount: number
  /** Lot 13 : projet archivé (listé à part, en bas de l'onglet Projets). */
  archived: boolean
}

/**
 * Projets non supprimés (archivés compris), par date de création, avec couleur et nombre
 * de tâches actives (hors sections archivées).
 */
export async function listProjects(): Promise<ProjectSummary[]> {
  const all = await db.projects.toArray()
  const colors = projectColorMap(all)
  const live = all.filter((p) => p.deletedAt === null).sort(byCreation)
  const archivedSections = new Set(
    (await db.sections.toArray()).filter(isArchived).map((s) => s.id),
  )
  const activeTasks = (await db.tasks.where('status').equals('active').toArray()).filter(
    (t) => !archivedSections.has(t.sectionId),
  )
  return live.map((project) => ({
    project,
    color: colors.get(project.id)!,
    activeTaskCount: activeTasks.filter((t) => t.projectId === project.id).length,
    archived: isArchived(project),
  }))
}

// ---------- Sections ----------

export async function createSection(projectId: string, name: string): Promise<Section> {
  const cleaned = cleanName(name, 'nameRequired')
  return db.transaction('rw', db.projects, db.sections, async () => {
    await getLiveProject(projectId)
    const siblings = await db.sections.where('projectId').equals(projectId).toArray()
    const section: Section = {
      id: crypto.randomUUID(),
      projectId,
      name: cleaned,
      progress: null,
      order: siblings.reduce((max, s) => Math.max(max, s.order), -1) + 1,
      createdAt: monotonicNow(),
    }
    await db.sections.add(section)
    return section
  })
}

export async function updateSection(
  id: string,
  patch: { name?: string; progress?: string | null },
): Promise<void> {
  const section = await db.sections.get(id)
  if (!section) throw new ValidationError('notFound')
  const changes: Partial<Section> = {}
  if (patch.name !== undefined) changes.name = cleanName(patch.name, 'nameRequired')
  if (patch.progress !== undefined) {
    const progress = patch.progress?.trim() ?? ''
    changes.progress = progress === '' ? null : progress
  }
  await db.sections.update(id, changes)
}

// ---------- Tâches ----------

export async function createTask(sectionId: string, label: string): Promise<Task> {
  const cleaned = cleanName(label, 'labelRequired')
  return db.transaction('rw', db.projects, db.sections, db.tasks, async () => {
    const section = await db.sections.get(sectionId)
    if (!section) throw new ValidationError('notFound')
    await getLiveProject(section.projectId)
    const task: Task = {
      id: crypto.randomUUID(),
      sectionId,
      projectId: section.projectId,
      label: cleaned,
      status: 'active',
      archivedAt: null,
      createdAt: monotonicNow(),
    }
    await db.tasks.add(task)
    return task
  })
}

export async function updateTask(id: string, patch: { label: string }): Promise<void> {
  const label = cleanName(patch.label, 'labelRequired')
  const count = await db.tasks.update(id, { label })
  if (count === 0 && !(await db.tasks.get(id))) throw new ValidationError('notFound')
}

export async function archiveTask(id: string): Promise<void> {
  await archiveTasks([id])
}

/** Archive plusieurs tâches en une seule transaction (revue de semaine). */
export async function archiveTasks(ids: readonly string[]): Promise<void> {
  const now = Date.now()
  await db.transaction('rw', db.tasks, async () => {
    for (const id of ids) {
      const task = await db.tasks.get(id)
      if (!task) throw new ValidationError('notFound')
      if (task.status === 'active')
        await db.tasks.update(id, { status: 'archived', archivedAt: now })
    }
  })
}

export async function reactivateTask(id: string): Promise<void> {
  const task = await db.tasks.get(id)
  if (!task) throw new ValidationError('notFound')
  await db.tasks.update(id, { status: 'active', archivedAt: null })
}

// ---------- Lectures groupées ----------

export interface SectionWithTasks {
  section: Section
  activeTasks: Task[]
  archivedTasks: Task[]
}

const sortSections = (sections: Section[]) =>
  sections.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)

/** Sections d'un projet dans l'ordre, avec leurs tâches actives et archivées (par création). */
export async function listSectionsWithTasks(projectId: string): Promise<SectionWithTasks[]> {
  const sections = sortSections(await db.sections.where('projectId').equals(projectId).toArray())
  const tasks = (await db.tasks.where('projectId').equals(projectId).toArray()).sort(byTaskOrder)
  return sections.map((section) => {
    const own = tasks.filter((t) => t.sectionId === section.id)
    return {
      section,
      activeTasks: own.filter((t) => t.status === 'active'),
      archivedTasks: own.filter((t) => t.status === 'archived'),
    }
  })
}

export interface ActiveTasksGroup {
  project: Project
  color: ProjectColor
  sections: { section: Section; tasks: Task[] }[]
}

/**
 * Tâches actives des projets non supprimés ni archivés, groupées projet → section
 * (sections archivées exclues, lot 13).
 * Toutes les sections sont présentes (même sans tâche) pour pouvoir en ajouter.
 */
export async function listActiveTasksGrouped(): Promise<ActiveTasksGroup[]> {
  const projects = (await listProjects()).filter((p) => !p.archived)
  const sections = (await db.sections.toArray()).filter((s) => !isArchived(s))
  const tasks = (await db.tasks.where('status').equals('active').toArray()).sort(byTaskOrder)
  return projects.map(({ project, color }) => ({
    project,
    color,
    sections: sortSections(sections.filter((s) => s.projectId === project.id)).map((section) => ({
      section,
      tasks: tasks.filter((t) => t.sectionId === section.id),
    })),
  }))
}

// ---------- Suppression d'une tâche ou d'une section sans temps (lot 3) ----------

/** Vrai si du temps est enregistré sur la tâche : chrono, correction ou ajout manuel. */
export async function taskHasTime(taskId: string): Promise<boolean> {
  if ((await db.manualEntries.where('taskId').equals(taskId).count()) > 0) return true
  const sessionTasks = await db.sessionTasks.where('taskId').equals(taskId).toArray()
  if (sessionTasks.some((st) => st.correctedDurationSec !== null)) return true
  return (await db.timeSegments.filter((s) => s.taskId === taskId).count()) > 0
}

/** Supprime une tâche et ce qui s'y rattache (jours prévus, place dans les sessions). */
export async function purgeTask(taskId: string) {
  await db.taskDayPlans.filter((p) => p.taskId === taskId).delete()
  await db.sessionTasks.where('taskId').equals(taskId).delete()
  await db.tasks.delete(taskId)
}

const deletionTables = () => [
  db.sections,
  db.tasks,
  db.sessionTasks,
  db.timeSegments,
  db.manualEntries,
  db.taskDayPlans,
  db.sectionPlacements,
]

/** Supprime une tâche créée par erreur. Refus (`hasTime`) si du temps y est enregistré. */
export async function deleteTask(taskId: string): Promise<void> {
  await db.transaction('rw', deletionTables(), async () => {
    if (!(await db.tasks.get(taskId))) throw new ValidationError('notFound')
    if (await taskHasTime(taskId)) throw new ValidationError('hasTime')
    await purgeTask(taskId)
  })
}

export interface SectionDeletionInfo {
  taskCount: number
  hasTime: boolean
}

export async function getSectionDeletionInfo(sectionId: string): Promise<SectionDeletionInfo> {
  const tasks = await db.tasks.where('sectionId').equals(sectionId).toArray()
  for (const t of tasks)
    if (await taskHasTime(t.id)) return { taskCount: tasks.length, hasTime: true }
  return { taskCount: tasks.length, hasTime: false }
}

/**
 * Supprime une section, ses tâches (actives et archivées), leurs jours prévus et
 * ses placements au planning. Refus (`hasTime`) si une de ses tâches a du temps.
 */
export async function deleteSection(sectionId: string): Promise<void> {
  await db.transaction('rw', deletionTables(), async () => {
    if (!(await db.sections.get(sectionId))) throw new ValidationError('notFound')
    const tasks = await db.tasks.where('sectionId').equals(sectionId).toArray()
    for (const t of tasks) if (await taskHasTime(t.id)) throw new ValidationError('hasTime')
    for (const t of tasks) await purgeTask(t.id)
    await db.sectionPlacements.where('sectionId').equals(sectionId).delete()
    await db.sections.delete(sectionId)
  })
}
