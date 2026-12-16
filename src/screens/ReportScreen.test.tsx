import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { listCategories } from '../data/categories'
import { db } from '../data/db'
import { GENERAL_GOAL, setRecurringGoal } from '../data/goals'
import {
  archiveTask,
  createProject,
  createSection,
  createTask,
  deleteProject,
} from '../data/projects'
import { REPORT_FILTER_STORAGE_KEY } from '../data/reportFilter'
import { addManualEntry, startSession, startTask } from '../data/sessions'
import { planTaskOnDay, setDailyBudget } from '../data/week'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

const H = 3600
const WEEK = '2026-11-09'
const T0 = Date.UTC(2026, 10, 10, 17) // mardi 10 nov. 18:00

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(T0)
  localStorage.clear()
  await clearDb()
})
afterEach(() => vi.useRealTimers())

async function setup() {
  const ballade = await createProject({ name: 'Ballade' })
  const sonate = await createProject({ name: 'Sonate' })
  const s1 = await createSection(ballade.id, 'Passages')
  const s2 = await createSection(sonate.id, 'Mvt 2')
  const a = await createTask(s1.id, 'm. 23-30')
  const b = await createTask(s1.id, 'Coda')
  const c = await createTask(s2.id, 'Exposition')
  await setDailyBudget(WEEK, 1.5 * H)
  await setDailyBudget('2026-11-10', 1 * H)
  await addManualEntry(a.id, WEEK, 2 * H)
  await addManualEntry(b.id, '2026-11-10', 1 * H)
  await addManualEntry(c.id, '2026-11-10', 1 * H)
  await planTaskOnDay(a.id, '2026-11-12', 4 * H)
  await archiveTask(b.id)
  await deleteProject(sonate.id)
  return { ballade, s2, a }
}

/** Les chiffres se recalculent en asynchrone (useLiveQuery) : on attend la valeur. */
const expectTile = (label: string, value: string) =>
  vi.waitFor(() =>
    expect(screen.getByText(label, { selector: 'span.block' }).nextSibling).toHaveTextContent(
      value,
    ),
  )
/** Lot 27 : le titre de la période ouvre une feuille (période, catégories), « Afficher » valide. */
const openPicker = async () =>
  userEvent.click(await screen.findByRole('button', { name: /changer la période/ }))
const choosePeriod = async (name: string) => {
  await openPicker()
  const sheet = screen.getByRole('dialog')
  await userEvent.click(within(sheet).getByRole('button', { name }))
  await userEvent.click(within(sheet).getByRole('button', { name: labels.report.periods.show }))
}

describe('Écran Bilan par période (lot 27)', () => {
  it('semaine vide : message, pas de tableau de bord', async () => {
    renderApp('/bilan')
    expect(await screen.findByText(labels.report.empty)).toBeInTheDocument()
    expect(screen.getByText('Semaine du 9 nov.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: labels.report.byColumn.day })).toBeNull()
  })

  it('semaine : tuiles réel et budget sans phrase d’écart ni rouge ; jour touché = son détail', async () => {
    await setup()
    renderApp('/bilan')
    const chart = await screen.findByRole('region', { name: labels.report.byColumn.day })
    // Une seule ligne « ‹ Semaine du 9 nov. ▾ › » : pas de rangée de boutons de période.
    expect(screen.queryByRole('group', { name: labels.report.periods.label })).toBeNull()
    await openPicker()
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: labels.report.periods.week }),
    ).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: labels.common.cancel }))
    await expectTile(labels.report.real, '4:00')
    await expectTile(labels.report.budget, '2:30')
    expect(document.body).not.toHaveTextContent(/au-dessus du budget|sous le budget|sur le budget/)
    expect(document.querySelector('.text-over, .bg-over, .bg-over-soft')).toBeNull()
    expect(within(chart).getByText('Mardi 10 nov.')).toBeInTheDocument()
    await userEvent.click(within(chart).getByRole('button', { name: 'Lundi 9 nov.' }))
    expect(within(chart).getByRole('button', { name: 'Lundi 9 nov.' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(within(chart).getByRole('button', { name: 'Mercredi 11 nov.' }))
    expect(chart).toHaveTextContent(labels.report.chart.noBudget)
  })

  it('mois : par semaine ou par jour, ‹ › change de mois', async () => {
    await setup()
    renderApp('/bilan')
    await choosePeriod(labels.report.periods.month)
    expect(screen.getByText('Novembre 2026')).toBeInTheDocument()
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.week }),
    ).toBeInTheDocument()
    // Lot 36 : par semaine = semaines entières (jeudi dans le mois), dit sous le titre.
    expect(screen.getByText(labels.report.wholeWeeks('2 nov.', '29 nov.'))).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: labels.report.granularity.day }))
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.day }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Semaines entières/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: labels.report.periods.previous }))
    expect(screen.getByText('Octobre 2026')).toBeInTheDocument()
    expect(await screen.findByText(labels.report.empty)).toBeInTheDocument()
    await choosePeriod(labels.report.periods.quarter)
    expect(screen.getByText('4e trimestre 2026')).toBeInTheDocument()
    // Trimestre : le mois sous sa première semaine, pas des numéros de jour (retour d'Adele).
    const quarter = await screen.findByRole('region', { name: labels.report.byColumn.week })
    for (const m of ['oct.', 'nov.', 'déc.'])
      expect(within(quarter).getByText(m)).toBeInTheDocument()
    // Lot 31 : trimestre par semaine ou par mois.
    await userEvent.click(screen.getByRole('button', { name: labels.report.granularity.month }))
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.month }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: labels.report.granularity.day })).toBeNull()
    await choosePeriod(labels.report.periods.year)
    // Année : par mois seulement, pas de choix.
    expect(screen.queryByRole('group', { name: labels.report.granularity.label })).toBeNull()
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.month }),
    ).toBeInTheDocument()
  })

  it('dates libres : deux champs de date', async () => {
    await setup()
    renderApp('/bilan')
    await openPicker()
    await userEvent.click(screen.getByRole('button', { name: labels.report.periods.custom }))
    expect(screen.getByLabelText(labels.report.periods.from)).toHaveValue('2026-10-12')
    expect(screen.getByLabelText(labels.report.periods.to)).toHaveValue('2026-11-10')
    await userEvent.click(screen.getByRole('button', { name: labels.report.periods.show }))
    expect(screen.getByText('Du 12 oct. au 10 nov.')).toBeInTheDocument()
    await expectTile(labels.report.real, '4:00')
  })

  it('par projet : temps et part, projet supprimé ; toucher un projet ouvre son bilan sur la même semaine', async () => {
    const { ballade } = await setup()
    const router = renderApp('/bilan')
    const byProject = await screen.findByRole('region', { name: labels.report.byProject })
    const [first, second] = within(byProject).getAllByTestId('report-project')
    expect(first).toHaveTextContent('Ballade3:0075 %')
    expect(second).toHaveTextContent(`Sonate ${labels.day.deleted}1:0025 %`)
    await userEvent.click(
      screen.getByRole('button', { name: labels.report.openProject('Ballade') }),
    )
    expect(router.state.location.pathname).toBe(`/projets/${ballade.id}/bilan`)
    expect(router.state.location.search).toContain('src=bilan')
    expect(await screen.findByText('Semaine du 9 nov.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: labels.report.periods.label })).toBeNull()
    expect(await screen.findByText(labels.report.workedFor('4:00'))).toBeInTheDocument()
  })

  it('filtre par catégorie : réel filtré, budget jamais ; mémorisé', async () => {
    const { s2 } = await setup()
    const [, table] = await listCategories()
    await db.sections.update(s2.id, { categoryId: table.id })
    renderApp('/bilan')
    await openPicker()
    const filter = screen.getByRole('group', { name: labels.report.filter.label })
    await userEvent.click(within(filter).getByRole('button', { name: 'Table' }))
    expect(within(filter).getByRole('button', { name: 'Table' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    // Piano ne peut pas être décoché : au moins une catégorie reste affichée.
    await userEvent.click(within(filter).getByRole('button', { name: 'Piano' }))
    expect(within(filter).getByRole('button', { name: 'Piano' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(screen.getByRole('button', { name: labels.report.periods.show }))
    expect(screen.getByText(labels.report.filter.note('Piano'))).toBeInTheDocument()
    await expectTile(labels.report.real, '3:00')
    await expectTile(labels.report.budget, '2:30')
    await vi.waitFor(() => expect(screen.getAllByTestId('report-project')).toHaveLength(1))
    expect(localStorage.getItem(REPORT_FILTER_STORAGE_KEY)).toContain(table.id)
    cleanup()
    renderApp('/bilan')
    expect(await screen.findByText(labels.report.filter.note('Piano'))).toBeInTheDocument()
  })

  it('chrono en cours : réel en direct', async () => {
    const { a } = await setup()
    const s = await startSession()
    await startTask(s.id, a.id)
    renderApp('/bilan')
    expect(await screen.findByText(/La session en cours est comptée en direct/)).toBeInTheDocument()
    vi.setSystemTime(T0 + 30 * 60_000)
    await vi.waitFor(
      () =>
        expect(
          screen.getByText(labels.report.real, { selector: 'span.block' }).nextSibling,
        ).toHaveTextContent('4:30'),
      { timeout: 8000 },
    )
  }, 15000)
})

describe('Objectifs dans le Bilan (lot 28)', () => {
  it('sous « Par projet », repliés : le compte ; dépliés : une ligne par objectif', async () => {
    const { ballade } = await setup()
    await setRecurringGoal(GENERAL_GOAL, WEEK, 5 * H)
    await setRecurringGoal(ballade.id, WEEK, 2 * H)
    renderApp('/bilan')
    const panel = await screen.findByRole('region', { name: labels.goals.panel })
    const byProject = screen.getByRole('region', { name: labels.report.byProject })
    // Placé après « Par projet ».
    expect(byProject.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const toggle = within(panel).getByRole('button', { expanded: false })
    expect(toggle).toHaveTextContent(labels.goals.summaryWeek(1, 2))
    expect(within(panel).queryAllByTestId('goal-row')).toHaveLength(0)
    await userEvent.click(toggle)
    expect(
      within(panel)
        .getAllByTestId('goal-row')
        .map((r) => r.textContent),
    ).toEqual([`${labels.goals.general}4:00 / 5:00`, 'Ballade✓ 3:00 / 2:00'])
  })
})
