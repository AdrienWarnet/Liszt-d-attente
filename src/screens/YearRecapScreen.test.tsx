import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../data/db'
import { createProject, createSection, createTask } from '../data/projects'
import { addManualEntry } from '../data/sessions'
import type { YearRecap } from '../data/yearRecap'
import { readYearRecapState } from '../data/yearRecapAccess'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'
import { cardRows } from './yearRecap/drawYearCard'
import { FIRST_YEAR, storySlides } from './yearRecap/slides'

const L = labels.yearRecap

beforeEach(async () => {
  await clearDb()
  localStorage.clear()
})

const emptyRecap = (year: number): YearRecap => ({
  year,
  start: `${year}-01-01`,
  end: `${year}-12-31`,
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

describe('Liszt de l’année (lot 35) : écrans affichés', () => {
  it('stat vide = écran masqué ; l’intro reste', () => {
    expect(storySlides(emptyRecap(2027))).toEqual(['intro'])
    expect(
      storySlides({ ...emptyRecap(2027), goalsReached: 3, feedbacks: { sent: 1, done: 0 } }),
    ).toEqual(['intro', 'goals', 'feedbacks'])
  })

  it('1re année : pas d’écran Objectifs', () => {
    expect(storySlides({ ...emptyRecap(FIRST_YEAR), goalsReached: 2 })).toEqual(['intro'])
  })
})

describe('Liszt de l’année : fiche récap', () => {
  it('lignes de la fiche sans les stats vides', () => {
    expect(cardRows(emptyRecap(2027))).toEqual([])
    const recap: YearRecap = {
      ...emptyRecap(2027),
      total: { sec: 3 * 3600, comparison: null },
      days: { played: 31, since: '2027-11-08', span: 38, longestStreak: 10, playedDays: [] },
      records: { longestSession: null, bestDay: { sec: 3600, day: '2027-11-08' } },
    }
    expect(cardRows(recap)).toEqual([
      { label: L.card.total, value: '3h00' },
      { label: L.card.days, value: L.card.daysValue(31, 38) },
      { label: L.card.streak, value: L.card.streakValue(10) },
    ])
  })
})

const at = (day: string, hour = 10, minute = 0) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, hour, minute).getTime()
}
const setToday = (day: string, hour = 10, minute = 0) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(at(day, hour, minute))
}
afterEach(() => vi.useRealTimers())

async function playedOnce(day: string) {
  const project = await createProject({ name: 'Widmung' })
  const section = await createSection(project.id, 'A')
  const task = await createTask(section.id, 'Mains seules')
  await addManualEntry(task.id, day, 3600)
  await db.dailyBudgets.put({ day, durationSec: 1800 })
}

describe('Liszt de l’année : story', () => {
  it('toucher pour avancer et revenir ; arriver à la fiche = vu ; le dernier écran ferme', async () => {
    setToday('2026-12-20')
    const user = userEvent.setup()
    await playedOnce('2026-12-01')

    renderApp('/liszt/2026')
    expect(await screen.findByText(L.intro.firstYear(2026))).toBeInTheDocument()
    // intro, total, jours, top projets, projet n°1, records, budget, fiche
    expect(screen.getByRole('list', { name: L.step(1, 8) })).toBeInTheDocument()
    expect(screen.getByText(L.tapHint)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: L.next }))
    expect(await screen.findByText('1h00')).toBeInTheDocument()
    expect(screen.getByText(L.total.bach('30'))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: L.previous }))
    expect(screen.getByRole('list', { name: L.step(1, 8) })).toBeInTheDocument()

    for (let i = 0; i < 6; i++) await user.click(screen.getByRole('button', { name: L.next }))
    expect(screen.getByText(L.budget.aboveTotal('0h30'))).toBeInTheDocument()
    expect(readYearRecapState().seen).toEqual([])
    await user.click(screen.getByRole('button', { name: L.next }))
    expect(screen.getByText(L.card.title)).toBeInTheDocument()
    expect(readYearRecapState().seen).toEqual([2026])
    // Version claire ou sombre au choix (thème clair au départ dans les tests).
    await user.click(screen.getByRole('button', { name: L.card.toDark }))
    expect(screen.getByRole('button', { name: L.card.toLight })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: L.next }))
    expect(screen.queryByRole('dialog', { name: L.story })).not.toBeInTheDocument()
  })

  it('bouton Fermer', async () => {
    setToday('2026-12-20')
    const user = userEvent.setup()
    renderApp('/liszt/2026')
    await user.click(await screen.findByRole('button', { name: L.close }))
    expect(screen.queryByRole('dialog', { name: L.story })).not.toBeInTheDocument()
  })
})

describe('Liszt de l’année : accès', () => {
  it('avant le 16/12/2026 à 23h30 : ni bulle, ni ligne dans Plus, l’adresse ramène à Plus', async () => {
    setToday('2026-12-16', 23, 29)
    await playedOnce('2026-12-01')
    renderApp('/')
    expect(await screen.findByRole('heading', { name: labels.tabs.session })).toBeInTheDocument()
    expect(screen.queryByText(L.bubble)).not.toBeInTheDocument()
    cleanup()

    renderApp('/liszt/2026')
    expect(await screen.findByRole('heading', { name: labels.tabs.more })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: L.moreRow(2026) })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: L.story })).not.toBeInTheDocument()
  })

  it('à partir du 16/12 à 23h30 : bulle sur Session (fermée pour la journée) et ligne dans Plus', async () => {
    setToday('2026-12-16', 23, 30)
    const user = userEvent.setup()
    await playedOnce('2026-12-01')
    renderApp('/')
    await user.click(await screen.findByRole('button', { name: L.closeBubble }))
    expect(screen.queryByText(L.bubble)).not.toBeInTheDocument()
    expect(readYearRecapState().closedDay).toBe('2026-12-16')
    cleanup()

    setToday('2026-12-20')
    renderApp('/')
    await user.click(await screen.findByRole('link', { name: L.bubble }))
    expect(await screen.findByText(L.intro.firstYear(2026))).toBeInTheDocument()
    cleanup()

    renderApp('/plus')
    expect(await screen.findByRole('link', { name: L.moreRow(2026) })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/liszt\/2026$/),
    )
  })

  it('après le 31 janvier : seulement la fiche de l’année, dans Plus', async () => {
    setToday('2027-02-01')
    const user = userEvent.setup()
    await playedOnce('2026-12-01')
    renderApp('/plus')
    expect(screen.queryByRole('link', { name: L.moreRow(2026) })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('link', { name: L.moreCardRow(2026) }))
    expect(await screen.findByText(L.card.title)).toBeInTheDocument()
    expect(screen.getByRole('list', { name: L.step(1, 1) })).toBeInTheDocument()
    cleanup()

    renderApp('/liszt/2026')
    expect(await screen.findByRole('heading', { name: labels.tabs.more })).toBeInTheDocument()
  })
})
