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

const sheet = () => screen.getByRole('dialog')
const region = (name: string) => screen.getByRole('region', { name })
const openTask = (label: string) =>
  userEvent.click(screen.getByRole('button', { name: labels.editor.editTask(label) }))
const openSection = (name: string) =>
  userEvent.click(screen.getByRole('button', { name: labels.editor.editSection(name) }))
const inSheet = (name: string) => within(sheet()).getByRole('button', { name: new RegExp(name) })

describe('Créer un projet avec ses sections et tâches (lots 5 et 26)', () => {
  it('« + Nouveau projet » ; section dans une feuille ; Entrée enchaîne les tâches ; rien en base avant Enregistrer', async () => {
    const router = renderApp('/projets')
    await userEvent.click(await screen.findByRole('link', { name: labels.projects.newProject }))
    expect(router.state.location.pathname).toBe('/projets/nouveau')
    expect(save()).toBeDisabled()

    await userEvent.type(screen.getByLabelText(labels.projects.name), 'Ballade n°1')
    await userEvent.click(screen.getByRole('button', { name: labels.editor.addSection }))
    expect(within(sheet()).getByRole('heading')).toHaveTextContent(labels.editor.newSectionTitle)
    expect(
      within(sheet()).getByRole('button', { name: labels.editor.addSectionConfirm }),
    ).toBeDisabled()
    await userEvent.keyboard('Passages à tempo{Enter}')
    expect(screen.queryByRole('dialog')).toBeNull()
    // Le curseur est dans « Ajouter une tâche » de la nouvelle section : on enchaîne au clavier.
    const add1 = screen.getByLabelText(labels.editor.addTaskLabel('Passages à tempo'))
    expect(add1).toHaveFocus()
    await userEvent.keyboard('m. 23-30{Enter}m. 45-52{Enter}Coda{Enter}')
    expect(add1).toHaveFocus()
    expect(add1).toHaveValue('')
    expect(
      within(region('Passages à tempo')).getAllByRole('button', { name: /Modifier la tâche/ }),
    ).toHaveLength(3)

    await userEvent.click(screen.getByRole('button', { name: labels.editor.addSection }))
    await userEvent.keyboard('Page 1{Enter}')
    // Texte laissé dans le champ : ajouté quand on en sort (ici, en touchant Enregistrer).
    await userEvent.keyboard('Lignes 3 et 4')
    expect(await db.projects.count()).toBe(0)

    await userEvent.click(save())
    expect(await screen.findByText(labels.editor.saved)).toBeInTheDocument()
    const [project] = await db.projects.toArray()
    await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/projets/${project.id}`))
    expect(await structure(project.id)).toEqual([
      ['Passages à tempo', ['m. 23-30', 'm. 45-52', 'Coda'], []],
      ['Page 1', ['Lignes 3 et 4'], []],
    ])
  })

  it('fin avant début : erreur sous le champ, rien n’est créé', async () => {
    renderApp('/projets/nouveau')
    await userEvent.type(await screen.findByLabelText(labels.projects.name), 'X')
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

describe('Modifier un projet (lots 5 et 26)', () => {
  async function existing() {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Passages')
    const s2 = await createSection(p.id, 'Page 1')
    const a = await createTask(s1.id, 'm. 23-30')
    await createTask(s1.id, 'm. 45-52')
    await createTask(s2.id, 'Lignes')
    return { p, a }
  }

  it('renomme, déplace, ajoute, archive ; retirer puis rétablir ; Enregistrer applique tout d’un coup', async () => {
    const { p } = await existing()
    const router = renderApp(`/projets/${p.id}`)
    await userEvent.click(await screen.findByRole('link', { name: labels.projects.edit }))
    expect(router.state.location.pathname).toBe(`/projets/${p.id}/modifier`)

    // Toucher une tâche ouvre sa feuille : libellé et section.
    await openTask(await screen.findByText('m. 23-30').then((e) => e.textContent!))
    const label = within(sheet()).getByLabelText(labels.editor.taskLabel)
    expect(label).toHaveValue('m. 23-30')
    await userEvent.clear(label)
    await userEvent.type(label, 'm. 23-30 main gauche')
    await userEvent.click(within(sheet()).getByRole('button', { name: 'Page 1' }))
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.editor.ok }))
    expect(within(region('Page 1')).getByText('m. 23-30 main gauche')).toBeInTheDocument()

    await openTask('m. 45-52')
    await userEvent.click(inSheet(labels.editor.archiveTask))
    expect(within(region('Passages')).getByText(/sera archivée/)).toBeInTheDocument()
    await userEvent.type(
      within(region('Passages')).getByLabelText(labels.editor.addTaskLabel('Passages')),
      'Coda{Enter}',
    )

    await openTask('Lignes')
    await userEvent.click(inSheet(labels.editor.removeTask))
    expect(within(region('Page 1')).getByText(/sera retirée/)).toBeInTheDocument()
    await userEvent.click(
      within(region('Page 1')).getByRole('button', { name: labels.editor.restoreLabel('Lignes') }),
    )

    expect(await structure(p.id)).toEqual([
      ['Passages', ['m. 23-30', 'm. 45-52'], []],
      ['Page 1', ['Lignes'], []],
    ])
    await userEvent.click(save())
    expect(await screen.findByText(labels.editor.saved)).toBeInTheDocument()
    await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/projets/${p.id}`))
    expect(await structure(p.id)).toEqual([
      ['Passages', ['Coda'], ['m. 45-52']],
      ['Page 1', ['Lignes', 'm. 23-30 main gauche'], []],
    ])
  })

  it('tâche avec du temps : durée affichée, « Retirer » impossible (archiver à la place) ; idem pour sa section', async () => {
    const { p, a } = await existing()
    await addManualEntry(a.id, '2026-11-09', 600)
    renderApp(`/projets/${p.id}/modifier`)
    expect(
      await screen.findByRole('button', { name: labels.editor.editTask('m. 23-30') }),
    ).toHaveTextContent('0:10')
    await openTask('m. 23-30')
    expect(inSheet(labels.editor.removeTask)).toBeDisabled()
    expect(sheet()).toHaveTextContent(labels.editor.removeTaskBlocked)
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.common.cancel }))
    await openSection('Passages')
    expect(inSheet(labels.editor.removeSection)).toBeDisabled()
    expect(sheet()).toHaveTextContent(labels.editor.removeSectionBlocked)
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.common.cancel }))
    // Sans temps : on peut retirer une section, elle l'est à l'enregistrement.
    await openSection('Page 1')
    await userEvent.click(inSheet(labels.editor.removeSection))
    expect(screen.getByText(labels.editor.sectionRemoved('Page 1'))).toBeInTheDocument()
    await userEvent.click(save())
    await vi.waitFor(async () =>
      expect(await structure(p.id)).toEqual([['Passages', ['m. 23-30', 'm. 45-52'], []]]),
    )
  })
})

describe('Archiver une section dans l’éditeur (lot 14)', () => {
  it('« Archiver la section » puis Enregistrer : la section est archivée avec ses tâches, « Rétablir » annule', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s1 = await createSection(p.id, 'Page 1')
    await createTask(s1.id, 'Lignes 3 et 4')
    const coda = await createSection(p.id, 'Coda')
    await createTask(coda.id, 'Arpèges')
    renderApp(`/projets/${p.id}/modifier`)
    await userEvent.click(
      await screen.findByRole('button', { name: labels.editor.editSection('Page 1') }),
    )
    await userEvent.click(inSheet(labels.editor.archiveSection))
    expect(screen.getByText(labels.editor.sectionArchived('Page 1'))).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: labels.editor.restoreLabel('Page 1') }),
    )
    await openSection('Coda')
    await userEvent.click(inSheet(labels.editor.archiveSection))
    await userEvent.click(save())
    await vi.waitFor(async () =>
      expect((await db.sections.get(coda.id))?.archivedAt).toBeTypeOf('number'),
    )
    expect((await db.sections.get(s1.id))?.archivedAt ?? null).toBeNull()
    expect(await db.tasks.where('sectionId').equals(coda.id).count()).toBe(1)
  })
})

describe('Catégorie et couleur dans l’éditeur (lot 26)', () => {
  it('« Table » dans la feuille de la section puis Enregistrer : la section passe dans Table', async () => {
    const p = await createProject({ name: 'Ballade' })
    const s = await createSection(p.id, 'Analyse')
    await createTask(s.id, 'Harmonies')
    const [piano, table] = await listCategories()
    renderApp(`/projets/${p.id}/modifier`)
    await userEvent.click(
      await screen.findByRole('button', { name: labels.editor.editSection('Analyse') }),
    )
    const group = within(sheet()).getByRole('group', { name: labels.editor.category })
    expect(await within(group).findByRole('button', { name: 'Piano' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect((await db.sections.get(s.id))?.categoryId).toBe(piano.id)
    await userEvent.click(within(group).getByRole('button', { name: 'Table' }))
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.editor.ok }))
    // La catégorie autre que Piano s'affiche à côté du nom.
    expect(
      screen.getByRole('button', { name: labels.editor.editSection('Analyse') }),
    ).toHaveTextContent('Table')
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

describe('Déplacer (lots 18, 23 et 26)', () => {
  it('poignée ⠿ toujours visible sur chaque section et tâche, sans mode à part', async () => {
    const p = await createProject({ name: 'Ballade' })
    const page1 = await createSection(p.id, 'Page 1')
    await createSection(p.id, 'Coda')
    await createTask(page1.id, 'A')
    await createTask(page1.id, 'B')
    renderApp(`/projets/${p.id}/modifier`)
    expect(
      await screen.findByRole('button', { name: labels.editor.dragSection('Page 1') }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: labels.editor.dragSection('Coda') }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: labels.editor.dragTask('A') })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: labels.editor.dragTask('B') })).toBeInTheDocument()
    expect(screen.getByText(labels.editor.sectionsHint)).toBeInTheDocument()
  })
})

describe('Objectif par semaine à la création (lot 28)', () => {
  it('saisi à la création : enregistré avec le projet ; vide : rien', async () => {
    renderApp('/projets/nouveau')
    await userEvent.type(await screen.findByLabelText(labels.projects.name), 'Nocturne')
    const goal = screen.getByLabelText(labels.goals.projectField)
    expect(goal).toHaveValue('')
    await userEvent.type(goal, '230')
    await userEvent.tab()
    expect(goal).toHaveValue('2:30')
    await userEvent.click(save())
    await vi.waitFor(async () => expect(await db.goals.count()).toBe(1))
    const [row] = await db.goals.toArray()
    expect(row).toMatchObject({ kind: 'from', durationSec: 2.5 * 3600 })
    expect(row.key).toBe((await db.projects.toArray())[0].id)
  })

  it('modification : l’objectif en vigueur est prérempli', async () => {
    const p = await createProject({ name: 'Ballade' })
    renderApp(`/projets/${p.id}`)
    await userEvent.click(await screen.findByRole('button', { name: labels.goals.edit('Ballade') }))
    const box = within(screen.getByRole('dialog')).getByLabelText(labels.goals.allWeeks)
    await userEvent.type(box, '100')
    await userEvent.tab()
    await userEvent.click(screen.getByRole('button', { name: labels.common.save }))
    await vi.waitFor(async () => expect(await db.goals.count()).toBe(1))
    await userEvent.click(screen.getByRole('link', { name: labels.projects.edit }))
    expect(await screen.findByLabelText(labels.goals.projectField)).toHaveValue('1:00')
  })
})
