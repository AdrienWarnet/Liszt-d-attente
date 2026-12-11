import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../data/db'
import { archiveTask, createProject, createSection, createTask } from '../data/projects'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

beforeEach(clearDb)

describe('Détail projet (consultation, lot 5)', () => {
  it('sans section : invite à en ajouter, lien vers l’écran d’édition', async () => {
    const p = await createProject({ name: 'Ballade' })
    const router = renderApp(`/projets/${p.id}`)
    expect(await screen.findByText(labels.projects.noSection)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: labels.editor.fillProject }))
    expect(router.state.location.pathname).toBe(`/projets/${p.id}/modifier`)
  })

  it('affiche sections et tâches dans l’ordre, sans champ de saisie de tâche', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Passages')
    const s2 = await createSection(p.id, 'Page 1')
    await createTask(s1.id, 'm. 23-30')
    await createTask(s1.id, 'm. 45-52')
    await createTask(s2.id, 'Lignes 3 et 4')
    renderApp(`/projets/${p.id}`)
    const first = await screen.findByRole('region', { name: 'Passages' })
    expect(
      within(first)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['m. 23-30', 'm. 45-52'])
    expect(screen.getByRole('region', { name: 'Page 1' })).toHaveTextContent('Lignes 3 et 4')
    expect(screen.queryByPlaceholderText(labels.projects.addTask)).toBeNull()
    expect(screen.getByRole('link', { name: labels.projects.edit })).toHaveAttribute(
      'href',
      `/projets/${p.id}/modifier`,
    )
    // Lot 25 : plus de bouton Planning.
    expect(screen.queryByRole('link', { name: 'Planning' })).toBeNull()
  })

  it('avancement enregistré à la sortie du champ ; vidé → null', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s = await createSection(p.id, 'Page 1')
    renderApp(`/projets/${p.id}`)
    const field = await screen.findByLabelText(labels.projects.progressLabel('Page 1'))
    await userEvent.type(field, 'Tempo 80')
    await userEvent.tab()
    expect((await db.sections.get(s.id))?.progress).toBe('Tempo 80')
    await userEvent.clear(field)
    await userEvent.tab()
    expect((await db.sections.get(s.id))?.progress).toBeNull()
  })

  it('tâches archivées : compteur et réactivation à leur place', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s = await createSection(p.id, 'Page 1')
    const a = await createTask(s.id, 'Lignes 1 et 2')
    await createTask(s.id, 'Lignes 3 et 4')
    await archiveTask(a.id)
    renderApp(`/projets/${p.id}`)
    const section = await screen.findByRole('region', { name: 'Page 1' })
    await userEvent.click(await within(section).findByText(labels.projects.archivedTasks(1)))
    await userEvent.click(
      within(section).getByRole('button', { name: `${labels.projects.reactivate} Lignes 1 et 2` }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(labels.projects.taskReactivated)
    await within(section).findByText('Lignes 1 et 2', { selector: 'li' })
    expect(
      within(section)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
        .slice(0, 2),
    ).toEqual(['Lignes 1 et 2', 'Lignes 3 et 4'])
  })
})

describe('Supprimer un projet', () => {
  it('Annuler ne change rien', async () => {
    const p = await createProject({ name: 'Sonate' })
    renderApp(`/projets/${p.id}`)
    await userEvent.click(await screen.findByRole('button', { name: labels.projects.delete }))
    const dialog = screen.getByRole('dialog', { name: labels.projects.deleteTitle('Sonate') })
    expect(dialog).toHaveTextContent(labels.projects.deleteText)
    await userEvent.click(within(dialog).getByRole('button', { name: labels.common.cancel }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect((await db.projects.get(p.id))?.deletedAt).toBeNull()
  })

  it('Supprimer ramène à Projets, sans le projet, qui reste en base', async () => {
    const p = await createProject({ name: 'Sonate' })
    const s = await createSection(p.id, 'Mvt 2')
    await createTask(s.id, 'Exposition')
    const router = renderApp(`/projets/${p.id}`)
    await userEvent.click(await screen.findByRole('button', { name: labels.projects.delete }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: labels.projects.delete }))
    expect(await screen.findByRole('status')).toHaveTextContent(labels.projects.deleted)
    expect(router.state.location.pathname).toBe('/projets')
    expect(await screen.findByText(labels.projects.empty)).toBeInTheDocument()
    expect((await db.projects.get(p.id))?.deletedAt).toEqual(expect.any(Number))
    expect(await db.tasks.count()).toBe(1)
  })
})

describe('Archiver un projet ou une section (lot 14)', () => {
  it('archiver le projet : bandeau, « Archive » en bas de la liste, réactiver', async () => {
    const p = await createProject({ name: 'Ballade' })
    await createProject({ name: 'Sonatine' })
    const router = renderApp(`/projets/${p.id}`)
    await userEvent.click(
      await screen.findByRole('button', { name: labels.projects.archiveProject }),
    )
    expect(await screen.findByText(labels.projects.archivedBanner)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: labels.projects.archiveProject })).toBeNull()

    await router.navigate('/projets')
    const archive = await screen.findByRole('region', { name: labels.projects.archiveHeading })
    expect(within(archive).getByText('Ballade')).toBeInTheDocument()
    expect(within(archive).queryByText('Sonatine')).toBeNull()

    await userEvent.click(within(archive).getByText('Ballade'))
    await userEvent.click(
      await screen.findByRole('button', { name: labels.projects.reactivateProject }),
    )
    expect(
      await screen.findByRole('button', { name: labels.projects.archiveProject }),
    ).toBeInTheDocument()
    expect((await db.projects.get(p.id))?.archivedAt).toBeNull()
  })

  it('section archivée : en bas, « Sections archivées », réactivable', async () => {
    const p = await createProject({ name: 'Ballade' })
    await createSection(p.id, 'Page 1')
    const coda = await createSection(p.id, 'Coda')
    await createTask(coda.id, 'Arpèges')
    await db.sections.update(coda.id, { archivedAt: Date.now() })
    renderApp(`/projets/${p.id}`)
    const archived = await screen.findByRole('region', { name: labels.projects.archivedSections })
    expect(archived).toHaveTextContent('Coda1 tâche')
    expect(screen.queryByRole('region', { name: 'Coda' })).toBeNull()
    await userEvent.click(
      within(archived).getByRole('button', { name: labels.projects.reactivateSection('Coda') }),
    )
    expect(await screen.findByRole('region', { name: 'Coda' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: labels.projects.archivedSections })).toBeNull()
  })
})

describe('Objectif du projet dans sa fiche (lot 28)', () => {
  it('sans objectif : « touche pour en fixer un » ; la feuille l’enregistre à partir de cette semaine', async () => {
    const p = await createProject({ name: 'Ballade' })
    renderApp(`/projets/${p.id}`)
    const row = await screen.findByRole('button', { name: labels.goals.edit('Ballade') })
    expect(row).toHaveTextContent(labels.goals.setOne)
    await userEvent.click(row)
    const box = within(screen.getByRole('dialog')).getByLabelText(labels.goals.allWeeks)
    await userEvent.type(box, '300')
    await userEvent.tab()
    await userEvent.click(screen.getByRole('button', { name: labels.common.save }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: labels.goals.edit('Ballade') })).toHaveTextContent(
        '3:00 · réel — · rien de prévu',
      ),
    )
    const goals = await db.goals.toArray()
    expect(goals.map((g) => [g.key, g.kind, g.durationSec])).toEqual([[p.id, 'from', 3 * 3600]])
  })

  it('projet archivé : pas de ligne d’objectif', async () => {
    const p = await createProject({ name: 'Ballade' })
    await db.projects.update(p.id, { archivedAt: Date.now() })
    renderApp(`/projets/${p.id}`)
    await screen.findByText(labels.projects.archivedBanner)
    expect(screen.queryByRole('button', { name: labels.goals.edit('Ballade') })).toBeNull()
  })
})
