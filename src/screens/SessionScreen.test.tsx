import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../data/db'
import { createProject, createSection, createTask } from '../data/projects'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 9, 17, 42)) // lundi 9 nov. 18:42
  await clearDb()
})
afterEach(() => vi.useRealTimers())

async function setup() {
  const ballade = await createProject({ name: 'Ballade' })
  const dechiffrage = await createProject({ name: 'Déchiffrage' })
  const s1 = await createSection(ballade.id, 'Passages')
  const s2 = await createSection(dechiffrage.id, 'Clementi')
  const a = await createTask(s1.id, 'm. 23-30')
  const b = await createTask(s1.id, 'm. 45-52')
  const c = await createTask(s2.id, 'Sonatine')
  return { ballade, s1, a, b, c }
}

const sheet = () => screen.getByRole('dialog', { name: labels.session.addTasksTitle })

async function startAndOpen() {
  await userEvent.click(
    await screen.findByRole('button', { name: new RegExp(labels.session.start) }),
  )
  return screen.findByRole('dialog', { name: labels.session.addTasksTitle })
}

describe('Sessions du jour sur l’écran Session (lot 24)', () => {
  it('hors session : les sessions d’aujourd’hui, repliées ; rien s’il n’y en a pas ; masquées pendant une session', async () => {
    const { a } = await setup()
    renderApp('/')
    await screen.findByRole('button', { name: new RegExp(labels.session.start) })
    expect(screen.queryByRole('region', { name: labels.day.sessions })).toBeNull()

    const start = Date.UTC(2026, 10, 9, 16, 0) // 17:00
    await db.sessions.add({
      id: 's1',
      startedAt: start,
      endedAt: start + 30 * 60_000,
      day: '2026-11-09',
    })
    await db.sessionTasks.add({
      sessionId: 's1',
      taskId: a.id,
      order: 0,
      correctedDurationSec: null,
    })
    await db.timeSegments.add({
      id: 'g1',
      sessionId: 's1',
      taskId: a.id,
      startedAt: start,
      endedAt: start + 30 * 60_000,
    })
    const region = await screen.findByRole('region', { name: labels.day.sessions })
    const card = within(region).getByTestId('day-session')
    await vi.waitFor(() => expect(card).toHaveTextContent('17:00 – 17:301 tâche0:30'))
    expect(card).not.toHaveAttribute('open')

    const dialog = await startAndOpen()
    await userEvent.click(within(dialog).getByRole('button', { name: labels.session.addToSession }))
    await vi.waitFor(() =>
      expect(screen.queryByRole('region', { name: labels.day.sessions })).toBeNull(),
    )
  })
})

describe('Démarrer une session (4.2)', () => {
  it('prévu aujourd’hui groupé par projet ; démarrer ouvre la feuille ; session sans tâche possible', async () => {
    const { a, b } = await setup()
    await db.taskDayPlans.bulkPut([
      { taskId: a.id, day: '2026-11-09', durationSec: 3600 },
      { taskId: b.id, day: '2026-11-09', durationSec: null },
    ])
    renderApp('/')
    expect(await screen.findByText('lun. 9 nov.')).toBeInTheDocument()
    expect(await screen.findByText('m. 45-52')).toBeInTheDocument()
    expect(screen.getAllByText('Ballade')).toHaveLength(1)
    expect(screen.getAllByTestId('planned-today')[0]).toHaveTextContent('m. 23-30Passages— / 1:00')

    await userEvent.click(screen.getByRole('button', { name: new RegExp(labels.session.start) }))
    await screen.findByRole('dialog', { name: labels.session.addTasksTitle })
    expect(
      await screen.findByRole('dialog', { name: labels.session.addTasksTitle }),
    ).toBeInTheDocument()
    expect(within(sheet()).getByText(labels.session.plannedToday)).toBeInTheDocument()
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.addToSession }),
    )
    expect(await screen.findByText(labels.session.empty)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: new RegExp(labels.session.start) })).toBeNull()
    expect(await db.sessions.count()).toBe(1)
  })

  it('lot 22 : « Tout cocher » coche les tâches prévues aujourd’hui, puis « Tout décocher »', async () => {
    const { a, b } = await setup()
    await db.taskDayPlans.bulkPut([
      { taskId: a.id, day: '2026-11-09', durationSec: 3600 },
      { taskId: b.id, day: '2026-11-09', durationSec: null },
    ])
    renderApp('/')
    await startAndOpen()
    const all = await within(sheet()).findByRole('button', {
      name: labels.session.checkAllPlanned,
    })
    await userEvent.click(all)
    expect(within(sheet()).getByRole('checkbox', { name: /^m\. 23-30/ })).toBeChecked()
    expect(within(sheet()).getByRole('checkbox', { name: /^m\. 45-52/ })).toBeChecked()
    expect(within(sheet()).getByRole('checkbox', { name: 'Sonatine' })).not.toBeChecked()
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.uncheckAllPlanned }),
    )
    expect(within(sheet()).getByRole('checkbox', { name: /^m\. 23-30/ })).not.toBeChecked()
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.checkAllPlanned }),
    )
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.addToSession }),
    )
    await vi.waitFor(async () => expect(await db.sessionTasks.count()).toBe(2))
  })

  it('lot 22 : les autres tâches sont repliées par projet, avec le nombre de tâches et de cochées', async () => {
    await setup()
    renderApp('/')
    await startAndOpen()
    const sonatine = await within(sheet()).findByRole('checkbox', { name: 'Sonatine' })
    const group = sonatine.closest('details')!
    expect(group).not.toHaveAttribute('open')
    const summary = within(group).getByText('Déchiffrage').closest('summary')!
    expect(summary).toHaveTextContent('1 tâche')
    await userEvent.click(summary)
    expect(group).toHaveAttribute('open')
    await userEvent.click(sonatine)
    expect(summary).toHaveTextContent('1 cochée · 1 tâche')
  })

  it('cocher des tâches les ajoute à la session, groupées par projet', async () => {
    await setup()
    renderApp('/')
    await startAndOpen()
    await userEvent.click(await within(sheet()).findByRole('checkbox', { name: 'm. 23-30' }))
    await userEvent.click(within(sheet()).getByRole('checkbox', { name: 'Sonatine' }))
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.addToSession }),
    )
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByText('Sonatine')).toBeInTheDocument()
    expect(screen.getByText('m. 23-30')).toBeInTheDocument()
    expect(screen.getByText('Déchiffrage')).toBeInTheDocument()
    expect(await db.sessionTasks.count()).toBe(2)
  })

  it('créer une tâche sans section est refusé ; avec section elle apparaît dans la session et le projet', async () => {
    const { ballade } = await setup()
    renderApp('/')
    await startAndOpen()
    await within(sheet()).findByRole('checkbox', { name: 'm. 23-30' })
    await userEvent.type(within(sheet()).getByLabelText(labels.session.newTaskLabel), 'Coda')
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.addToSession }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(labels.session.chooseSection)
    expect(sheet()).toBeInTheDocument()

    await userEvent.selectOptions(
      within(sheet()).getByLabelText(labels.session.sectionRequired),
      'Passages',
    )
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.addToSession }),
    )
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByText('Coda')).toBeInTheDocument()

    cleanup()
    renderApp(`/projets/${ballade.id}`)
    expect(await screen.findByText('Coda', { selector: 'li' })).toBeInTheDocument()
  })

  it('la feuille se rouvre avec les tâches déjà dans la session cochées', async () => {
    await setup()
    renderApp('/')
    await startAndOpen()
    await userEvent.click(await within(sheet()).findByRole('checkbox', { name: 'm. 23-30' }))
    await userEvent.click(
      within(sheet()).getByRole('button', { name: labels.session.addToSession }),
    )
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await userEvent.click(await screen.findByRole('button', { name: labels.session.addTasks }))
    await screen.findByRole('dialog', { name: labels.session.addTasksTitle })
    const box = await within(sheet()).findByRole('checkbox', { name: /m\. 23-30/ })
    expect(box).toBeChecked()
    expect(box).toBeDisabled() // lot 6 : la feuille ne fait qu'ajouter
    expect(within(sheet()).getByText(labels.session.alreadyIn)).toBeInTheDocument()
  })
})

describe('Session en cours (4.3)', () => {
  async function running() {
    const { a, b } = await setup()
    const { startSession, setSessionTasks } = await import('../data/sessions')
    const s = await startSession()
    await setSessionTasks(s.id, [a.id, b.id])
    return s
  }
  const row = (label: string) => screen.getByText(label).closest('div.relative') as HTMLElement
  const at = (min: number) => vi.setSystemTime(Date.UTC(2026, 10, 9, 17, 42 + min))

  it('lancer A, attendre, lancer B : A s’arrête, B tourne ; durées en h:mm:ss', async () => {
    await running()
    renderApp('/')
    expect(await screen.findByText(labels.session.startedAt('18:42'))).toBeInTheDocument()
    expect(screen.getByText(labels.session.taskCount(2))).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: labels.session.play('m. 23-30') }))
    expect(
      await screen.findByRole('button', { name: labels.session.pause('m. 23-30') }),
    ).toBeInTheDocument()
    at(10)
    await userEvent.click(screen.getByRole('button', { name: labels.session.play('m. 45-52') }))
    expect(
      await screen.findByRole('button', { name: labels.session.pause('m. 45-52') }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: labels.session.play('m. 23-30') }),
    ).toBeInTheDocument()
    at(12)
    await vi.waitFor(() => expect(row('m. 45-52')).toHaveTextContent('0:02:00'), { timeout: 3000 })
    expect(row('m. 23-30')).toHaveTextContent('0:10:00')
    expect(row('m. 45-52')).toHaveAttribute('data-running')
    expect(screen.getByLabelText(labels.session.total)).toHaveTextContent('0:12:00')
    expect((await db.timeSegments.toArray()).filter((s) => s.endedAt === null)).toHaveLength(1)
  })

  it('écran verrouillé 2 min, app fermée puis rouverte : le chrono a avancé de 2 min', async () => {
    await running()
    renderApp('/')
    await userEvent.click(
      await screen.findByRole('button', { name: labels.session.play('m. 23-30') }),
    )
    await screen.findByRole('button', { name: labels.session.pause('m. 23-30') })
    cleanup() // l'app est tuée
    at(2)
    renderApp('/')
    await vi.waitFor(() => expect(row('m. 23-30')).toHaveTextContent('0:02:00'))
    expect(
      screen.getByRole('button', { name: labels.session.pause('m. 23-30') }),
    ).toBeInTheDocument()
  })

  it('pause, puis terminer : confirmation avec la durée, chrono fermé, message', async () => {
    await running()
    renderApp('/')
    await userEvent.click(
      await screen.findByRole('button', { name: labels.session.play('m. 23-30') }),
    )
    await screen.findByRole('button', { name: labels.session.pause('m. 23-30') })
    at(72)
    await userEvent.click(screen.getByRole('button', { name: labels.session.end }))
    const confirm = screen.getByRole('dialog', { name: labels.session.endTitle })
    await vi.waitFor(() => expect(confirm).toHaveTextContent(labels.session.endText('1:12')))
    await userEvent.click(within(confirm).getByRole('button', { name: labels.session.endConfirm }))
    expect(await screen.findByRole('status')).toHaveTextContent(labels.session.saved)
    expect(
      await screen.findByRole('button', { name: new RegExp(labels.session.start) }),
    ).toBeInTheDocument()
    expect((await db.timeSegments.toArray()).every((s) => s.endedAt !== null)).toBe(true)
    expect((await db.sessions.toArray())[0].endedAt).not.toBeNull()
  })
})

describe('Session : ajout seul, retrait à 0:00:00, prévu par tâche (lot 6)', () => {
  it('✕ retire une tâche jamais lancée ; pas de ✕ dès qu’elle a du temps', async () => {
    const { a, b } = await setup()
    const { startSession, setSessionTasks } = await import('../data/sessions')
    const s = await startSession()
    await setSessionTasks(s.id, [a.id, b.id])
    renderApp('/')
    await userEvent.click(
      await screen.findByRole('button', { name: labels.session.play('m. 23-30') }),
    )
    await screen.findByRole('button', { name: labels.session.pause('m. 23-30') })
    expect(screen.queryByRole('button', { name: labels.session.removeTask('m. 23-30') })).toBeNull()
    await userEvent.click(
      screen.getByRole('button', { name: labels.session.removeTask('m. 45-52') }),
    )
    await vi.waitFor(() => expect(screen.queryByText('m. 45-52')).toBeNull())
    expect((await db.sessionTasks.toArray()).map((x) => x.taskId)).toEqual([a.id])
  })

  it('affiche le temps prévu du jour et le reste sous la tâche', async () => {
    const { a, b } = await setup()
    await db.taskDayPlans.put({ taskId: a.id, day: '2026-11-09', durationSec: 3600 })
    const { startSession, setSessionTasks, startTask } = await import('../data/sessions')
    const s = await startSession()
    await setSessionTasks(s.id, [a.id, b.id])
    await startTask(s.id, a.id)
    vi.setSystemTime(Date.UTC(2026, 10, 9, 17, 42 + 45))
    renderApp('/')
    const line = await screen.findByTestId('planned-line')
    await vi.waitFor(() => expect(line).toHaveTextContent('prévu 1:00 · reste 0:15'))
    expect(screen.getAllByTestId('planned-line')).toHaveLength(1) // m. 45-52 n'a pas de prévu
    vi.setSystemTime(Date.UTC(2026, 10, 9, 17, 42 + 70))
    await vi.waitFor(
      () =>
        expect(screen.getByTestId('planned-line')).toHaveTextContent(
          'prévu 1:00 · 0:10 au-dessus du prévu',
        ),
      { timeout: 3000 },
    )
  })
})

describe('Accueil : fait aujourd’hui et avancement du prévu (lot 13)', () => {
  async function addSession(id: string, taskId: string, minutes: number) {
    const start = Date.UTC(2026, 10, 9, 8, 0)
    await db.sessions.add({
      id,
      startedAt: start,
      endedAt: start + minutes * 60_000,
      day: '2026-11-09',
    })
    await db.sessionTasks.add({ sessionId: id, taskId, order: 0, correctedDurationSec: null })
    await db.timeSegments.add({
      id: `${id}-seg`,
      sessionId: id,
      taskId,
      startedAt: start,
      endedAt: start + minutes * 60_000,
    })
  }

  it('bouton : « Fait aujourd’hui 1:00 / 1:30 » ; tâche finie ✓ temps fait ; moitié « 0:30 / 1:00 »', async () => {
    const { a, b, c } = await setup()
    await db.dailyBudgets.put({ day: '2026-11-09', durationSec: 5400 })
    await db.taskDayPlans.bulkPut([
      { taskId: a.id, day: '2026-11-09', durationSec: 1800 },
      { taskId: b.id, day: '2026-11-09', durationSec: 3600 },
      { taskId: c.id, day: '2026-11-09', durationSec: 1200 },
    ])
    await addSession('s1', a.id, 30)
    await addSession('s2', b.id, 30)
    renderApp('/')
    const start = await screen.findByRole('button', { name: labels.session.start })
    await vi.waitFor(() =>
      expect(start).toHaveAccessibleDescription('Fait aujourd’hui 1:00 sur 1:30 de budget'),
    )
    const [done, half, none] = screen.getAllByTestId('planned-today')
    expect(done).toHaveTextContent('terminée, 0:30 faites sur 0:30 prévues')
    expect(within(done).getByText('m. 23-30')).toHaveClass('text-muted')
    expect(done.querySelector('.text-felt')).toHaveTextContent('0:30')
    expect(half).toHaveTextContent('0:30 / 1:00')
    expect(none).toHaveTextContent('— / 0:20')
    expect(document.body).not.toHaveTextContent(/reste/)
  })

  it('sans budget : le réel seul, sans barre ; tâche sans durée : temps fait seul', async () => {
    const { a } = await setup()
    await db.taskDayPlans.put({ taskId: a.id, day: '2026-11-09', durationSec: null })
    await addSession('s1', a.id, 25)
    renderApp('/')
    const start = await screen.findByRole('button', { name: labels.session.start })
    await vi.waitFor(() => expect(start).toHaveAccessibleDescription('Fait aujourd’hui 0:25'))
    expect(start.querySelector('[aria-hidden="true"].h-2, .h-2')).toBeNull()
    const [row] = screen.getAllByTestId('planned-today')
    expect(row).toHaveTextContent('m. 23-30Passages0:250:25 faites')
    expect(row).not.toHaveTextContent('/')
  })

  it('rien de prévu : message et lien « Prévoir ma journée » vers la vue du jour', async () => {
    await setup()
    const router = renderApp('/')
    await userEvent.click(await screen.findByRole('link', { name: labels.session.planMyDay }))
    expect(router.state.location.pathname).toBe('/semaine/jour/2026-11-09')
  })
})

describe('Mot du jour (lot 15)', () => {
  beforeEach(async () => {
    const { resetOpenings } = await import('../data/dayWordStore')
    resetOpenings()
    localStorage.clear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('un message à l’ouverture ; ✕ le ferme ; réouverture 2 min après : message « déjà »', async () => {
    const { registerOpening } = await import('../data/dayWordStore')
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    await setup()
    registerOpening(Date.now())
    renderApp('/')
    const bubble = await screen.findByTestId('day-word')
    expect(bubble.textContent).not.toBe('')
    await userEvent.click(within(bubble).getByRole('button', { name: labels.dayWord.close }))
    expect(screen.queryByTestId('day-word')).toBeNull()

    registerOpening(Date.now() + 2 * 60_000)
    const again = await screen.findByTestId('day-word')
    expect(labels.dayWord.again.map((t) => t())).toContain(again.querySelector('p')!.textContent)
  })

  it('mot d’Adrien : cœur et « Un mot d’Adrien » pour le lecteur d’écran', async () => {
    const { registerOpening } = await import('../data/dayWordStore')
    vi.spyOn(Math, 'random').mockReturnValue(0.1) // < 1/5 : mot d'Adrien
    await setup()
    registerOpening(Date.now())
    renderApp('/')
    const bubble = await screen.findByTestId('day-word')
    expect(bubble).toHaveTextContent(`${labels.dayWord.fromAdrien} : ${labels.dayWord.adrien[0]}`)
    expect(bubble).toHaveTextContent('♥')
  })

  it('pas de mot pendant une session en cours', async () => {
    const { registerOpening } = await import('../data/dayWordStore')
    const { startSession } = await import('../data/sessions')
    await setup()
    await startSession()
    registerOpening(Date.now())
    renderApp('/')
    expect(await screen.findByText(labels.session.empty)).toBeInTheDocument()
    expect(screen.queryByTestId('day-word')).toBeNull()
  })
})

describe('Corriger un chrono pendant la session (lot 17)', () => {
  it('toucher le temps ouvre « Corriger » ; 15 puis Enregistrer : 0:15:00, message', async () => {
    const { startSession, setSessionTasks } = await import('../data/sessions')
    const { a } = await setup()
    const s = await startSession()
    await setSessionTasks(s.id, [a.id])
    renderApp('/')
    await userEvent.click(
      await screen.findByRole('button', { name: labels.session.correctLabel('m. 23-30') }),
    )
    const dialog = screen.getByRole('dialog', { name: labels.session.correctTitle('m. 23-30') })
    expect(dialog).toHaveTextContent(labels.session.correctHint)
    expect(dialog).not.toHaveTextContent(labels.session.correctRunningHint)
    const field = within(dialog).getByLabelText(labels.session.correctDuration)
    await userEvent.clear(field)
    await userEvent.type(field, '15')
    await userEvent.click(within(dialog).getByRole('button', { name: labels.common.save }))
    expect(await screen.findByRole('status')).toHaveTextContent(labels.session.corrected)
    await vi.waitFor(() =>
      expect(
        screen.getByRole('button', { name: labels.session.correctLabel('m. 23-30') }),
      ).toHaveTextContent('0:15:00'),
    )
  })

  it('chrono en cours : la feuille prévient qu’il continue ; case vidée : Enregistrer grisé', async () => {
    const { startSession, startTask } = await import('../data/sessions')
    const { a } = await setup()
    const s = await startSession()
    await startTask(s.id, a.id)
    renderApp('/')
    await userEvent.click(
      await screen.findByRole('button', { name: labels.session.correctLabel('m. 23-30') }),
    )
    const dialog = screen.getByRole('dialog', { name: labels.session.correctTitle('m. 23-30') })
    expect(dialog).toHaveTextContent(labels.session.correctRunningHint)
    await userEvent.clear(within(dialog).getByLabelText(labels.session.correctDuration))
    expect(within(dialog).getByRole('button', { name: labels.common.save })).toBeDisabled()
  })
})
