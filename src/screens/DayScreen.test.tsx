import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../data/db'
import { archiveTask, createProject, createSection, createTask } from '../data/projects'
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

const DAY = '2026-11-10'

async function setup() {
  const ballade = await createProject({ name: 'Ballade' })
  const dechiffrage = await createProject({ name: 'Déchiffrage' })
  const s1 = await createSection(ballade.id, 'Passages')
  const s2 = await createSection(dechiffrage.id, 'Clementi')
  const a = await createTask(s1.id, 'm. 23-30')
  const b = await createTask(s1.id, 'm. 45-52')
  const c = await createTask(s2.id, 'Sonatine')
  return { a, b, c }
}

async function planViaSheet(labelsToCheck: string[]) {
  await userEvent.click(screen.getByRole('button', { name: labels.day.planTasks }))
  const sheet = screen.getByRole('dialog', { name: labels.day.planTitle('mar. 10') })
  for (const l of labelsToCheck) {
    await userEvent.click(await within(sheet).findByRole('checkbox', { name: l }))
  }
  await userEvent.click(within(sheet).getByRole('button', { name: labels.common.save }))
}

describe('Vue Jour', () => {
  it('s’ouvre depuis la ligne du jour ; titre, semaine, clavier des jours', async () => {
    const router = renderApp('/semaine')
    await userEvent.click(
      await screen.findByRole('button', { name: labels.week.dayDetail('mar. 10 nov.') }),
    )
    expect(router.state.location.pathname).toBe(`/semaine/jour/${DAY}`)
    expect(screen.getByRole('heading', { name: 'Mardi 10 nov.' })).toBeInTheDocument()
    expect(screen.getByText('Semaine du 9 nov.')).toBeInTheDocument()
    const key = await screen.findByRole('button', { name: labels.day.keyLabel('jeu. 12 nov.') })
    expect(
      screen.getByRole('button', { name: labels.day.keyLabel('mar. 10 nov.') }),
    ).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(key)
    expect(await screen.findByRole('heading', { name: 'Jeudi 12 nov.' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: labels.common.back }))
    expect(router.state.location.pathname).toBe('/semaine')
  })

  it('prévoir une tâche sans durée : listée, total prévu « — » ; groupée par projet', async () => {
    await setup()
    renderApp(`/semaine/jour/${DAY}`)
    expect(await screen.findByText(labels.day.noPlannedTasks)).toBeInTheDocument()
    await planViaSheet(['m. 23-30', 'Sonatine'])
    expect(await screen.findByLabelText(labels.day.plannedOf('m. 23-30'))).toHaveValue('')
    expect(screen.queryByTestId('day-facts')).toBeNull()
    const headers = screen.getAllByText(/^(Ballade|Déchiffrage)$/)
    expect(headers.map((h) => h.textContent)).toEqual(['Ballade', 'Déchiffrage'])
    expect(screen.getByText('Passages')).toBeInTheDocument()
  })

  it('prévu 2:15 pour 1:30 de budget : « ▲ 0:45 au-dessus du budget » en rouge', async () => {
    const { a, b } = await setup()
    await db.dailyBudgets.put({ day: DAY, durationSec: 5400 })
    await db.taskDayPlans.bulkPut([
      { taskId: a.id, day: DAY, durationSec: 3600 },
      { taskId: b.id, day: DAY, durationSec: 4500 },
    ])
    renderApp(`/semaine/jour/${DAY}`)
    const facts = await screen.findByTestId('day-facts')
    await vi.waitFor(() =>
      expect(facts).toHaveTextContent('Prévu 2:15 · ▲ 0:45 au-dessus du budget'),
    )
    expect(within(facts).getByText('▲ 0:45 au-dessus du budget')).toHaveClass('text-over')

    const input = screen.getByLabelText(labels.day.plannedOf('m. 45-52'))
    await userEvent.click(input)
    await userEvent.clear(input)
    await userEvent.type(input, '15{Enter}')
    await vi.waitFor(() =>
      expect(screen.getByTestId('day-facts')).toHaveTextContent('Prévu 1:15 · 0:15 sous le budget'),
    )
    expect(document.querySelector('.text-over')).toBeNull()
  })

  it('retirer une tâche la supprime du jour, pas du projet', async () => {
    const { a } = await setup()
    await db.taskDayPlans.put({ taskId: a.id, day: DAY, durationSec: null })
    renderApp(`/semaine/jour/${DAY}`)
    await userEvent.click(
      await screen.findByRole('button', { name: labels.day.unplan('m. 23-30') }),
    )
    expect(await screen.findByText(labels.day.noPlannedTasks)).toBeInTheDocument()
    expect(await db.tasks.get(a.id)).toBeDefined()
  })

  it('tâche archivée après avoir été prévue : visible « (archivée) », gardée par la feuille', async () => {
    const { a } = await setup()
    await db.taskDayPlans.put({ taskId: a.id, day: DAY, durationSec: null })
    await archiveTask(a.id)
    renderApp(`/semaine/jour/${DAY}`)
    expect(await screen.findByText(labels.day.archived)).toBeInTheDocument()
    await planViaSheet(['Sonatine'])
    await screen.findByLabelText(labels.day.plannedOf('Sonatine'))
    expect(screen.getByLabelText(labels.day.plannedOf('m. 23-30'))).toBeInTheDocument()
    expect(await db.taskDayPlans.where('day').equals(DAY).count()).toBe(2)
  })

  it('le nombre de tâches de la ligne du jour suit les changements', async () => {
    await setup()
    renderApp(`/semaine/jour/${DAY}`)
    await screen.findByText(labels.day.noPlannedTasks)
    await planViaSheet(['m. 23-30', 'm. 45-52'])
    await screen.findByLabelText(labels.day.plannedOf('m. 45-52'))
    await userEvent.click(screen.getByRole('button', { name: labels.common.back }))
    const row = await screen.findByRole('button', { name: labels.week.dayDetail('mar. 10 nov.') })
    await vi.waitFor(() => expect(row).toHaveTextContent('Réel — · 2 tâches'))
  })
})

describe('Vue Jour : fait et imprévues (lot 7)', () => {
  it('« fait » sous la tâche prévue ; imprévue listée ; « Ajouter au prévu » la passe dans les prévues', async () => {
    const { addManualEntry } = await import('../data/sessions')
    const { a, c } = await setup()
    await db.taskDayPlans.put({ taskId: a.id, day: DAY, durationSec: 3600 })
    await addManualEntry(a.id, DAY, 2700)
    await addManualEntry(c.id, DAY, 1200)
    renderApp(`/semaine/jour/${DAY}`)
    const plannedInput = await screen.findByLabelText(labels.day.plannedOf('m. 23-30'))
    expect(plannedInput.closest('div.flex')).toHaveTextContent(
      `Passages · ${labels.day.done('0:45')}`,
    )
    const unplanned = await screen.findByRole('region', { name: labels.day.unplanned })
    expect(unplanned).toHaveTextContent('Sonatine')
    expect(unplanned).toHaveTextContent(`Clementi · ${labels.day.done('0:20')}`)

    await userEvent.click(
      within(unplanned).getByRole('button', { name: labels.day.addToPlanLabel('Sonatine') }),
    )
    expect(await screen.findByLabelText(labels.day.plannedOf('Sonatine'))).toHaveValue('')
    await vi.waitFor(() =>
      expect(screen.queryByRole('region', { name: labels.day.unplanned })).toBeNull(),
    )
    expect(await db.taskDayPlans.get([c.id, DAY])).toMatchObject({ durationSec: null })
  })

  it('sans tâche imprévue : pas de bloc « Imprévues »', async () => {
    await setup()
    renderApp(`/semaine/jour/${DAY}`)
    await screen.findByText(labels.day.noPlannedTasks)
    expect(screen.queryByRole('region', { name: labels.day.unplanned })).toBeNull()
  })
})

describe('Vue Jour : carte Budget · Réel (lot 8, revu par le PO)', () => {
  it('le réel compte les imprévues ; au-delà du budget : « +0:10 sur le budget » en vert, barre verte', async () => {
    const { addManualEntry } = await import('../data/sessions')
    const { a, c } = await setup()
    await db.dailyBudgets.put({ day: DAY, durationSec: 3600 })
    await db.taskDayPlans.put({ taskId: a.id, day: DAY, durationSec: 1800 })
    await addManualEntry(a.id, DAY, 1800)
    await addManualEntry(c.id, DAY, 2400) // imprévue
    renderApp(`/semaine/jour/${DAY}`)
    const real = await screen.findByTestId('day-real')
    await vi.waitFor(() => expect(real).toHaveTextContent('1:10+0:10 sur le budget'))
    expect(within(real).getByText('+0:10 sur le budget')).toHaveClass('text-felt')
    expect(document.querySelector('.text-over, .bg-ink')).toBeNull()
    expect(screen.queryByTestId('day-planned')).toBeNull() // carte : Budget et Réel seulement
  })
})

describe('Vue Jour : sessions du jour (lot 12)', () => {
  it('aucune session : message', async () => {
    await setup()
    renderApp(`/semaine/jour/${DAY}`)
    const region = await screen.findByRole('region', { name: labels.day.sessions })
    expect(region).toHaveTextContent(labels.day.noSessions)
  })

  it('session terminée : heures, total et tâches avec leur temps', async () => {
    const { a, c } = await setup()
    const start = Date.UTC(2026, 10, 10, 17, 30) // mar. 10 nov. 18:30
    await db.sessions.add({ id: 's1', startedAt: start, endedAt: start + 75 * 60_000, day: DAY })
    await db.sessionTasks.bulkAdd([
      { sessionId: 's1', taskId: a.id, order: 0, correctedDurationSec: null },
      { sessionId: 's1', taskId: c.id, order: 1, correctedDurationSec: 25 * 60 },
    ])
    await db.timeSegments.add({
      id: 'g1',
      sessionId: 's1',
      taskId: a.id,
      startedAt: start,
      endedAt: start + 50 * 60_000,
    })
    renderApp(`/semaine/jour/${DAY}`)
    const card = await screen.findByTestId('day-session')
    await vi.waitFor(() => expect(card).toHaveTextContent('18:30 – 19:452 tâches1:15'))
    // Lot 22 : repliée par défaut, se déplie au toucher.
    expect(card).not.toHaveAttribute('open')
    await userEvent.click(within(card).getByText('2 tâches'))
    expect(card).toHaveAttribute('open')
    expect(card).toHaveTextContent('m. 23-30Ballade › Passages0:50')
    expect(card).toHaveTextContent('SonatineDéchiffrage › Clementi0:25')
  })
})
