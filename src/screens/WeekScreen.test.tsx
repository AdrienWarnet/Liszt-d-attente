import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { listCategories, renameCategory } from '../data/categories'
import { db } from '../data/db'
import { setGoalFromThisWeek } from '../data/goals'
import { createProject, createSection, createTask } from '../data/projects'
import { addManualEntry } from '../data/sessions'
import { planTaskOnDay } from '../data/week'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 9, 17)) // lundi 9 nov. 18:00
  await clearDb()
})
afterEach(() => vi.useRealTimers())

const budgetInput = (day: string) => screen.getByLabelText(labels.week.budgetOf(day))
const weekTotal = () =>
  screen.getByText(labels.week.weekBudget).parentElement!.querySelector('span')!.textContent

async function typeBudget(day: string, text: string) {
  const input = await screen.findByLabelText(labels.week.budgetOf(day))
  await userEvent.click(input)
  await userEvent.clear(input)
  if (text) await userEvent.type(input, text)
  await userEvent.tab()
}

describe('Onglet Semaine', () => {
  it('budget : « 130 » lundi → total 1:30 ; vidé → « — » ; « 0 » → 0:00', async () => {
    renderApp('/semaine')
    expect(await screen.findByText('Semaine du 9 nov.')).toBeInTheDocument()
    expect(await screen.findByText(labels.week.enterBudget)).toBeInTheDocument()
    expect(weekTotal()).toBe('—')

    await typeBudget('lun. 9 nov.', '130')
    await vi.waitFor(() => expect(weekTotal()).toBe('1:30'))
    expect(budgetInput('lun. 9 nov.')).toHaveValue('1:30')

    await typeBudget('lun. 9 nov.', '')
    await vi.waitFor(() => expect(weekTotal()).toBe('—'))
    expect(await db.dailyBudgets.count()).toBe(0)

    await typeBudget('mar. 10 nov.', '0')
    await vi.waitFor(() => expect(weekTotal()).toBe('0:00'))
  })

  it('saisie micro-ondes : 1 → 0:01, 13 → 0:13, 130 → 1:30 ; « 90 » vaut 1:30', async () => {
    renderApp('/semaine')
    const input = await screen.findByLabelText(labels.week.budgetOf('lun. 9 nov.'))
    await userEvent.click(input)
    await userEvent.type(input, '1')
    expect(input).toHaveValue('0:01')
    await userEvent.type(input, '3')
    expect(input).toHaveValue('0:13')
    await userEvent.type(input, '0')
    expect(input).toHaveValue('1:30')
    await userEvent.type(input, '{Backspace}')
    expect(input).toHaveValue('0:13')
    await userEvent.tab()
    await vi.waitFor(() => expect(weekTotal()).toBe('0:13'))

    await typeBudget('lun. 9 nov.', '90')
    await vi.waitFor(() => expect(weekTotal()).toBe('1:30'))
    expect(budgetInput('lun. 9 nov.')).toHaveValue('1:30')
  })

  it('au toucher, la première frappe remplace la valeur ; lettres ignorées', async () => {
    await db.dailyBudgets.put({ day: '2026-11-09', durationSec: 5400 })
    renderApp('/semaine')
    await vi.waitFor(() => expect(weekTotal()).toBe('1:30'))
    const input = budgetInput('lun. 9 nov.')
    await userEvent.click(input)
    await userEvent.keyboard('4a5')
    expect(input).toHaveValue('0:45')
    await userEvent.tab()
    await vi.waitFor(() => expect(weekTotal()).toBe('0:45'))
  })

  it('navigation sur 3 semaines en arrière et retour : chaque semaine garde ses valeurs', async () => {
    renderApp('/semaine')
    await screen.findByText('Semaine du 9 nov.')
    await typeBudget('lun. 9 nov.', '100')
    for (const [label, day] of [
      ['Semaine du 2 nov.', 'lun. 2 nov.'],
      ['Semaine du 26 oct.', 'lun. 26 oct.'],
      ['Semaine du 19 oct.', 'lun. 19 oct.'],
    ]) {
      await userEvent.click(screen.getByRole('button', { name: labels.week.previous }))
      expect(await screen.findByText(label)).toBeInTheDocument()
      await typeBudget(day, '45')
    }
    for (const label of ['Semaine du 26 oct.', 'Semaine du 2 nov.', 'Semaine du 9 nov.']) {
      await userEvent.click(screen.getByRole('button', { name: labels.week.next }))
      await screen.findByText(label)
    }
    await vi.waitFor(() => expect(weekTotal()).toBe('1:00'))
    await userEvent.click(screen.getByRole('button', { name: labels.week.previous }))
    await vi.waitFor(() => expect(weekTotal()).toBe('0:45'))
  })

  it('jour courant repéré, réel et tâches prévues sur la ligne ; au-delà du budget : « +0:20 » en vert', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s = await createSection(p.id, 'Page 1')
    const t = await createTask(s.id, 'Lignes 3 et 4')
    await addManualEntry(t.id, '2026-11-09', 80 * 60)
    await db.dailyBudgets.put({ day: '2026-11-09', durationSec: 3600 })
    await db.taskDayPlans.put({ taskId: t.id, day: '2026-11-09', durationSec: null })
    renderApp('/semaine')
    const row = await screen.findByRole('button', { name: labels.week.dayDetail('lun. 9 nov.') })
    await vi.waitFor(() => expect(row).toHaveTextContent('Réel 1:20 · 1 tâche'))
    expect(row).toHaveTextContent(labels.week.today)
    expect(row.querySelector('[data-over]')).toHaveClass('bg-felt') // lot 11 : barre verte
    expect(document.querySelector('.text-over, .bg-over, .bg-over-soft, .bg-ink')).toBeNull()
    // Lot 9 : Avancement et ligne du jour disent ce qui reste, ou le dépassement (constat neutre).
    expect(screen.getAllByText('+0:20 sur le budget')[0]).toHaveClass('text-felt')
    expect(row).toHaveTextContent('Réel 1:20 · 1 tâche · +0:20 sur le budget')
    expect(within(row).queryByText(/tâches/)).toBeNull()
  })

  it('lien vers la revue de semaine', async () => {
    const router = renderApp('/semaine')
    await userEvent.click(await screen.findByRole('link', { name: labels.week.review }))
    expect(router.state.location.pathname).toBe('/revue')
  })
})

describe('Temps prévu par projet : synthèse des tâches prévues (lot 24)', () => {
  async function setup() {
    const ballade = await createProject({ name: 'Ballade' })
    const dechiffrage = await createProject({ name: 'Déchiffrage' })
    const a = await createTask((await createSection(ballade.id, 'Page 1')).id, 'Lignes')
    const b = await createTask((await createSection(dechiffrage.id, 'Clementi')).id, 'Sonatine')
    const days = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']
    for (const day of days) await db.dailyBudgets.put({ day, durationSec: 6840 }) // 5 × 1:54 = 9:30
    return { a, b }
  }
  const total = () => screen.getByTestId('planned-total')
  const card = () => screen.getByTestId('planned-synthesis')

  it('rien de prévu avec une durée : total « — », message, aucune saisie ici', async () => {
    const { a } = await setup()
    await planTaskOnDay(a.id, '2026-11-10', null) // prévue sans durée
    renderApp('/semaine')
    expect(await screen.findByText(labels.week.noPlannedTime)).toBeInTheDocument()
    expect(total()).toHaveTextContent('—')
    expect(within(card()).queryByRole('textbox')).toBeNull()
  })

  it('un projet = somme de ses tâches prévues ; le reste du budget en « Libre »', async () => {
    const { a, b } = await setup()
    await planTaskOnDay(a.id, '2026-11-09', 3600)
    await planTaskOnDay(a.id, '2026-11-12', 1800)
    await planTaskOnDay(b.id, '2026-11-10', 2700)
    renderApp('/semaine')
    await vi.waitFor(() => expect(total()).toHaveTextContent('2:15'))
    const items = within(card()).getAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual([
      'Ballade1:30',
      'Déchiffrage0:45',
      `${labels.week.free}7:15`,
    ])
    expect(document.querySelector('.text-over')).toBeNull()
  })

  it('prévu 10:00 pour 9:30 de budget : total et phrase en rouge avec ▲, plus de « Libre »', async () => {
    const { a, b } = await setup()
    await planTaskOnDay(a.id, '2026-11-09', 6 * 3600)
    await planTaskOnDay(b.id, '2026-11-10', 4 * 3600)
    renderApp('/semaine')
    await vi.waitFor(() => expect(total()).toHaveTextContent('10:00'))
    expect(total()).toHaveAttribute('data-over')
    expect(screen.getByText('▲ 0:30 au-dessus du budget de la semaine')).toHaveClass('text-over')
    expect(within(card()).queryByText(labels.week.free)).toBeNull()
    expect(screen.getByTestId('budget-mark')).toBeInTheDocument()
  })
})

describe('Reste sur le budget (lot 9)', () => {
  it('Avancement « Reste 1:30 » et ligne du jour « reste 0:30 »', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s = await createSection(p.id, 'Page 1')
    const t = await createTask(s.id, 'Lignes')
    await db.dailyBudgets.put({ day: '2026-11-09', durationSec: 3600 })
    await db.dailyBudgets.put({ day: '2026-11-10', durationSec: 3600 })
    await addManualEntry(t.id, '2026-11-09', 1800)
    renderApp('/semaine')
    expect(await screen.findByText('Reste 1:30')).toBeInTheDocument()
    const row = await screen.findByRole('button', { name: labels.week.dayDetail('lun. 9 nov.') })
    await vi.waitFor(() => expect(row).toHaveTextContent('Réel 0:30 · reste 0:30'))
    const tuesday = screen.getByRole('button', { name: labels.week.dayDetail('mar. 10 nov.') })
    expect(tuesday).toHaveTextContent('Réel — · reste 1:00')
    const wednesday = screen.getByRole('button', { name: labels.week.dayDetail('mer. 11 nov.') })
    expect(wednesday).not.toHaveTextContent('reste')
  })
})

describe('Catégories (lot 26)', () => {
  it('Avancement : « Piano 0:30 · Écrit 0:20 » ; rien avec une seule catégorie ; pas sur la vue Jour', async () => {
    const p = await createProject({ name: 'Ballade' })
    const page = await createSection(p.id, 'Page 1')
    const analyse = await createSection(p.id, 'Analyse')
    const a = await createTask(page.id, 'm. 1-8')
    const b = await createTask(analyse.id, 'Harmonies')
    const [, table] = await listCategories()
    await renameCategory(table.id, 'Écrit')
    await addManualEntry(a.id, '2026-11-09', 1800)
    const router = renderApp('/semaine')
    await screen.findByText('Semaine du 9 nov.')
    expect(screen.queryByTestId('category-split')).toBeNull()

    await db.sections.update(analyse.id, { categoryId: table.id })
    await addManualEntry(b.id, '2026-11-09', 1200)
    expect(await screen.findByTestId('category-split')).toHaveTextContent('Piano 0:30 · Écrit 0:20')

    await router.navigate('/semaine/jour/2026-11-09')
    await screen.findByTestId('day-real')
    expect(screen.queryByTestId('category-split')).toBeNull()
  })
})

describe('Objectif par catégorie dans Avancement (lot 30)', () => {
  it('ligne « Objectif Piano » avec son état ; la toucher ouvre sa feuille', async () => {
    const p = await createProject({ name: 'Ballade' })
    const task = await createTask((await createSection(p.id, 'Expo')).id, 'm. 1-35')
    const [piano] = await listCategories()
    await addManualEntry(task.id, '2026-11-09', 3600)
    await setGoalFromThisWeek(piano.id, 2 * 3600, Date.now())
    renderApp('/semaine')
    const row = await screen.findByRole('button', { name: labels.goals.edit(piano.name) })
    expect(row).toHaveTextContent(labels.goals.categoryRow(piano.name))
    expect(row).toHaveTextContent('1:00 / 2:00rien de prévu')
    await userEvent.click(row)
    const sheet = screen.getByRole('dialog')
    expect(within(sheet).getByRole('heading')).toHaveTextContent(
      labels.goals.sheetTitle(piano.name),
    )
    // L'explication de l'icône est dans la feuille.
    expect(sheet).toHaveTextContent(labels.goals.explain.nothingPlanned)
  })
})
