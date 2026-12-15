import { listCategories, taskCategories } from './categories'
import { projectColorMap, type ProjectColor } from './colors'
import { addDays, parseDay, toDay } from './dates'
import { db } from './db'
import { FEEDBACK_REPLIES, getFeedbackReply, type FeedbackReply } from './feedbackReplies'
import { getGoalsReport } from './goals'
import { dayCount } from './period'
import { taskDuration } from './sessions'
import type { Day, DurationSec, Project, Session, Task, TimeSegment, Timestamp } from './types'

// Lot 34 : « Liszt de l'année », récap annuel calculé sur le téléphone depuis la base locale.
// Stats du 1er janvier jusqu'à aujourd'hui (31 décembre pour une année finie). Une stat vide
// vaut `null` : son écran est masqué. Pas de stat par tâche (décision PO du 15/12/2026).

/** 2e concerto pour piano de Rachmaninov : 33 min. */
export const RACHMANINOV_SEC = 33 * 60
/** En dessous de 80 concertos (44 h), on compte en Préludes en do majeur de Bach (BWV 846). */
export const RACHMANINOV_MIN_COUNT = 80
/** Prélude en do majeur de Bach : 2 min retenues. */
export const BACH_SEC = 2 * 60
export const TOP_PROJECTS = 5
/** Moments de la journée, par heure de début du chrono : matin < 12 h ≤ après-midi < 18 h ≤ soir. */
export const MOMENTS = ['morning', 'afternoon', 'evening'] as const
export type DayMoment = (typeof MOMENTS)[number]
const AFTERNOON_HOUR = 12
const EVENING_HOUR = 18
/** Traits de personnalité : seuils de la spec. */
export const STREAK_TRAIT_DAYS = 7
export const MARATHON_TRAIT_SEC = 3600
export const EXPLORER_TRAIT_PROJECTS = 5
export const MAX_TRAITS = 2

export interface TotalStat {
  sec: DurationSec
  comparison: { piece: 'rachmaninov' | 'bach'; count: number } | null
}

export interface DaysStat {
  /** Jours avec du temps réel. */
  played: number
  /** Premier jour joué de l'année (« depuis le 8 nov. »). */
  since: Day
  /** Jours du premier jour joué jusqu'à aujourd'hui (ou au 31/12), inclus. */
  span: number
  /** Plus longue suite de jours joués d'affilée. */
  longestStreak: number
  /** Lot 35 : jours joués, dans l'ordre (clavier des jours de la story). */
  playedDays: Day[]
}

export interface ProjectShare {
  project: Project
  color: ProjectColor
  sec: DurationSec
  /** Part du temps total de l'année, en % arrondi. */
  percent: number
}

export interface TopProjectStat extends ProjectShare {
  /** Sessions où le projet a du temps (les ajouts manuels ne sont pas des sessions). */
  sessions: number
}

export interface CategoryShareStat {
  categoryId: string
  name: string
  sec: DurationSec
  percent: number
}

export interface MomentsStat {
  /** Temps des chronos par moment, selon l'heure de début de chaque chrono. */
  sec: Record<DayMoment, DurationSec>
  percent: Record<DayMoment, number>
  /** Moment au plus grand temps (à égalité, le plus tôt dans la journée). */
  favorite: DayMoment
}

export interface WeekdayStat {
  /** 0 = lundi … 6 = dimanche. */
  weekday: number
  sec: DurationSec
}

export interface RecordsStat {
  /** Session la plus longue (temps de ses tâches, corrections comprises). */
  longestSession: { sec: DurationSec; day: Day } | null
  /** Jour au plus grand temps réel. */
  bestDay: { sec: DurationSec; day: Day }
}

export type BudgetStat =
  /** Réel de l'année au-dessus du total des budgets saisis. */
  | { kind: 'aboveTotal'; aboveSec: DurationSec }
  /** Budget dépassé au moins un jour sur deux parmi les jours avec un budget saisi. */
  | { kind: 'daysAbove'; daysAbove: number; budgetDays: number }

export type PersonalityTitle =
  'morning' | 'afternoon' | 'eveningNocturne' | 'eveningOwl' | 'noSchedule'

export type PersonalityTrait =
  | { kind: 'streak'; days: number }
  | { kind: 'marathon'; averageSessionSec: DurationSec }
  | { kind: 'obsession'; project: Project; percent: number }
  | { kind: 'explorer'; projects: number }

export interface PersonalityStat {
  title: PersonalityTitle
  traits: PersonalityTrait[]
}

export interface YearRecap {
  year: number
  /** 1er janvier. */
  start: Day
  /** Aujourd'hui, ou le 31 décembre pour une année finie. */
  end: Day
  total: TotalStat | null
  days: DaysStat | null
  topProjects: ProjectShare[] | null
  topProject: TopProjectStat | null
  /** `null` si moins de 2 catégories ont du temps. */
  categories: CategoryShareStat[] | null
  moments: MomentsStat | null
  favoriteWeekday: WeekdayStat | null
  records: RecordsStat | null
  /** Semaines où un objectif (général, catégorie ou projet) est atteint ; `null` si aucune. */
  goalsReached: number | null
  budget: BudgetStat | null
  personality: PersonalityStat | null
  feedbacks: { sent: number; done: number } | null
}

export interface YearRecapOptions {
  /** Tirage du titre du soir (Nocturne / Chouette), entre 0 et 1. */
  draw?: () => number
  replies?: Readonly<Record<string, FeedbackReply>>
}

// ---------- Fonctions pures ----------

const percentOf = (sec: number, total: number) => Math.round((sec / total) * 100)

/** Comparaison du temps total : en concertos de Rachmaninov, sinon en Préludes de Bach. */
export function totalComparison(sec: DurationSec): TotalStat['comparison'] {
  const concertos = Math.floor(sec / RACHMANINOV_SEC)
  if (concertos >= RACHMANINOV_MIN_COUNT) return { piece: 'rachmaninov', count: concertos }
  const preludes = Math.floor(sec / BACH_SEC)
  return preludes > 0 ? { piece: 'bach', count: preludes } : null
}

/** Plus longue suite de jours consécutifs (jours triés ou non, sans doublon requis). */
export function longestStreak(days: readonly Day[]): number {
  const sorted = [...new Set(days)].sort()
  let best = 0
  let run = 0
  let previous: Day | null = null
  for (const day of sorted) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return best
}

export function momentOf(ms: Timestamp): DayMoment {
  const hour = new Date(ms).getHours()
  if (hour < AFTERNOON_HOUR) return 'morning'
  return hour < EVENING_HOUR ? 'afternoon' : 'evening'
}

/** Titre : moment qui a plus de 50 % du temps des chronos ; le soir, au hasard entre deux titres. */
export function personalityTitle(moments: MomentsStat, draw: () => number): PersonalityTitle {
  const total = MOMENTS.reduce((t, m) => t + moments.sec[m], 0)
  const major = MOMENTS.find((m) => moments.sec[m] * 2 > total)
  if (major === 'morning') return 'morning'
  if (major === 'afternoon') return 'afternoon'
  if (major === 'evening') return draw() < 0.5 ? 'eveningNocturne' : 'eveningOwl'
  return 'noSchedule'
}

/** Traits, par priorité, 2 au plus. */
export function personalityTraits(input: {
  longestStreak: number
  averageSessionSec: DurationSec | null
  topProject: ProjectShare | null
  totalSec: DurationSec
  projectCount: number
}): PersonalityTrait[] {
  const traits: PersonalityTrait[] = []
  if (input.longestStreak >= STREAK_TRAIT_DAYS)
    traits.push({ kind: 'streak', days: input.longestStreak })
  if (input.averageSessionSec !== null && input.averageSessionSec >= MARATHON_TRAIT_SEC)
    traits.push({ kind: 'marathon', averageSessionSec: input.averageSessionSec })
  if (input.topProject && input.topProject.sec * 2 >= input.totalSec)
    traits.push({
      kind: 'obsession',
      project: input.topProject.project,
      percent: input.topProject.percent,
    })
  if (input.projectCount >= EXPLORER_TRAIT_PROJECTS)
    traits.push({ kind: 'explorer', projects: input.projectCount })
  return traits.slice(0, MAX_TRAITS)
}

/** Budget : au-dessus du total d'abord, sinon dépassé au moins un jour sur deux, sinon rien. */
export function budgetStat(
  budgets: readonly { day: Day; durationSec: DurationSec }[],
  realByDay: ReadonlyMap<Day, DurationSec>,
  totalSec: DurationSec,
): BudgetStat | null {
  if (budgets.length === 0) return null
  const budgetTotal = budgets.reduce((t, b) => t + b.durationSec, 0)
  if (totalSec > budgetTotal) return { kind: 'aboveTotal', aboveSec: totalSec - budgetTotal }
  const daysAbove = budgets.filter((b) => (realByDay.get(b.day) ?? 0) > b.durationSec).length
  return daysAbove * 2 >= budgets.length
    ? { kind: 'daysAbove', daysAbove, budgetDays: budgets.length }
    : null
}

/** Garde la plus grande valeur ; à égalité, la première rencontrée. */
function maxBy<T>(items: readonly T[], value: (item: T) => number): T | null {
  let best: T | null = null
  for (const item of items) if (best === null || value(item) > value(best)) best = item
  return best
}

const sumValues = (map: ReadonlyMap<unknown, number>) =>
  [...map.values()].reduce((t, v) => t + v, 0)
const add = <K>(map: Map<K, number>, key: K, sec: number) => map.set(key, (map.get(key) ?? 0) + sec)

// ---------- Lecture de la base ----------

interface Entry {
  taskId: string
  day: Day
  sec: DurationSec
  /** `null` pour un ajout manuel. */
  sessionId: string | null
}

const empty = (year: number, start: Day, end: Day): YearRecap => ({
  year,
  start,
  end,
  total: null,
  days: null,
  topProjects: null,
  topProject: null,
  categories: null,
  moments: null,
  favoriteWeekday: null,
  records: null,
  goalsReached: null,
  budget: null,
  personality: null,
  feedbacks: null,
})

/**
 * Récap de l'année `year` vu le jour de `now` : temps réel (sessions rattachées à leur jour
 * de démarrage + ajouts manuels), tâches archivées et projets supprimés compris.
 */
export async function getYearRecap(
  year: number,
  now: Timestamp,
  options: YearRecapOptions = {},
): Promise<YearRecap> {
  const start = `${year}-01-01`
  const yearEnd = `${year}-12-31`
  const todayDay = toDay(now)
  const end = todayDay < yearEnd ? todayDay : yearEnd
  if (end < start) return empty(year, start, end)

  const sessions = await db.sessions.where('day').between(start, end, true, true).toArray()
  const sessionById = new Map(sessions.map((s) => [s.id, s]))
  const sessionTasks = await db.sessionTasks
    .where('sessionId')
    .anyOf([...sessionById.keys()])
    .toArray()
  const segments = await db.timeSegments.filter((s) => sessionById.has(s.sessionId)).toArray()
  const segmentsByKey = new Map<string, TimeSegment[]>()
  for (const s of segments) {
    const key = `${s.sessionId}|${s.taskId}`
    segmentsByKey.set(key, [...(segmentsByKey.get(key) ?? []), s])
  }

  const entries: Entry[] = []
  for (const st of sessionTasks) {
    const sec = taskDuration(st, segmentsByKey.get(`${st.sessionId}|${st.taskId}`) ?? [], now)
    if (sec)
      entries.push({
        taskId: st.taskId,
        day: sessionById.get(st.sessionId)!.day,
        sec,
        sessionId: st.sessionId,
      })
  }
  const manual = await db.manualEntries.where('day').between(start, end, true, true).toArray()
  for (const m of manual)
    if (m.durationSec > 0)
      entries.push({ taskId: m.taskId, day: m.day, sec: m.durationSec, sessionId: null })

  const recap = empty(year, start, end)
  recap.feedbacks = await feedbackStat(start, end, options.replies ?? FEEDBACK_REPLIES)
  const goals = await getGoalsReport({ kind: 'custom', start, end }, now)
  const reached = goals.reduce((t, g) => t + g.reachedCount, 0)
  recap.goalsReached = reached > 0 ? reached : null
  if (entries.length === 0) return recap

  // Temps total et jours
  const totalSec = entries.reduce((t, e) => t + e.sec, 0)
  recap.total = { sec: totalSec, comparison: totalComparison(totalSec) }
  const byDay = new Map<Day, DurationSec>()
  for (const e of entries) add(byDay, e.day, e.sec)
  const playedDays = [...byDay.keys()].sort()
  const streak = longestStreak(playedDays)
  recap.days = {
    played: playedDays.length,
    since: playedDays[0],
    span: dayCount({ start: playedDays[0], end }),
    longestStreak: streak,
    playedDays,
  }

  // Projets
  const tasks = new Map(
    (await db.tasks.bulkGet([...new Set(entries.map((e) => e.taskId))]))
      .filter((t): t is Task => !!t)
      .map((t) => [t.id, t]),
  )
  const allProjects = await db.projects.toArray()
  const projects = new Map(allProjects.map((p) => [p.id, p]))
  const colors = projectColorMap(allProjects)
  const byProject = new Map<string, DurationSec>()
  const projectSessions = new Map<string, Set<string>>()
  for (const e of entries) {
    const projectId = tasks.get(e.taskId)?.projectId
    if (!projectId || !projects.has(projectId)) continue
    add(byProject, projectId, e.sec)
    if (e.sessionId)
      projectSessions.set(projectId, (projectSessions.get(projectId) ?? new Set()).add(e.sessionId))
  }
  const ranked: ProjectShare[] = [...byProject]
    .map(([id, sec]) => ({
      project: projects.get(id)!,
      color: colors.get(id)!,
      sec,
      percent: percentOf(sec, totalSec),
    }))
    .sort((a, b) => b.sec - a.sec || a.project.createdAt - b.project.createdAt)
  if (ranked.length > 0) {
    recap.topProjects = ranked.slice(0, TOP_PROJECTS)
    recap.topProject = {
      ...ranked[0],
      sessions: projectSessions.get(ranked[0].project.id)?.size ?? 0,
    }
  }

  // Catégories
  const categories = await listCategories()
  const categoryOf = await taskCategories(entries.map((e) => e.taskId))
  const byCategory = new Map<string, DurationSec>()
  for (const e of entries) {
    const id = categoryOf.get(e.taskId)
    if (id) add(byCategory, id, e.sec)
  }
  const shares = [...categories]
    .sort((a, b) => a.order - b.order)
    .filter((c) => (byCategory.get(c.id) ?? 0) > 0)
    .map((c) => {
      const sec = byCategory.get(c.id)!
      return { categoryId: c.id, name: c.name, sec, percent: percentOf(sec, totalSec) }
    })
  recap.categories = shares.length >= 2 ? shares : null

  // Moment préféré (temps des chronos, selon l'heure de début de chaque chrono)
  recap.moments = momentsStat(segments, now)

  // Jour préféré
  const byWeekday = new Map<number, DurationSec>()
  for (const [day, sec] of byDay) add(byWeekday, (parseDay(day).getDay() + 6) % 7, sec)
  const weekdays = [...byWeekday].sort((a, b) => a[0] - b[0])
  const favorite = maxBy(weekdays, ([, sec]) => sec)!
  recap.favoriteWeekday = { weekday: favorite[0], sec: favorite[1] }

  // Records
  const bySession = new Map<string, DurationSec>()
  for (const e of entries) if (e.sessionId) add(bySession, e.sessionId, e.sec)
  const sessionList = sessions
    .filter((s) => bySession.has(s.id))
    .sort((a, b) => a.startedAt - b.startedAt)
  const longest = maxBy(sessionList, (s: Session) => bySession.get(s.id)!)
  const bestDay = maxBy(playedDays, (d) => byDay.get(d)!)!
  recap.records = {
    longestSession: longest ? { sec: bySession.get(longest.id)!, day: longest.day } : null,
    bestDay: { sec: byDay.get(bestDay)!, day: bestDay },
  }

  // Budget
  const budgets = (
    await db.dailyBudgets.where('day').between(start, end, true, true).toArray()
  ).filter((b): b is { day: Day; durationSec: DurationSec } => b.durationSec !== null)
  recap.budget = budgetStat(budgets, byDay, totalSec)

  // Personnalité
  if (recap.moments) {
    const averageSessionSec =
      bySession.size > 0 ? Math.round(sumValues(bySession) / bySession.size) : null
    recap.personality = {
      title: personalityTitle(recap.moments, options.draw ?? Math.random),
      traits: personalityTraits({
        longestStreak: streak,
        averageSessionSec,
        topProject: ranked[0] ?? null,
        totalSec,
        projectCount: ranked.length,
      }),
    }
  }
  return recap
}

function momentsStat(segments: readonly TimeSegment[], now: Timestamp): MomentsStat | null {
  const ms: Record<DayMoment, number> = { morning: 0, afternoon: 0, evening: 0 }
  for (const s of segments)
    ms[momentOf(s.startedAt)] += Math.max(0, (s.endedAt ?? now) - s.startedAt)
  const sec = {
    morning: Math.floor(ms.morning / 1000),
    afternoon: Math.floor(ms.afternoon / 1000),
    evening: Math.floor(ms.evening / 1000),
  }
  const total = sec.morning + sec.afternoon + sec.evening
  if (total === 0) return null
  return {
    sec,
    percent: {
      morning: percentOf(sec.morning, total),
      afternoon: percentOf(sec.afternoon, total),
      evening: percentOf(sec.evening, total),
    },
    favorite: maxBy(MOMENTS, (m) => sec[m])!,
  }
}

/** Retours écrits dans l'année et envoyés, dont ceux pris en compte. */
async function feedbackStat(
  start: Day,
  end: Day,
  replies: Readonly<Record<string, FeedbackReply>>,
): Promise<YearRecap['feedbacks']> {
  const sent = (await db.feedbacks.toArray()).filter((f) => {
    const day = toDay(f.createdAt)
    return f.sentAt !== null && day >= start && day <= end
  })
  if (sent.length === 0) return null
  return {
    sent: sent.length,
    done: sent.filter((f) => getFeedbackReply(f.id, replies)?.status === 'done').length,
  }
}
