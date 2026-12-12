import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { archiveCategory, ensureCategories, listCategories } from '../data/categories'
import { db } from '../data/db'
import { createProject, createSection } from '../data/projects'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

const t = labels.categories

beforeEach(async () => {
  await clearDb()
  await ensureCategories()
})

const sheet = () => screen.getByRole('dialog')

describe('Plus › Catégories (lot 26)', () => {
  it('la ligne de Plus liste les catégories actives et ouvre l’écran', async () => {
    renderApp('/plus')
    const link = await screen.findByRole('link', { name: /Catégories\s*Piano, Table/ })
    await userEvent.click(link)
    expect(await screen.findByRole('heading', { name: t.title })).toBeInTheDocument()
  })

  it('ajouter, renommer, archiver puis réactiver', async () => {
    const p = await createProject({ name: 'Ballade' })
    await createSection(p.id, 'Page 1')
    renderApp('/plus/categories')
    expect(await screen.findByRole('button', { name: /Piano\s*1 section/ })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: t.add }))
    await userEvent.type(within(sheet()).getByLabelText(t.name), 'Violon')
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.common.save }))
    expect(
      await screen.findByRole('button', { name: /Violon\s*aucune section/ }),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Table/ }))
    const name = within(sheet()).getByLabelText(t.name)
    await userEvent.clear(name)
    await userEvent.type(name, 'Écrit')
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.common.save }))
    expect(await screen.findByRole('button', { name: /^Écrit/ })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Violon/ }))
    await userEvent.click(within(sheet()).getByRole('button', { name: t.archive }))
    expect(await screen.findByText(t.archivedTitle)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: t.reactivateLabel('Violon') }))
    expect(await screen.findByRole('button', { name: /^Violon/ })).toBeInTheDocument()
    expect(screen.queryByText(t.archivedTitle)).toBeNull()
  })

  it('la dernière catégorie active ne s’archive pas : message, rien ne change', async () => {
    const [, table] = await listCategories()
    await archiveCategory(table.id)
    renderApp('/plus/categories')
    await userEvent.click(await screen.findByRole('button', { name: /^Piano/ }))
    await userEvent.click(within(sheet()).getByRole('button', { name: t.archive }))
    expect(await within(sheet()).findByRole('alert')).toHaveTextContent(t.lastCategory)
    expect((await listCategories())[0].archivedAt).toBeNull()
  })
})

describe('Objectif par semaine d’une catégorie (lot 30)', () => {
  it('se règle dans la feuille de la catégorie ; prérempli ; affiché dans la liste', async () => {
    renderApp('/plus/categories')
    await userEvent.click(await screen.findByRole('button', { name: /^Piano/ }))
    const goal = within(sheet()).getByLabelText(labels.goals.field)
    expect(goal).toHaveValue('')
    await userEvent.type(goal, '600')
    await userEvent.tab()
    await userEvent.click(within(sheet()).getByRole('button', { name: labels.common.save }))
    expect(
      await screen.findByRole(
        'button',
        { name: new RegExp(labels.goals.perWeek('6:00')) },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument()
    const [piano] = await listCategories()
    expect((await db.goals.toArray()).map((g) => [g.key, g.kind, g.durationSec])).toEqual([
      [piano.id, 'from', 6 * 3600],
    ])
    await userEvent.click(screen.getByRole('button', { name: /^Piano/ }))
    expect(within(sheet()).getByLabelText(labels.goals.field)).toHaveValue('6:00')
  })
})
