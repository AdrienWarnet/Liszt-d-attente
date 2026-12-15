import { currentRecurringGoals, getGoalsReport } from './goals'
import { useLiveQuery } from 'dexie-react-hooks'
import { getLastExportAt } from './backup'
import { listCategories, listCategoryRows } from './categories'
import { listFeedbacks } from './feedback'
import { db } from './db'
import {
  listActiveTasksGrouped,
  listProjects,
  listSectionsWithTasks,
  projectColorMap,
} from './projects'
import {
  getBannerState,
  getCurrentSession,
  getRealTimeByTask,
  getRunningSegment,
  getSessionView,
  listDaySessions,
  listHistory,
  listManualEntries,
} from './sessions'
import { getPeriodReport, getProjectPeriodReport } from './report'
import type { Granularity, Period } from './period'
import type { Day, Timestamp, WeekStart } from './types'
import { getDayOverview, getDayPlan, getDayTasks, getWeekOverview } from './week'
import { getYearRecap } from './yearRecap'

// Hooks de lecture : se mettent à jour seuls quand la base change.
// `undefined` = chargement en cours.

export function useProjects() {
  return useLiveQuery(listProjects)
}

export function useProject(id: string | undefined) {
  return useLiveQuery(async () => {
    if (!id) return null
    const all = await db.projects.toArray()
    const project = all.find((p) => p.id === id)
    if (!project) return null
    return { project, color: projectColorMap(all).get(id)! }
  }, [id])
}

// Lot 26 : catégories et projets (pour les couleurs déjà prises).
export function useCategories() {
  return useLiveQuery(listCategories)
}

export function useCategoryRows() {
  return useLiveQuery(listCategoryRows)
}

export function useAllProjects() {
  return useLiveQuery(() => db.projects.toArray())
}

export function useSectionsWithTasks(projectId: string | undefined) {
  return useLiveQuery(async () => (projectId ? listSectionsWithTasks(projectId) : []), [projectId])
}

export function useActiveTasksGrouped() {
  return useLiveQuery(listActiveTasksGrouped)
}

// ---------- Sessions et temps réel (4.1) ----------
// `now` change chaque seconde quand un chrono tourne : la requête est relancée.

export function useCurrentSession() {
  return useLiveQuery(getCurrentSession)
}

export function useRunningSegment() {
  return useLiveQuery(getRunningSegment)
}

export function useSessionView(sessionId: string | undefined, now: Timestamp) {
  return useLiveQuery(
    async () => (sessionId ? getSessionView(sessionId, now) : null),
    [sessionId, now],
  )
}

export function useHistory(now: Timestamp) {
  return useLiveQuery(() => listHistory(now), [now])
}

export function useRealTimeByTask(days: readonly Day[], now: Timestamp) {
  return useLiveQuery(() => getRealTimeByTask(days, now), [days.join(','), now])
}

// ---------- Semaine et temps prévu (3.1) ----------

export function useWeekOverview(weekStart: WeekStart, now: Timestamp) {
  return useLiveQuery(() => getWeekOverview(weekStart, now), [weekStart, now])
}

export function useDayOverview(day: Day, now: Timestamp) {
  return useLiveQuery(() => getDayOverview(day, now), [day, now])
}

export function useDayPlan(day: Day) {
  return useLiveQuery(() => getDayPlan(day), [day])
}

export function useBannerState(now: Timestamp) {
  return useLiveQuery(() => getBannerState(now), [now])
}

export function useManualEntries() {
  return useLiveQuery(() => listManualEntries())
}

// ---------- Bilan (6.2, 6.3) ----------

export function usePeriodReport(
  period: Period,
  granularity: Granularity,
  hiddenCategoryIds: readonly string[],
  now: Timestamp,
) {
  return useLiveQuery(
    () => getPeriodReport(period, granularity, hiddenCategoryIds, now),
    [period.kind, period.start, period.end, granularity, hiddenCategoryIds.join(','), now],
  )
}

export function useProjectPeriodReport(
  projectId: string | undefined,
  period: Period,
  granularity: Granularity | null,
  hiddenCategoryIds: readonly string[],
  now: Timestamp,
) {
  return useLiveQuery(
    async () =>
      projectId
        ? getProjectPeriodReport(projectId, period, granularity, hiddenCategoryIds, now)
        : null,
    [
      projectId,
      period.kind,
      period.start,
      period.end,
      granularity,
      hiddenCategoryIds.join(','),
      now,
    ],
  )
}

export function useLastExportAt() {
  return useLiveQuery(getLastExportAt)
}

// ---------- Retours (lot 20) ----------

export function useFeedbacks() {
  return useLiveQuery(listFeedbacks)
}

export function useDayTasks(day: Day, now: Timestamp) {
  return useLiveQuery(() => getDayTasks(day, now), [day, now])
}

export function useDaySessions(day: Day, now: Timestamp) {
  return useLiveQuery(() => listDaySessions(day, now), [day, now])
}

// Lot 28 : objectifs.
/** Lot 30 : objectifs « toutes les semaines » en vigueur cette semaine, par clé. */
export function useCurrentGoals(now: Timestamp) {
  return useLiveQuery(() => currentRecurringGoals(now), [now])
}

export function useGoalsReport(period: Period, now: Timestamp) {
  return useLiveQuery(
    () => getGoalsReport(period, now),
    [period.kind, period.start, period.end, now],
  )
}

// Lot 35 : « Liszt de l'année ». `drawValue` : tirage du titre du soir, fixé à l'ouverture
// (le titre ne change pas si la base bouge pendant la story).
export function useYearRecap(year: number, drawValue: number) {
  return useLiveQuery(
    () => getYearRecap(year, Date.now(), { draw: () => drawValue }),
    [year, drawValue],
  )
}
