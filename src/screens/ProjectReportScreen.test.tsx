import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  archiveTask,
  createProject,
  createSection,
  createTask,
  updateSection,
} from '../data/projects'
import { addManualEntry } from '../data/sessions'
import { planTaskOnDay } from '../data/week'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

const H = 3600
beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 10, 17)) // mardi 10 nov.
  localStorage.clear()
  await clearDb()
})
afterEach(() => vi.useRealTimers())

const choosePeriod = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: /changer la période/ }))
  const sheet = screen.getByRole('dialog')
  await userEvent.click(within(sheet).getByRole('button', { name }))
  await userEvent.click(within(sheet).getByRole('button', { name: labels.report.periods.show }))
}

describe('Écran Bilan d’un projet (6.5, revu au lot 27)', () => {
  it('depuis la fiche : toute la vie du projet, travaillé face au prévu, sections et avancement', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Passages')
    const s2 = await createSection(p.id, 'Page 1')
    const a = await createTask(s1.id, 'm. 23-30')
    const b = await createTask(s2.id, 'Lignes')
    await addManualEntry(a.id, '2026-11-03', 1 * H)
    await addManualEntry(b.id, '2026-11-09', 2 * H)
    await planTaskOnDay(b.id, '2026-11-11', 1.5 * H)
    await updateSection(s1.id, { progress: 'Tempo 80' })
    await archiveTask(a.id)

    const router = renderApp(`/projets/${p.id}`)
    await userEvent.click(await screen.findByRole('link', { name: labels.projects.report }))
    expect(router.state.location.pathname).toBe(`/projets/${p.id}/bilan`)
    expect(await screen.findByText(labels.report.workedFor('1:30'))).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: labels.report.periods.change(labels.report.periods.allTitle),
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: labels.report.seeAll })).toBeNull()
    // Du 3 au 11 nov. : un jour par ligne.
    const rows = screen.getByRole('region', { name: labels.report.rows.day })
    expect(rows).toHaveTextContent('lun. 9')
    expect(rows).toHaveTextContent(labels.report.rowPlanned('1:30'))
    expect(document.querySelector('.text-over, .bg-over')).toBeNull()

    const sections = screen.getByRole('region', { name: labels.report.bySection })
    expect(sections).toHaveTextContent('Page 12:0067 %')
    expect(sections).toHaveTextContent('Passages1:0033 %')
    expect(sections).toHaveTextContent('« Tempo 80 »')
    expect(sections).toHaveTextContent(labels.day.archived)
    expect(sections).toHaveTextContent(labels.report.noProgress)

    await choosePeriod(labels.report.periods.month)
    expect(await screen.findByText('Novembre 2026')).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: labels.report.rows.week })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: labels.report.seeAll }))
    expect(await screen.findByText(labels.report.periods.allTitle)).toBeInTheDocument()
  })

  it('projet sans aucune donnée : « — », pas de prévu, rien de travaillé', async () => {
    const p = await createProject({ name: 'Déchiffrage' })
    await createSection(p.id, 'Clementi')
    renderApp(`/projets/${p.id}/bilan`)
    expect(await screen.findByText(labels.report.nothing)).toBeInTheDocument()
    expect(screen.getByText(labels.report.noPlanned)).toBeInTheDocument()
    expect(screen.getByText(labels.report.worked).previousSibling).toHaveTextContent('—')
  })
})
