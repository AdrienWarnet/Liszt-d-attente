import { labels, type WordText } from '../labels'
import { addDays, toDay } from './dates'
import { db } from './db'
import { formatDuration } from './durations'
import { listProjects } from './projects'
import { listRealEntries } from './sessions'
import type { Day, DurationSec, Timestamp } from './types'
import { getDayTasks, isPlannedTaskDone } from './week'

// Lot 15 : « Mot du jour ». Un message à chaque ouverture de l'app, choisi selon la veille,
// l'heure, le jour, et parfois un mot d'Adrien. Les textes sont dans `labels.dayWord`.

/** Réouverture plus rapide que ce délai : message « déjà ». */
export const AGAIN_DELAY_MS = 10 * 60_000
/** Part des ouvertures qui montrent un mot d'Adrien (1 sur 5). */
export const ADRIEN_SHARE = 1 / 5
/** Messages récents évités (pas deux fois le même de suite). */
export const RECENT_SIZE = 8
/** Jours regardés en arrière pour les séries. */
const LOOKBACK_DAYS = 60
/** Mots qui font d'un projet un « exercice » plutôt qu'un morceau (au hasard sinon). */
const EXERCISE_WORDS = ['déchiffrage', 'gamme', 'technique', 'exercice', 'arpège', 'étude']

export interface DayWord {
  /** Identifiant stable (catégorie + rang), pour éviter les répétitions. */
  id: string
  text: string
  fromAdrien: boolean
}

/** Ce qu'on sait de la veille et d'aujourd'hui (calculé depuis la base). */
export interface DayWordStats {
  yesterdayReal: DurationSec | null
  yesterdayBudget: DurationSec | null
  /** Hier : au moins une tâche prévue avec durée, et toutes celles-là terminées. */
  yesterdayAllDone: boolean
  /** Jours d'affilée avec du piano, jusqu'à hier. */
  streak: number
  /** Jours d'affilée sans piano, jusqu'à hier (0 si elle n'a encore jamais joué). */
  daysWithout: number
  todayPlannedCount: number
  pieces: string[]
  exercises: string[]
}

export interface DayWordContext {
  now: Timestamp
  /** Ouverture précédente (`null` = première). */
  previousOpenAt: Timestamp | null
  recent: readonly string[]
  /** Mot daté déjà montré aujourd'hui. */
  datedShownToday: boolean
  stats: DayWordStats
  /** Tirage au hasard, entre 0 et 1 (injectable pour les tests). */
  random: () => number
}

type Template = (p: WordText) => string
type Category =
  | 'again'
  | 'night'
  | 'early'
  | 'beyond'
  | 'even'
  | 'allDone'
  | 'restDay'
  | 'missed'
  | 'streak'
  | 'teapot'
  | 'herbalTea'
  | 'monday'
  | 'friday'
  | 'sunday'
  | 'noPlan'
  | 'piece'
  | 'exercise'
  | 'teacherWords'
  | 'composer'
  | 'default'

const pickOne = <T>(items: readonly T[], random: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))]

const isExercise = (name: string) => {
  const lower = name.toLowerCase()
  return EXERCISE_WORDS.some((w) => lower.includes(w))
}

const clock = (now: Timestamp) => {
  const d = new Date(now)
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Catégories qui s'appliquent hors cas prioritaires, dans l'ordre de la journée. */
export function applicableCategories(ctx: DayWordContext): Category[] {
  const { stats } = ctx
  const hour = new Date(ctx.now).getHours()
  const weekday = new Date(ctx.now).getDay()
  const cats: Category[] = []
  const { yesterdayReal: real, yesterdayBudget: budget } = stats
  if (real !== null && budget !== null && real - budget >= 60) cats.push('beyond')
  if (real !== null && budget !== null && Math.abs(real - budget) < 60) cats.push('even')
  if (stats.yesterdayAllDone) cats.push('allDone')
  if (stats.daysWithout === 1) cats.push('restDay')
  if (stats.daysWithout >= 2) cats.push('missed')
  if (stats.streak >= 3) cats.push('streak')
  if ((hour >= 8 && hour < 12) || (hour >= 14 && hour < 18)) cats.push('teapot')
  if (hour >= 18 && hour < 23) cats.push('herbalTea')
  if (weekday === 1) cats.push('monday')
  if (weekday === 5) cats.push('friday')
  if (weekday === 0) cats.push('sunday')
  if (stats.todayPlannedCount === 0) cats.push('noPlan')
  if (stats.pieces.length > 0) cats.push('piece')
  if (stats.exercises.length > 0) cats.push('exercise')
  cats.push('teacherWords', 'composer', 'default')
  return cats
}

function fromCategory(category: Category, ctx: DayWordContext, params: WordText): DayWord {
  const templates = labels.dayWord[category] as readonly Template[]
  const entries = templates.map((t, i) => ({ id: `${category}-${i}`, t }))
  const fresh = entries.filter((e) => !ctx.recent.includes(e.id))
  const { id, t } = pickOne(fresh.length > 0 ? fresh : entries, ctx.random)
  return { id, text: t(params), fromAdrien: false }
}

function adrienWord(ctx: DayWordContext): DayWord {
  const entries = labels.dayWord.adrien.map((text, i) => ({ id: `adrien-${i}`, text }))
  const fresh = entries.filter((e) => !ctx.recent.includes(e.id))
  const { id, text } = pickOne(fresh.length > 0 ? fresh : entries, ctx.random)
  return { id, text, fromAdrien: true }
}

/**
 * Choisit le message d'une ouverture. Priorités :
 * 1. réouverture < 10 min → « déjà » ; 2. mot d'Adrien daté (première fois du jour) ;
 * 3. nuit (23h–8h) ; 4. mot d'Adrien (1 ouverture sur 5) ; 5. une catégorie au hasard
 * parmi celles qui s'appliquent (veille, thé, jour, projets, compositeurs…).
 */
export function pickDayWord(ctx: DayWordContext): DayWord {
  const { stats } = ctx
  const params: WordText = {
    time: clock(ctx.now),
    composer: pickOne(labels.dayWord.composers, ctx.random),
    pianist: pickOne(labels.dayWord.pianists, ctx.random),
    teacher: labels.dayWord.teacher,
    piece: stats.pieces.length ? pickOne(stats.pieces, ctx.random) : '',
    exercise: stats.exercises.length ? pickOne(stats.exercises, ctx.random) : '',
    real: formatDuration(stats.yesterdayReal),
    budget: formatDuration(stats.yesterdayBudget),
    extra: formatDuration(
      stats.yesterdayReal !== null && stats.yesterdayBudget !== null
        ? stats.yesterdayReal - stats.yesterdayBudget
        : null,
    ),
    days: stats.daysWithout >= 2 ? stats.daysWithout : stats.streak,
  }

  if (ctx.previousOpenAt !== null && ctx.now - ctx.previousOpenAt < AGAIN_DELAY_MS) {
    return fromCategory('again', ctx, params)
  }
  const dated = labels.dayWord.adrienDated[toDay(ctx.now).slice(5)]
  if (dated && !ctx.datedShownToday) return { id: 'adrien-dated', text: dated, fromAdrien: true }

  const hour = new Date(ctx.now).getHours()
  if (hour >= 23 || hour < 8) {
    return fromCategory(hour < 8 && ctx.random() < 0.5 ? 'early' : 'night', ctx, params)
  }
  if (ctx.random() < ADRIEN_SHARE) return adrienWord(ctx)
  return fromCategory(pickOne(applicableCategories(ctx), ctx.random), ctx, params)
}

/** Lit dans la base ce qu'il faut pour choisir le message du jour `today`. */
export async function getDayWordStats(today: Day, now: Timestamp): Promise<DayWordStats> {
  const yesterday = addDays(today, -1)
  const days = Array.from({ length: LOOKBACK_DAYS }, (_, i) => addDays(today, -1 - i))
  const played = new Set(
    (await listRealEntries(days, now)).filter((e) => e.durationSec > 0).map((e) => e.day),
  )
  const run = (withPiano: boolean) => {
    let n = 0
    while (n < days.length && played.has(days[n]) === withPiano) n++
    return n
  }
  const everPlayed = played.size > 0

  const realYesterday = (await listRealEntries([yesterday], now))
    .filter((e) => e.day === yesterday)
    .reduce<number | null>((sum, e) => (sum ?? 0) + e.durationSec, null)
  const budget = (await db.dailyBudgets.get(yesterday))?.durationSec ?? null
  const planned = (await getDayTasks(yesterday, now)).planned.flatMap((g) => g.items)
  const withDuration = planned.filter((t) => t.plannedSec !== null)
  const todayPlans = await db.taskDayPlans.where('day').equals(today).count()

  const projects = (await listProjects()).filter((p) => !p.archived)
  const names = projects.map((p) => p.project.name)

  return {
    yesterdayReal: realYesterday,
    yesterdayBudget: budget,
    yesterdayAllDone:
      withDuration.length > 0 &&
      withDuration.every((t) => isPlannedTaskDone(t.plannedSec, t.realSec)),
    streak: run(true),
    daysWithout: everPlayed ? run(false) : 0,
    todayPlannedCount: todayPlans,
    pieces: names.filter((n) => !isExercise(n)),
    exercises: names.filter(isExercise),
  }
}
