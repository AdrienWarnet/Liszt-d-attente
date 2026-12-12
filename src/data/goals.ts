import { listCategories, taskCategories } from './categories'
import { addDays, addWeeks, toDay, weekDays, weekStart } from './dates'
import { db } from './db'
import type { Period } from './period'
import { projectColorMap, type ProjectColor } from './projects'
import { listRealEntries } from './sessions'
import type { Category, DurationSec, Goal, Project, Timestamp, WeekStart } from './types'

// Lot 28 : objectifs de temps par semaine (lundi → dimanche), pour toute la musique et par
// projet. Indicatifs : jamais rouges, jamais bloquants. « Atteint » ne se dit que sur le
// temps réel ; le prévu dit seulement s'il permet d'y arriver.

/** Clé de l'objectif de toute la musique (les autres clés sont des ids de projet). */
export const GENERAL_GOAL = 'general'

export interface EffectiveGoal {
  /** Objectif de la semaine, `null` = pas d'objectif (0 compris). */
  goal: DurationSec | null
  /** Objectif « toutes les semaines » en vigueur cette semaine-là. */
  recurring: DurationSec | null
  /** Valeur « cette semaine seulement », `null` = comme d'habitude. */
  override: DurationSec | null
}

/**
 * Objectif d'une semaine : la valeur « cette semaine seulement » si elle existe, sinon le
 * dernier « toutes les semaines » commencé au plus tard cette semaine. Pas de rétroactivité :
 * avant le premier objectif fixé, il n'y en a pas.
 */
export function effectiveGoal(rows: readonly Goal[], key: string, ws: WeekStart): EffectiveGoal {
  let recurring: Goal | undefined
  let override: Goal | undefined
  for (const r of rows) {
    if (r.key !== key || r.weekStart > ws) continue
    if (r.kind === 'week') {
      if (r.weekStart === ws) override = r
    } else if (!recurring || r.weekStart > recurring.weekStart) recurring = r
  }
  const rec = recurring?.durationSec ?? null
  const ovr = override?.durationSec ?? null
  const goal = ovr ?? rec
  return { goal: goal ? goal : null, recurring: rec, override: ovr }
}

/**
 * « Toutes les semaines » à partir de `fromWeek` : remplace les réglages qui commençaient
 * plus tard (le nouvel objectif vaut pour toutes les semaines suivantes).
 */
export async function setRecurringGoal(
  key: string,
  fromWeek: WeekStart,
  durationSec: DurationSec | null,
): Promise<void> {
  await db.transaction('rw', db.goals, async () => {
    const rows = await db.goals.where('key').equals(key).toArray()
    const later = rows.filter((r) => r.kind === 'from' && r.weekStart >= fromWeek)
    await db.goals.bulkDelete(later.map((r) => [r.key, r.weekStart, r.kind] as const))
    const before = effectiveGoal(
      rows.filter((r) => r.weekStart < fromWeek),
      key,
      fromWeek,
    ).recurring
    if (durationSec === before) return
    await db.goals.put({ key, weekStart: fromWeek, kind: 'from', durationSec })
  })
}

/** « Cette semaine seulement » ; `null` = comme d'habitude, 0 = pas d'objectif cette semaine. */
export async function setWeekGoal(
  key: string,
  ws: WeekStart,
  durationSec: DurationSec | null,
): Promise<void> {
  if (durationSec === null) await db.goals.delete([key, ws, 'week'])
  else await db.goals.put({ key, weekStart: ws, kind: 'week', durationSec })
}

export type GoalStatus = 'reached' | 'onTrack' | 'short' | 'nothingPlanned' | 'missed'

export interface WeekGoal extends EffectiveGoal {
  /** `null` s'il n'y a pas d'objectif cette semaine. */
  status: GoalStatus | null
  /** Ce qu'il manque au prévu pour atteindre l'objectif (cas `short`). */
  missingSec: DurationSec | null
}

/**
 * Atteint = le temps réel y est. Sinon, semaine finie = `missed` ; en cours ou à venir : le
 * prévu y arrive, il en manque, ou rien n'est prévu.
 */
export function weekGoal(
  effective: EffectiveGoal,
  real: DurationSec | null,
  planned: DurationSec | null,
  finished: boolean,
): WeekGoal {
  const { goal } = effective
  const done = (status: GoalStatus | null, missingSec: DurationSec | null = null) => ({
    ...effective,
    status,
    missingSec,
  })
  if (goal === null) return done(null)
  if ((real ?? 0) >= goal) return done('reached')
  if (finished) return done('missed')
  if (planned === null) return done('nothingPlanned')
  if (planned >= goal) return done('onTrack')
  return done('short', goal - planned)
}

export const listGoals = () => db.goals.toArray()

/**
 * Objectif « toutes les semaines » réglé dans un projet ou une catégorie : vaut à partir de la
 * semaine en cours ; rien n'est écrit s'il ne change pas (un réglage futur reste en place).
 */
export async function setGoalFromThisWeek(
  key: string,
  durationSec: DurationSec | null,
  now: Timestamp,
): Promise<void> {
  const ws = weekStart(toDay(now))
  await db.transaction('rw', db.goals, async () => {
    const rows = await db.goals.where('key').equals(key).toArray()
    if (effectiveGoal(rows, key, ws).recurring !== durationSec)
      await setRecurringGoal(key, ws, durationSec)
  })
}

/** Objectifs « toutes les semaines » en vigueur cette semaine, par clé (absente = aucun). */
export async function currentRecurringGoals(now: Timestamp): Promise<Map<string, DurationSec>> {
  const ws = weekStart(toDay(now))
  const rows = await listGoals()
  const result = new Map<string, DurationSec>()
  for (const key of new Set(rows.map((r) => r.key))) {
    const { recurring } = effectiveGoal(rows, key, ws)
    if (recurring !== null) result.set(key, recurring)
  }
  return result
}

/**
 * Feuille d'objectif (Semaine, fiche du projet) : enregistre seulement ce qui a changé par
 * rapport à `before` (objectif de la semaine `ws` à l'ouverture de la feuille).
 */
export async function saveGoalSheet(
  key: string,
  ws: WeekStart,
  before: EffectiveGoal,
  recurring: DurationSec | null,
  override: DurationSec | null,
): Promise<void> {
  if (recurring !== before.recurring) await setRecurringGoal(key, ws, recurring)
  if (override !== before.override) await setWeekGoal(key, ws, override)
}

// ---------- Bilan ----------

export interface GoalWeek {
  weekStart: WeekStart
  goal: DurationSec
  real: DurationSec | null
  reached: boolean
  /** Semaine en cours (pas encore finie). */
  current: boolean
}

export interface GoalReportRow {
  key: string
  /** `null` pour toute la musique et pour une catégorie. */
  project: Project | null
  /** Lot 30 : objectif d'une catégorie (`null` sinon). */
  category: Category | null
  color: ProjectColor | null
  deleted: boolean
  /** Objectif habituel de la dernière semaine (affiché « 1:00 / sem. »), hors « cette semaine seulement ». */
  goal: DurationSec
  /** Semaines de la période qui avaient un objectif, jusqu'à la semaine en cours. */
  weeks: GoalWeek[]
  reachedCount: number
  /** Semaines comptées : finies, plus la semaine en cours si elle est déjà atteinte. */
  countedWeeks: number
}

/**
 * Objectifs d'une période du Bilan : chaque semaine qui touche la période (lundi → dimanche,
 * même si elle déborde), jusqu'à la semaine en cours. Le filtre par catégorie ne s'applique
 * pas : un objectif porte sur tout le temps du projet ou de la musique.
 */
export async function getGoalsReport(period: Period, now: Timestamp): Promise<GoalReportRow[]> {
  const rows = await listGoals()
  if (rows.length === 0) return []
  const todayWeek = weekStart(toDay(now))
  const last = period.end < todayWeek ? weekStart(period.end) : todayWeek
  const weeks: WeekStart[] = []
  for (let w = weekStart(period.start); w <= last; w = addWeeks(w, 1)) weeks.push(w)
  if (weeks.length === 0) return []

  const days = weeks.flatMap(weekDays)
  const entries = await listRealEntries(days, now)
  const tasks = await db.tasks.bulkGet([...new Set(entries.map((e) => e.taskId))])
  const projectOf = new Map(tasks.filter((t) => !!t).map((t) => [t!.id, t!.projectId]))
  const categoryOf = await taskCategories(entries.map((e) => e.taskId))
  const real = new Map<string, DurationSec>() // `${key}|${weekStart}`
  const add = (key: string, ws: WeekStart, sec: DurationSec) =>
    real.set(`${key}|${ws}`, (real.get(`${key}|${ws}`) ?? 0) + sec)
  for (const e of entries) {
    const ws = weekStart(e.day)
    add(GENERAL_GOAL, ws, e.durationSec)
    const projectId = projectOf.get(e.taskId)
    if (projectId) add(projectId, ws, e.durationSec)
    const categoryId = categoryOf.get(e.taskId)
    if (categoryId) add(categoryId, ws, e.durationSec)
  }

  const allProjects = await db.projects.toArray()
  const colors = projectColorMap(allProjects)
  const byCreation = [...allProjects].sort((a, b) => a.createdAt - b.createdAt)
  // Lot 30 : les catégories viennent juste après toute la musique, dans leur ordre.
  const categories = await listCategories()
  const keys = [GENERAL_GOAL, ...categories.map((c) => c.id), ...byCreation.map((p) => p.id)]
  const result: GoalReportRow[] = []
  for (const key of keys) {
    const goalWeeks: GoalWeek[] = []
    for (const ws of weeks) {
      const { goal } = effectiveGoal(rows, key, ws)
      if (goal === null) continue
      const r = real.get(`${key}|${ws}`) ?? null
      goalWeeks.push({
        weekStart: ws,
        goal,
        real: r,
        reached: (r ?? 0) >= goal,
        current: addDays(ws, 6) >= toDay(now),
      })
    }
    if (goalWeeks.length === 0) continue
    const category = categories.find((c) => c.id === key) ?? null
    const project = allProjects.find((p) => p.id === key) ?? null
    result.push({
      key,
      project,
      category,
      color: project ? colors.get(project.id)! : null,
      deleted: project ? project.deletedAt !== null : false,
      goal:
        effectiveGoal(rows, key, goalWeeks[goalWeeks.length - 1].weekStart).recurring ||
        goalWeeks[goalWeeks.length - 1].goal,
      weeks: goalWeeks,
      reachedCount: goalWeeks.filter((w) => w.reached).length,
      countedWeeks: goalWeeks.filter((w) => w.reached || !w.current).length,
    })
  }
  return result
}
