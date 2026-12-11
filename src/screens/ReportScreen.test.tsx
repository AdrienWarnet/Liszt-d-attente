import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { listCategories } from '../data/categories'
import { db } from '../data/db'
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
const periodChip = (name: string) =>
  within(screen.getByRole('group', { name: labels.report.periods.label })).getByRole('button', {
    name,
  })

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
    expect(periodChip(labels.report.periods.week)).toHaveAttribute('aria-pressed', 'true')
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
    await userEvent.click(await screen.findByRole('button', { name: labels.report.periods.month }))
    expect(screen.getByText('Novembre 2026')).toBeInTheDocument()
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.week }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: labels.report.granularity.day }))
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.day }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: labels.report.periods.previous }))
    expect(screen.getByText('Octobre 2026')).toBeInTheDocument()
    expect(await screen.findByText(labels.report.empty)).toBeInTheDocument()
    await userEvent.click(periodChip(labels.report.periods.year))
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(
      await screen.findByRole('region', { name: labels.report.byColumn.month }),
    ).toBeInTheDocument()
  })

  it('dates libres : deux champs de date', async () => {
    await setup()
    renderApp('/bilan')
    await userEvent.click(await screen.findByRole('button', { name: labels.report.periods.custom }))
    expect(screen.getByLabelText(labels.report.periods.from)).toHaveValue('2026-10-12')
    expect(screen.getByLabelText(labels.report.periods.to)).toHaveValue('2026-11-10')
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
    const filter = await screen.findByRole('group', { name: labels.report.filter.label })
    await userEvent.click(within(filter).getByRole('button', { name: 'Table' }))
    expect(within(filter).getByRole('button', { name: 'Table' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByText(labels.report.filter.note('Piano'))).toBeInTheDocument()
    await expectTile(labels.report.real, '3:00')
    await expectTile(labels.report.budget, '2:30')
    await vi.waitFor(() => expect(screen.getAllByTestId('report-project')).toHaveLength(1))
    // Piano ne peut pas être décoché : au moins une catégorie reste affichée.
    await userEvent.click(within(filter).getByRole('button', { name: 'Piano' }))
    expect(within(filter).getByRole('button', { name: 'Piano' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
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
