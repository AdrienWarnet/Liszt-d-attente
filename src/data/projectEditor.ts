import { monotonicNow } from './clock'
import { db } from './db'
import { ValidationError } from './errors'
import { ensureCategories, defaultCategory, sectionCategoryId } from './categories'
import { pickColor, projectColorMap, type ProjectColor } from './colors'
import { toDay, weekStart } from './dates'
import { effectiveGoal, setRecurringGoal } from './goals'
import { byTaskOrder, isArchived, purgeTask, taskHasTime } from './projects'
import { listRealEntriesForTasks } from './sessions'
import type { Day, DurationSec, Project, Section, Task, Timestamp } from './types'

// Écran d'édition du projet (lot 5) : tout est enregistré d'un bloc, en une transaction.
// Si une règle bloque (nom vide, temps enregistré…), rien n'est modifié.

export interface TaskDraft {
  /** Absent = nouvelle tâche. */
  id?: string
  label: string
  /** Tâche à archiver à l'enregistrement. */
  archive?: boolean
  /** Lot 26, au chargement : temps réel total de la tâche (`null` = aucun temps enregistré). */
  realSec?: DurationSec | null
}

export interface SectionDraft {
  /** Absent = nouvelle section. */
  id?: string
  name: string
  tasks: TaskDraft[]
  /** Section existante à archiver à l'enregistrement (lot 14). */
  archive?: boolean
  /** Lot 26 : catégorie (absente = la première catégorie active, ex. Piano). */
  categoryId?: string
  /** Lot 26, au chargement : une tâche archivée de la section a du temps (section non retirable). */
  archivedTasksHaveTime?: boolean
}

export interface ProjectDraft {
  /** Absent = nouveau projet. */
  id?: string
  name: string
  startDate: Day | null
  endDate: Day | null
  /** Lot 26 : couleur choisie (absente = la moins utilisée par les projets en cours). */
  color?: ProjectColor
  /** Sections dans l'ordre voulu ; une section ou une tâche active absente sera supprimée. */
  sections: SectionDraft[]
  /**
   * Lot 28 : objectif « toutes les semaines » en vigueur cette semaine (`null` = aucun).
   * Changé, il vaut à partir de cette semaine. Absent = on n'y touche pas.
   */
  goal?: DurationSec | null
}

/** Charge un projet existant dans le format de l'éditeur (tâches actives, sections non archivées). */
export async function loadProjectDraft(
  projectId: string,
  now: Timestamp = Date.now(),
): Promise<ProjectDraft | null> {
  const all = await db.projects.toArray()
  const project = all.find((p) => p.id === projectId)
  if (!project || project.deletedAt !== null) return null
  const categories = await db.categories.toArray()
  const sections = (await db.sections.where('projectId').equals(projectId).toArray())
    .filter((s) => !isArchived(s))
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
  const allTasks = await db.tasks.where('projectId').equals(projectId).toArray()
  const tasks = allTasks.filter((t) => t.status === 'active').sort(byTaskOrder)
  // Lot 26 : temps réel de chaque tâche, toutes dates confondues.
  const realSec = new Map<string, DurationSec>()
  for (const e of await listRealEntriesForTasks(
    allTasks.map((t) => t.id),
    now,
  )) {
    realSec.set(e.taskId, (realSec.get(e.taskId) ?? 0) + e.durationSec)
  }
  const goal = effectiveGoal(
    await db.goals.where('key').equals(projectId).toArray(),
    projectId,
    weekStart(toDay(now)),
  ).recurring
  return {
    id: project.id,
    name: project.name,
    startDate: project.startDate,
    endDate: project.endDate,
    color: projectColorMap(all).get(project.id),
    goal,
    sections: sections.map((s) => ({
      id: s.id,
      name: s.name,
      categoryId: sectionCategoryId(s, categories) ?? undefined,
      archivedTasksHaveTime: allTasks.some(
        (t) => t.sectionId === s.id && t.status === 'archived' && realSec.has(t.id),
      ),
      tasks: tasks
        .filter((t) => t.sectionId === s.id)
        .map((t) => ({ id: t.id, label: t.label, realSec: realSec.get(t.id) ?? null })),
    })),
  }
}

/**
 * Enregistre le projet, ses sections et ses tâches.
 * - Lignes vides ignorées (tâche sans libellé, section sans nom ni tâche).
 * - Section sans nom mais avec des tâches : refus `sectionNameRequired`.
 * - Section ou tâche active retirée : supprimée si aucun temps n'y est enregistré, sinon
 *   refus `hasTime` (détails = libellés concernés) ; on peut l'archiver à la place.
 * - Les tâches archivées n'apparaissent pas dans l'éditeur et ne sont pas touchées
 *   (sauf si leur section est retirée).
 * - Lot 14 : les sections archivées n'apparaissent pas non plus et ne sont jamais
 *   supprimées ; une section marquée `archive` est archivée (ses tâches restent telles quelles).
 * Renvoie l'identifiant du projet.
 */
export async function saveProjectDraft(
  draft: ProjectDraft,
  now: Timestamp = Date.now(),
): Promise<string> {
  const name = draft.name.trim()
  if (name === '') throw new ValidationError('nameRequired')
  const startDate = draft.startDate || null
  const endDate = draft.endDate || null
  if (startDate && endDate && endDate < startDate) throw new ValidationError('endBeforeStart')

  // Nettoyage des lignes vides.
  const sections = draft.sections
    .map((s) => ({
      ...s,
      name: s.name.trim(),
      tasks: s.tasks.map((t) => ({ ...t, label: t.label.trim() })).filter((t) => t.label !== ''),
    }))
    .filter((s) => s.name !== '' || s.tasks.length > 0 || s.id)
  if (sections.some((s) => s.name === '')) throw new ValidationError('sectionNameRequired')

  return db.transaction(
    'rw',
    [
      db.projects,
      db.categories,
      db.sections,
      db.tasks,
      db.sessionTasks,
      db.timeSegments,
      db.manualEntries,
      db.taskDayPlans,
      db.sectionPlacements,
      db.goals,
    ],
    async () => {
      // Projet.
      let project: Project
      const allProjects = await db.projects.toArray()
      if (draft.id) {
        const current = allProjects.find((p) => p.id === draft.id)
        if (!current || current.deletedAt !== null) throw new ValidationError('notFound')
        const color = draft.color ?? projectColorMap(allProjects).get(current.id)
        project = { ...current, name, startDate, endDate, color }
        await db.projects.put(project)
      } else {
        project = {
          id: crypto.randomUUID(),
          name,
          startDate,
          endDate,
          deletedAt: null,
          color: draft.color ?? pickColor(allProjects),
          createdAt: monotonicNow(),
        }
        await db.projects.add(project)
      }

      const existingSections = await db.sections.where('projectId').equals(project.id).toArray()
      const existingTasks = await db.tasks.where('projectId').equals(project.id).toArray()
      const keptSectionIds = new Set(sections.map((s) => s.id).filter(Boolean))
      const keptTaskIds = new Set(sections.flatMap((s) => s.tasks.map((t) => t.id)).filter(Boolean))

      // Suppressions : tâches actives retirées et sections retirées (avec toutes leurs tâches).
      // Les sections archivées, absentes de l'éditeur, ne sont pas « retirées ».
      const removedSections = existingSections.filter(
        (s) => !keptSectionIds.has(s.id) && !isArchived(s),
      )
      const archivedSectionIds = new Set(existingSections.filter(isArchived).map((s) => s.id))
      const removedTasks = existingTasks.filter(
        (t) =>
          removedSections.some((s) => s.id === t.sectionId) ||
          (t.status === 'active' && !keptTaskIds.has(t.id) && !archivedSectionIds.has(t.sectionId)),
      )
      const blocked: string[] = []
      for (const t of removedTasks) if (await taskHasTime(t.id)) blocked.push(t.label)
      if (blocked.length > 0) throw new ValidationError('hasTime', blocked)
      for (const t of removedTasks) await purgeTask(t.id)
      for (const s of removedSections) {
        await db.sectionPlacements.where('sectionId').equals(s.id).delete()
        await db.sections.delete(s.id)
      }

      // Sections et tâches gardées ou nouvelles, dans l'ordre de l'éditeur.
      const categories = await ensureCategories()
      const fallbackCategory = defaultCategory(categories)!.id
      for (const [order, s] of sections.entries()) {
        let section: Section
        const current = s.id ? existingSections.find((x) => x.id === s.id) : undefined
        if (current) {
          section = {
            ...current,
            name: s.name,
            order,
            categoryId: s.categoryId ?? current.categoryId ?? fallbackCategory,
            ...(s.archive ? { archivedAt: now } : {}),
          }
          await db.sections.put(section)
        } else {
          section = {
            id: crypto.randomUUID(),
            projectId: project.id,
            name: s.name,
            progress: null,
            order,
            categoryId: s.categoryId ?? fallbackCategory,
            createdAt: monotonicNow(),
          }
          await db.sections.add(section)
        }
        for (const [taskOrder, t] of s.tasks.entries()) {
          const existing = t.id ? existingTasks.find((x) => x.id === t.id) : undefined
          const archive = t.archive === true
          if (existing) {
            const next: Task = {
              ...existing,
              label: t.label,
              sectionId: section.id,
              order: taskOrder,
              ...(archive ? { status: 'archived', archivedAt: now } : {}),
            }
            await db.tasks.put(next)
          } else {
            await db.tasks.add({
              id: crypto.randomUUID(),
              sectionId: section.id,
              projectId: project.id,
              label: t.label,
              order: taskOrder,
              status: archive ? 'archived' : 'active',
              archivedAt: archive ? now : null,
              createdAt: monotonicNow(),
            })
          }
        }
      }

      // Lot 28 : un objectif changé vaut à partir de cette semaine (pas de rétroactivité).
      if (draft.goal !== undefined) {
        const ws = weekStart(toDay(now))
        const rows = await db.goals.where('key').equals(project.id).toArray()
        if (effectiveGoal(rows, project.id, ws).recurring !== draft.goal)
          await setRecurringGoal(project.id, ws, draft.goal)
      }
      return project.id
    },
  )
}
