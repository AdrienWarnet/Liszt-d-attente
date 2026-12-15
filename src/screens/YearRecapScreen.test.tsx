import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../data/db'
import { createProject, createSection, createTask } from '../data/projects'
import { addManualEntry } from '../data/sessions'
import type { YearRecap } from '../data/yearRecap'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'
import { cardRows } from './yearRecap/drawYearCard'
import { FIRST_YEAR, storySlides } from './yearRecap/slides'

const L = labels.yearRecap

beforeEach(clearDb)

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
      days: { played: 31, since: '2027-11-08', span: 38, longestStreak: 10 },
      records: { longestSession: null, bestDay: { sec: 3600, day: '2027-11-08' } },
    }
    expect(cardRows(recap)).toEqual([
      { label: L.card.total, value: '3:00' },
      { label: L.card.days, value: L.card.daysValue(31, 38) },
      { label: L.card.streak, value: L.card.streakValue(10) },
    ])
  })
})

describe('Liszt de l’année : story', () => {
  it('toucher pour avancer et revenir ; le dernier écran ferme la story', async () => {
    const user = userEvent.setup()
    const project = await createProject({ name: 'Widmung' })
    const section = await createSection(project.id, 'A')
    const task = await createTask(section.id, 'Mains seules')
    const year = new Date().getFullYear()
    const day = `${year}-01-01`
    await addManualEntry(task.id, day, 3600)
    await db.dailyBudgets.put({ day, durationSec: 1800 })

    renderApp(`/liszt/${year}`)
    expect(
      await screen.findByText(year === FIRST_YEAR ? L.intro.firstYear(year) : L.intro.year(year)),
    ).toBeInTheDocument()
    // intro, total, jours, top projets, projet n°1, records, budget, fiche
    expect(screen.getByRole('list', { name: L.step(1, 8) })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: L.next }))
    expect(await screen.findByText('1:00')).toBeInTheDocument()
    expect(screen.getByText(L.total.bach('30'))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: L.previous }))
    expect(screen.getByRole('list', { name: L.step(1, 8) })).toBeInTheDocument()

    for (let i = 0; i < 6; i++) await user.click(screen.getByRole('button', { name: L.next }))
    expect(screen.getByText(L.budget.aboveTotal('0:30'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: L.next }))
    expect(screen.getByText(L.card.title)).toBeInTheDocument()
    // Version claire ou sombre au choix (thème clair au départ dans les tests).
    await user.click(screen.getByRole('button', { name: L.card.toDark }))
    expect(screen.getByRole('button', { name: L.card.toLight })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: L.next }))
    expect(screen.queryByRole('dialog', { name: L.story })).not.toBeInTheDocument()
  })

  it('bouton Fermer', async () => {
    const user = userEvent.setup()
    renderApp(`/liszt/${new Date().getFullYear()}`)
    await user.click(await screen.findByRole('button', { name: L.close }))
    expect(screen.queryByRole('dialog', { name: L.story })).not.toBeInTheDocument()
  })
})
