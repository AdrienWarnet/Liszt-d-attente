import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listCategories } from '../data/categories'
import { db } from '../data/db'
import { createProject, createSection, createTask, listSectionsWithTasks } from '../data/projects'
import { addManualEntry } from '../data/sessions'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

beforeEach(clearDb)

const save = () => screen.getByRole('button', { name: labels.common.save })
const structure = async (projectId: string) =>
  (await listSectionsWithTasks(projectId)).map((s) => [
    s.section.name,
    s.activeTasks.map((t) => t.label),
    s.archivedTasks.map((t) => t.label),
  ])

describe('Créer un projet avec ses sections et tâches (lot 5)', () => {
  it('« + Nouveau projet » ouvre l’éditeur ; plusieurs sections et tâches ; rien en base avant Enregistrer', async () => {
    const router = renderApp('/projets')
    await userEvent.click(await screen.findByRole('link', { name: labels.projects.newProject }))
    expect(router.state.location.pathname).toBe('/projets/nouveau')
    expect(save()).toBeDisabled()

    await userEvent.type(screen.getByLabelText(labels.projects.name), 'Ballade n°1')
    const section1 = screen.getByRole('region', { name: labels.editor.sectionLabel(1) })
    await userEvent.type(
      within(section1).getByLabelText(labels.editor.sectionName),
      'Passages à tempo{Enter}',
    )
    // Entrée dans une tâche ajoute la ligne suivante : on enchaîne au clavier.
    await userEvent.keyboard('m. 23-30{Enter}m. 45-52{Enter}Coda')
    await userEvent.click(screen.getByRole('button', { name: labels.editor.addSection }))
    const section2 = screen.getByRole('region', { name: labels.editor.sectionLabel(2) })
    await userEvent.keyboard('Page 1{Enter}Lignes 3 et 4')
    expect(within(section2).getByLabelText(labels.editor.taskLabel('Page 1', 1))).toHaveValue(
      'Lignes 3 et 4',
    )
    expect(await db.projects.count()).toBe(0)

    await userEvent.click(save())
    expect(await screen.findByRole('status')).toHaveTextContent(labels.editor.saved)
    const [project] = await db.projects.toArray()
    await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/projets/${project.id}`))
    expect(await structure(project.id)).toEqual([
      ['Passages à tempo', ['m. 23-30', 'm. 45-52', 'Coda'], []],
      ['Page 1', ['Lignes 3 et 4'], []],
    ])
    expect(await screen.findByRole('region', { name: 'Passages à tempo' })).toHaveTextContent(
      'Coda',
    )
  })

  it('lot 22 : après l’ajout d’une tâche, corriger la précédente ne renvoie pas le curseur sur la nouvelle', async () => {
    renderApp('/projets/nouveau')
    const first = await screen.findByLabelText(labels.editor.taskLabel('', 1))
    await userEvent.type(first, 'm. 1-8{Enter}')
    const second = screen.getByLabelText(labels.editor.taskLabel('', 2))
    expect(second).toHaveFocus()

    await userEvent.type(first, ' lent')
    expect(first).toHaveValue('m. 1-8 lent')
    expect(first).toHaveFocus()
    expect(second).toHaveValue('')
  })

  it('section sans nom avec des tâches : message, rien n’est créé ; fin avant début : erreur sous le champ', async () => {
    renderApp('/projets/nouveau')
    await userEvent.type(await screen.findByLabelText(labels.projects.name), 'X')
    await userEvent.type(screen.getByLabelText(labels.editor.taskLabel('', 1)), 'une tâche')
    await userEvent.click(save())
    expect(await screen.findByRole('status')).toHaveTextContent(labels.editor.sectionNameRequired)
    await userEvent.type(screen.getByLabelText(labels.projects.startDate), '2026-11-10')
    await userEvent.type(screen.getByLabelText(labels.projects.endDate), '2026-11-09')
    await userEvent.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent(labels.errors.endBeforeStart)
    expect(await db.projects.count()).toBe(0)
  })

  it('Annuler avec des modifications : confirmation ; Abandonner revient sans rien créer', async () => {
    const router = renderApp('/projets')
    await userEvent.click(await screen.findByRole('link', { name: labels.projects.newProject }))
    await userEvent.type(screen.getByLabelText(labels.projects.name), 'Brouillon')
    await userEvent.click(screen.getByRole('button', { name: labels.common.cancel }))
    const dialog = screen.getByRole('dialog', { name: labels.editor.discardTitle })
    await userEvent.click(within(dialog).getByRole('button', { name: labels.editor.discard }))
    expect(router.state.location.pathname).toBe('/projets')
    expect(await db.projects.count()).toBe(0)
  })
})

describe('Modifier un projet (lot 5)', () => {
  async function existing() {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Passages')
    const s2 = await createSection(p.id, 'Page 1')
    const a = await createTask(s1.id, 'm. 23-30')
    await createTask(s1.id, 'm. 45-52')
    await createTask(s2.id, 'Lignes')
    return { p, a }
  }

  it('renomme, ajoute, archive ; retirer puis rétablir ; Enregistrer applique tout d’un coup', async () => {
    const { p } = await existing()
    const router = renderApp(`/projets/${p.id}`)
    await userEvent.click(await screen.findByRole('link', { name: labels.projects.edit }))
    expect(router.state.location.pathname).toBe(`/projets/${p.id}/modifier`)
    const first = await screen.findByRole('region', { name: labels.editor.sectionLabel(1) })
    const label1 = within(first).getByLabelText(labels.editor.taskLabel('Passages', 1))
    expect(label1).toHaveValue('m. 23-30')
    await userEvent.clear(label1)
    await userEvent.type(label1, 'm. 23-30 main gauche')
    await userEvent.click(
      within(first).getByRole('button', { name: labels.editor.archiveTaskLabel('m. 45-52') }),
    )
    expect(within(first).getByText(`(${labels.editor.taskArchived})`)).toBeInTheDocument()
    await userEvent.click(within(first).getByRole('button', { name: labels.editor.addTask }))
    await userEvent.keyboard('Coda')

    const second = screen.getByRole('region', { name: labels.editor.sectionLabel(2) })
    await userEvent.click(
      within(second).getByRole('button', { name: labels.editor.removeTask('Lignes') }),
    )
    expect(within(second).getByText(`(${labels.editor.taskRemoved})`)).toBeInTheDocument()
    await userEvent.click(
      within(second).getByRole('button', { name: labels.editor.restoreLabel('Lignes') }),
    )
    await userEvent.click(
      within(second).getByRole('button', { name: labels.editor.removeSectionLabel('Page 1') }),
    )
    expect(screen.getByText(labels.editor.sectionRemoved('Page 1'))).toBeInTheDocument()

    expect(await structure(p.id)).toEqual([
      ['Passages', ['m. 23-30', 'm. 45-52'], []],
      ['Page 1', ['Lignes'], []],
    ])
    await userEvent.click(save())
    expect(await screen.findByRole('status')).toHaveTextContent(labels.editor.saved)
    await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/projets/${p.id}`))
    expect(await structure(p.id)).toEqual([
      ['Passages', ['m. 23-30 main gauche', 'Coda'], ['m. 45-52']],
    ])
  })

  it('retirer une tâche qui a du temps : message, rien n’est enregistré', async () => {
    const { p, a } = await existing()
    await addManualEntry(a.id, '2026-11-09', 600)
    renderApp(`/projets/${p.id}/modifier`)
    const first = await screen.findByRole('region', { name: labels.editor.sectionLabel(1) })
    await userEvent.click(
      within(first).getByRole('button', { name: labels.editor.removeTask('m. 23-30') }),
    )
    await userEvent.click(save())
    expect(await screen.findByRole('status')).toHaveTextContent(
      labels.editor.hasTime('« m. 23-30 »'),
    )
    expect((await structure(p.id))[0][1]).toEqual(['m. 23-30', 'm. 45-52'])
  })
})

describe('Archiver une section dans l’éditeur (lot 14)', () => {
  it('« Archiver » puis Enregistrer : la section est archivée avec ses tâches, « Rétablir » annule', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Page 1')
    await createTask(s1.id, 'Lignes 3 et 4')
    const coda = await createSection(p.id, 'Coda')
    await createTask(coda.id, 'Arpèges')
    renderApp(`/projets/${p.id}/modifier`)
    await userEvent.click(
      await screen.findByRole('button', { name: labels.editor.archiveSectionLabel('Page 1') }),
    )
    expect(screen.getByText(labels.editor.sectionArchived('Page 1'))).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: labels.editor.restoreLabel('Page 1') }),
    )
    await userEvent.click(
      screen.getByRole('button', { name: labels.editor.archiveSectionLabel('Coda') }),
    )
    await userEvent.click(save())
    await vi.waitFor(async () =>
      expect((await db.sections.get(coda.id))?.archivedAt).toBeTypeOf('number'),
    )
    expect((await db.sections.get(s1.id))?.archivedAt ?? null).toBeNull()
    expect(await db.tasks.where('sectionId').equals(coda.id).count()).toBe(1)
  })
})

describe('Catégorie et couleur dans l’éditeur (lot 26)', () => {
  it('« Table » sur une section puis Enregistrer : la section passe dans Table', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s = await createSection(p.id, 'Analyse')
    await createTask(s.id, 'Harmonies')
    const [piano, table] = await listCategories()
    renderApp(`/projets/${p.id}/modifier`)
    const group = await screen.findByRole('group', {
      name: labels.categories.chooseLabel('Analyse'),
    })
    expect(await within(group).findByRole('button', { name: 'Piano' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect((await db.sections.get(s.id))?.categoryId).toBe(piano.id)
    await userEvent.click(within(group).getByRole('button', { name: 'Table' }))
    await userEvent.click(save())
    await vi.waitFor(async () => expect((await db.sections.get(s.id))?.categoryId).toBe(table.id))
  })

  it('couleur proposée = la moins utilisée ; « Changer » ouvre les 12 couleurs, le choix est enregistré', async () => {
    await createProject({ name: 'Ballade' }) // c0
    const p = await createProject({ name: 'Déchiffrage' }) // c1
    expect(p.color).toBe('c1')
    renderApp(`/projets/${p.id}/modifier`)
    const field = await screen.findByRole('button', { name: /Couleur\s*orange/ })
    await userEvent.click(field)
    const group = within(screen.getByRole('dialog')).getByRole('radiogroup')
    expect(within(group).getAllByRole('radio')).toHaveLength(12)
    expect(within(group).getByRole('radio', { name: 'orange' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    // Le bleu est déjà pris par Ballade : c'est signalé.
    expect(
      within(group).getByRole('radio', { name: labels.colors.option(labels.colors.names.c0, 1) }),
    ).toBeInTheDocument()
    await userEvent.click(within(group).getByRole('radio', { name: 'olive' }))
    await userEvent.click(screen.getByRole('button', { name: labels.colors.choose }))
    expect(await screen.findByRole('button', { name: /Couleur\s*olive/ })).toBeInTheDocument()
    await userEvent.click(save())
    await vi.waitFor(async () => expect((await db.projects.get(p.id))?.color).toBe('c7'))
  })
})

describe('Réorganiser (lots 18 et 23)', () => {
  it('poignée ⠿ sur chaque section et tâche, zone de dépôt pour une section vide, Terminé revient à la saisie', async () => {
    const p = await createProject({ name: 'Ballade' })
    const page1 = await createSection(p.id, 'Page 1')
    await createSection(p.id, 'Coda')
    await createTask(page1.id, 'A')
    await createTask(page1.id, 'B')
    renderApp(`/projets/${p.id}/modifier`)
    await userEvent.click(await screen.findByRole('button', { name: labels.editor.reorder }))
    expect(screen.getByText(labels.editor.reorderHint)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: labels.editor.dragSection('Page 1') }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: labels.editor.dragSection('Coda') }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: labels.editor.dragTask('A') })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: labels.editor.dragTask('B') })).toBeInTheDocument()
    // Coda n'a pas de tâche : on peut y poser une tâche.
    const coda = screen.getByRole('region', { name: labels.editor.sectionLabel(2) })
    expect(within(coda).getByText(labels.editor.dropHere)).toBeInTheDocument()
    // Aucun champ de saisie en mode Réorganiser.
    expect(screen.queryByLabelText(labels.editor.taskLabel('Page 1', 1))).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: labels.editor.reorderDone }))
    expect(screen.getByLabelText(labels.editor.taskLabel('Page 1', 1))).toHaveValue('A')
  })
})
