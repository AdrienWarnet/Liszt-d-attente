import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ensureCategories } from './categories'
import { db } from './db'
import { addFeedback } from './feedback'
import { setRecurringGoal } from './goals'
import { createProject, createSection, createTask, deleteProject } from './projects'
import { addManualEntry } from './sessions'
import type { Day, Project } from './types'
import {
  budgetStat,
  getYearRecap,
  longestStreak,
  momentOf,
  personalityTitle,
  personalityTraits,
  totalComparison,
  type MomentsStat,
  type ProjectShare,
} from './yearRecap'

const MIN = 60
const H = 3600

const at = (day: Day, hour: number, minute = 0) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, hour, minute).getTime()
}
const NOW = () => at('2026-12-15', 20)

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW())
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.useRealTimers())

async function newTask(projectName: string, sectionName = 'Section') {
  const project = await createProject({ name: projectName, startDate: null, endDate: null })
  const section = await createSection(project.id, sectionName)
  const task = await createTask(section.id, 'Tâche')
  return { project, section, task }
}

/**
 * Session commencée à `hour` le jour `day` : chaque tâche a un chrono de `minutes`, à la suite.
 * `corrected` remplace le temps de la tâche (correction du chrono).
 */
async function playSession(
  day: Day,
  hour: number,
  parts: { taskId: string; minutes: number; corrected?: number }[],
) {
  const sessionId = crypto.randomUUID()
  let t = at(day, hour)
  await db.sessions.add({ id: sessionId, startedAt: t, endedAt: null, day })
  for (const [order, p] of parts.entries()) {
    await db.sessionTasks.add({
      sessionId,
      taskId: p.taskId,
      order,
      correctedDurationSec: p.corrected ?? null,
    })
    if (p.minutes > 0) {
      await db.timeSegments.add({
        id: crypto.randomUUID(),
        sessionId,
        taskId: p.taskId,
        startedAt: t,
        endedAt: t + p.minutes * MIN * 1000,
      })
      t += p.minutes * MIN * 1000
    }
  }
  await db.sessions.update(sessionId, { endedAt: t })
  return sessionId
}

describe('Liszt de l’année (lot 34) : base vide et année', () => {
  it('base vide : toutes les stats valent null', async () => {
    const recap = await getYearRecap(2026, NOW())
    expect(recap).toMatchObject({ year: 2026, start: '2026-01-01', end: '2026-12-15' })
    for (const key of [
      'total',
      'days',
      'topProjects',
      'topProject',
      'categories',
      'moments',
      'favoriteWeekday',
      'records',
      'goalsReached',
      'budget',
      'personality',
      'feedbacks',
    ] as const)
      expect(recap[key]).toBeNull()
  })

  it('seules les données de l’année jusqu’à aujourd’hui comptent ; année finie = jusqu’au 31/12', async () => {
    const { task } = await newTask('Widmung')
    await playSession('2025-12-31', 10, [{ taskId: task.id, minutes: 40 }])
    await playSession('2026-03-02', 10, [{ taskId: task.id, minutes: 30 }])
    await addManualEntry(task.id, '2026-12-20', 50 * MIN) // pas encore arrivé

    const recap = await getYearRecap(2026, NOW())
    expect(recap.total?.sec).toBe(30 * MIN)
    expect(recap.days?.played).toBe(1)

    const before = await getYearRecap(2025, NOW())
    expect(before.end).toBe('2025-12-31')
    expect(before.total?.sec).toBe(40 * MIN)
    expect(before.days).toEqual({
      played: 1,
      since: '2025-12-31',
      span: 1,
      longestStreak: 1,
      playedDays: ['2025-12-31'],
    })

    const next = await getYearRecap(2027, NOW())
    expect(next.total).toBeNull()
    expect(next.days).toBeNull()
  })
})

describe('Liszt de l’année : temps total et jours', () => {
  it('comparaison : Rachmaninov dès 80 concertos, sinon Bach, rien sous 2 min', () => {
    expect(totalComparison(80 * 33 * MIN)).toEqual({ piece: 'rachmaninov', count: 80 })
    expect(totalComparison(94 * 33 * MIN + 10 * MIN)).toEqual({ piece: 'rachmaninov', count: 94 })
    expect(totalComparison(80 * 33 * MIN - 1)).toEqual({ piece: 'bach', count: 1319 })
    expect(totalComparison(5 * MIN)).toEqual({ piece: 'bach', count: 2 })
    expect(totalComparison(MIN)).toBeNull()
  })

  it('plus longue série de jours d’affilée', () => {
    expect(longestStreak([])).toBe(0)
    expect(longestStreak(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-05'])).toBe(3)
    expect(longestStreak(['2026-12-05', '2026-12-01', '2026-12-02', '2026-12-05'])).toBe(2)
  })

  it('jours joués sur les jours depuis le 1er jour joué ; session sans temps et ajout manuel', async () => {
    const { task } = await newTask('Widmung')
    await playSession('2026-12-01', 9, [{ taskId: task.id, minutes: 0 }]) // ouverte sans temps
    await playSession('2026-12-02', 9, [{ taskId: task.id, minutes: 20 }])
    await playSession('2026-12-03', 9, [{ taskId: task.id, minutes: 20 }])
    await addManualEntry(task.id, '2026-12-04', 15 * MIN)
    await playSession('2026-12-10', 9, [{ taskId: task.id, minutes: 0, corrected: 0 }])
    await playSession('2026-12-12', 9, [{ taskId: task.id, minutes: 30 }])

    const recap = await getYearRecap(2026, NOW())
    expect(recap.total).toEqual({ sec: 85 * MIN, comparison: { piece: 'bach', count: 42 } })
    expect(recap.days).toEqual({
      played: 4,
      since: '2026-12-02',
      span: 14,
      longestStreak: 3,
      playedDays: ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-12'],
    })
  })
})

describe('Liszt de l’année : projets et catégories', () => {
  it('top 5 projets avec leur part ; projet supprimé compté ; n°1 avec ses sessions', async () => {
    const tasks: Record<string, string> = {}
    let deleted: Project | null = null
    for (const [name, minutes] of [
      ['A', 10],
      ['B', 60],
      ['C', 20],
      ['D', 30],
      ['E', 5],
      ['F', 15],
    ] as const) {
      const { project, task } = await newTask(name)
      tasks[name] = task.id
      await playSession('2026-12-01', 9, [{ taskId: task.id, minutes }])
      if (name === 'D') deleted = project
    }
    await deleteProject(deleted!.id)
    await playSession('2026-12-02', 9, [{ taskId: tasks.B, minutes: 20 }])
    await addManualEntry(tasks.B, '2026-12-03', 30 * MIN)

    const recap = await getYearRecap(2026, NOW())
    expect(recap.total?.sec).toBe(190 * MIN)
    expect(recap.topProjects?.map((p) => [p.project.name, p.sec / MIN, p.percent])).toEqual([
      ['B', 110, 58],
      ['D', 30, 16],
      ['C', 20, 11],
      ['F', 15, 8],
      ['A', 10, 5],
    ])
    expect(recap.topProject).toMatchObject({ sec: 110 * MIN, percent: 58, sessions: 2 })
    expect(recap.topProject?.project.name).toBe('B')
    expect(recap.topProject?.color).toMatch(/^c\d+$/)
  })

  it('part par catégorie seulement si au moins 2 catégories ont du temps', async () => {
    const table = (await ensureCategories()).find((c) => c.name === 'Table')!
    const { task: piano } = await newTask('Widmung')
    await playSession('2026-12-01', 9, [{ taskId: piano.id, minutes: 45 }])
    expect((await getYearRecap(2026, NOW())).categories).toBeNull()

    const { section, task } = await newTask('Solfège')
    await db.sections.update(section.id, { categoryId: table.id })
    await playSession('2026-12-02', 9, [{ taskId: task.id, minutes: 15 }])
    const recap = await getYearRecap(2026, NOW())
    expect(recap.categories?.map((c) => [c.name, c.sec / MIN, c.percent])).toEqual([
      ['Piano', 45, 75],
      ['Table', 15, 25],
    ])
  })
})

describe('Liszt de l’année : moments, jour préféré, records', () => {
  it('moment selon l’heure de début du chrono : matin < 12 h ≤ après-midi < 18 h ≤ soir', () => {
    expect(momentOf(at('2026-12-01', 0))).toBe('morning')
    expect(momentOf(at('2026-12-01', 11, 59))).toBe('morning')
    expect(momentOf(at('2026-12-01', 12))).toBe('afternoon')
    expect(momentOf(at('2026-12-01', 17, 59))).toBe('afternoon')
    expect(momentOf(at('2026-12-01', 18))).toBe('evening')
  })

  it('part du temps des chronos par moment, jour préféré et records', async () => {
    const { task } = await newTask('Widmung')
    // Lundi 30 nov. : 2 sessions ; mercredi 2 déc. : la plus longue (corrigée) ; samedi 5 déc. : ajout manuel
    await playSession('2026-11-30', 9, [{ taskId: task.id, minutes: 30 }])
    await playSession('2026-11-30', 18, [{ taskId: task.id, minutes: 60 }])
    await playSession('2026-12-02', 11, [{ taskId: task.id, minutes: 60, corrected: 100 * MIN }])
    await addManualEntry(task.id, '2026-12-05', 2 * H)

    const recap = await getYearRecap(2026, NOW())
    // Les chronos gardent leur temps mesuré : 30 + 60 le matin (dont la session de 11 h), 60 le soir.
    expect(recap.moments).toEqual({
      sec: { morning: 90 * MIN, afternoon: 0, evening: 60 * MIN },
      percent: { morning: 60, afternoon: 0, evening: 40 },
      favorite: 'morning',
    })
    expect(recap.favoriteWeekday).toEqual({ weekday: 5, sec: 2 * H })
    expect(recap.records).toEqual({
      longestSession: { sec: 100 * MIN, day: '2026-12-02' },
      bestDay: { sec: 2 * H, day: '2026-12-05' },
    })
  })

  it('seulement des ajouts manuels : pas de moment, pas de session record, pas de personnalité', async () => {
    const { task } = await newTask('Widmung')
    await addManualEntry(task.id, '2026-12-07', 40 * MIN)
    const recap = await getYearRecap(2026, NOW())
    expect(recap.moments).toBeNull()
    expect(recap.personality).toBeNull()
    expect(recap.records).toEqual({
      longestSession: null,
      bestDay: { sec: 40 * MIN, day: '2026-12-07' },
    })
    expect(recap.favoriteWeekday).toEqual({ weekday: 0, sec: 40 * MIN })
  })
})

describe('Liszt de l’année : objectifs, budget, retours', () => {
  it('objectifs : null sans objectif atteint, sinon semaines atteintes', async () => {
    const { project, task } = await newTask('Widmung')
    await setRecurringGoal(project.id, '2026-11-30', 1 * H)
    await playSession('2026-12-01', 9, [{ taskId: task.id, minutes: 30 }])
    expect((await getYearRecap(2026, NOW())).goalsReached).toBeNull()

    await playSession('2026-12-02', 9, [{ taskId: task.id, minutes: 30 }])
    await playSession('2026-12-08', 9, [{ taskId: task.id, minutes: 90 }])
    expect((await getYearRecap(2026, NOW())).goalsReached).toBe(2)
  })

  it('budget : au-dessus du total d’abord, sinon dépassé au moins un jour sur deux, sinon rien', () => {
    const real = new Map([
      ['2026-12-01', 2 * H],
      ['2026-12-02', 30 * MIN],
    ])
    const budgets = (...secs: number[]) =>
      secs.map((durationSec, i) => ({ day: `2026-12-0${i + 1}`, durationSec }))
    expect(budgetStat([], real, 3 * H)).toBeNull()
    expect(budgetStat(budgets(1 * H, 1 * H), real, 2.5 * H)).toEqual({
      kind: 'aboveTotal',
      aboveSec: 30 * MIN,
    })
    // Total au-dessous, dépassé 1 jour sur 2.
    expect(budgetStat(budgets(1 * H, 1 * H), real, 2.5 * H - 31 * MIN)).toEqual({
      kind: 'daysAbove',
      daysAbove: 1,
      budgetDays: 2,
    })
    // Dépassé 1 jour sur 3 (le 3, sans jeu, ne l'est pas).
    expect(budgetStat(budgets(1 * H, 1 * H, 2 * H), real, 2.5 * H)).toBeNull()
  })

  it('budget lu dans la base : budgets vides et à venir ignorés', async () => {
    const { task } = await newTask('Widmung')
    await playSession('2026-12-01', 9, [{ taskId: task.id, minutes: 90 }])
    await db.dailyBudgets.bulkPut([
      { day: '2026-12-01', durationSec: 1 * H },
      { day: '2026-12-02', durationSec: null },
      { day: '2026-12-20', durationSec: 5 * H },
    ])
    expect((await getYearRecap(2026, NOW())).budget).toEqual({
      kind: 'aboveTotal',
      aboveSec: 30 * MIN,
    })
    await db.dailyBudgets.clear()
    expect((await getYearRecap(2026, NOW())).budget).toBeNull()
  })

  it('retours : envoyés dans l’année, dont pris en compte ; null si aucun envoyé', async () => {
    const sent = await addFeedback({ text: 'a', screen: null, kind: null }, at('2026-11-20', 9))
    const other = await addFeedback({ text: 'b', screen: null, kind: null }, at('2026-11-21', 9))
    await addFeedback({ text: 'c', screen: null, kind: null }, at('2026-12-01', 9)) // pas envoyé
    await addFeedback({ text: 'd', screen: null, kind: null }, at('2025-06-01', 9))
    expect((await getYearRecap(2026, NOW())).feedbacks).toBeNull()

    await db.feedbacks.toCollection().modify((f) => {
      if (f.text !== 'c') f.sentAt = f.createdAt
    })
    const replies = {
      [sent.id]: { status: 'done' as const, note: 'Fait' },
      [other.id]: { status: 'declined' as const, note: 'Non' },
    }
    expect((await getYearRecap(2026, NOW(), { replies })).feedbacks).toEqual({ sent: 2, done: 1 })
  })
})

describe('Liszt de l’année : personnalité', () => {
  const moments = (morning: number, afternoon: number, evening: number): MomentsStat => ({
    sec: { morning, afternoon, evening },
    percent: { morning: 0, afternoon: 0, evening: 0 },
    favorite: 'morning',
  })

  it('titre : moment à plus de 50 % ; le soir, tirage entre deux titres ; sinon sans horaires', () => {
    const never = () => {
      throw new Error('pas de tirage')
    }
    expect(personalityTitle(moments(51, 49, 0), never)).toBe('morning')
    expect(personalityTitle(moments(0, 60, 40), never)).toBe('afternoon')
    expect(personalityTitle(moments(10, 10, 80), () => 0.2)).toBe('eveningNocturne')
    expect(personalityTitle(moments(10, 10, 80), () => 0.7)).toBe('eveningOwl')
    expect(personalityTitle(moments(50, 50, 0), never)).toBe('noSchedule')
    expect(personalityTitle(moments(36, 27, 38), never)).toBe('noSchedule')
  })

  it('traits par priorité, 2 au plus', () => {
    const top = { project: { name: 'Widmung' }, sec: 50, percent: 50 } as ProjectShare
    const base = {
      longestStreak: 7,
      averageSessionSec: H,
      topProject: top,
      totalSec: 100,
      projectCount: 5,
    }
    expect(personalityTraits(base).map((t) => t.kind)).toEqual(['streak', 'marathon'])
    expect(personalityTraits({ ...base, longestStreak: 6 }).map((t) => t.kind)).toEqual([
      'marathon',
      'obsession',
    ])
    expect(personalityTraits({ ...base, longestStreak: 6, averageSessionSec: H - 1 })).toEqual([
      { kind: 'obsession', project: top.project, percent: 50 },
      { kind: 'explorer', projects: 5 },
    ])
    expect(
      personalityTraits({
        longestStreak: 1,
        averageSessionSec: null,
        topProject: { ...top, sec: 49 },
        totalSec: 100,
        projectCount: 4,
      }),
    ).toEqual([])
  })

  it('personnalité calculée depuis la base, tirage du soir injecté', async () => {
    const { task } = await newTask('Widmung')
    for (let d = 1; d <= 7; d++)
      await playSession(`2026-12-0${d}`, 21, [{ taskId: task.id, minutes: 30 }])
    const recap = await getYearRecap(2026, NOW(), { draw: () => 0.9 })
    expect(recap.personality).toEqual({
      title: 'eveningOwl',
      traits: [
        { kind: 'streak', days: 7 },
        { kind: 'obsession', project: recap.topProject!.project, percent: 100 },
      ],
    })
  })
})
