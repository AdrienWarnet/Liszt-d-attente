import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../data/db'
import { GENERAL_GOAL, setRecurringGoal } from '../data/goals'
import { createProject, createSection, createTask } from '../data/projects'
import { addManualEntry } from '../data/sessions'
import { planTaskOnDay, setDailyBudget } from '../data/week'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

const H = 3600
const t = labels.goals

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 10, 18, 17)) // mercredi 18 nov., semaine du 16 nov.
  localStorage.clear()
  await clearDb()
})
afterEach(() => vi.useRealTimers())

async function typeDuration(label: string, text: string) {
  const input = await screen.findByLabelText(label)
  await userEvent.click(input)
  await userEvent.clear(input)
  if (text) await userEvent.type(input, text)
  await userEvent.tab()
}

async function setup() {
  const ballade = await createProject({ name: 'Ballade' })
  const liszt = await createProject({ name: 'Liszt' })
  const a = await createTask((await createSection(ballade.id, 'Expo')).id, 'm. 1-35')
  const b = await createTask((await createSection(liszt.id, 'Étude')).id, 'Sauts')
  return { ballade, liszt, a, b }
}

describe('Objectifs (lot 28)', () => {
  it('Plus › Objectifs : général et par projet, enregistrés à partir de cette semaine', async () => {
    const { ballade } = await setup()
    renderApp('/plus')
    await userEvent.click(await screen.findByRole('link', { name: t.moreRow }))
    expect(await screen.findByText(t.intro)).toBeInTheDocument()
    await typeDuration(t.of(t.general), '1000')
    await typeDuration(t.of('Ballade'), '100')
    await vi.waitFor(async () =>
      expect(
        (await db.goals.toArray()).map((g) => [g.key, g.weekStart, g.kind, g.durationSec]),
      ).toEqual(
        expect.arrayContaining([
          [GENERAL_GOAL, '2026-11-16', 'from', 10 * H],
          [ballade.id, '2026-11-16', 'from', 1 * H],
        ]),
      ),
    )
    expect(screen.getByLabelText(t.of('Liszt'))).toHaveValue('')
  })

  it(
    'Semaine : états sous chaque projet, objectif changé pour cette semaine seulement',
    { timeout: 15000 },
    async () => {
      const { ballade, liszt, a, b } = await setup()
      await setDailyBudget('2026-11-16', 3 * H)
      await setRecurringGoal(GENERAL_GOAL, '2026-11-02', 4 * H)
      await setRecurringGoal(ballade.id, '2026-11-02', 1 * H)
      await setRecurringGoal(liszt.id, '2026-11-02', 2 * H)
      await addManualEntry(a.id, '2026-11-16', 1.5 * H)
      await planTaskOnDay(b.id, '2026-11-20', 1.5 * H)
      renderApp('/semaine')

      const general = await screen.findByRole('button', { name: t.edit(t.general) })
      expect(general).toHaveTextContent('4:00 · réel 1:30 · il manque 2:30 au prévu')
      const synthesis = screen.getByTestId('planned-synthesis')
      expect(within(synthesis).getByRole('button', { name: t.edit('Ballade') })).toHaveTextContent(
        t.reached('1:30', '1:00'),
      )
      expect(within(synthesis).getByRole('button', { name: t.edit('Liszt') })).toHaveTextContent(
        'Objectif 2:00 · réel — · il manque 0:30 au prévu',
      )
      expect(document.querySelector('.text-over')).toBeNull() // prévu sous le budget : aucun rouge

      // Liszt : 1:30 cette semaine seulement → le prévu y arrive.
      await userEvent.click(within(synthesis).getByRole('button', { name: t.edit('Liszt') }))
      const sheet = screen.getByRole('dialog', { name: t.sheetTitle('Liszt') })
      expect(within(sheet).getByLabelText(t.allWeeks)).toHaveValue('2:00')
      await typeDuration(t.onlyThisWeek, '130')
      await userEvent.click(within(sheet).getByRole('button', { name: labels.common.save }))
      await vi.waitFor(
        () =>
          expect(screen.getByRole('button', { name: t.edit('Liszt') })).toHaveTextContent(
            `Objectif 1:30 · réel — · ton prévu y arrive${t.thisWeek}`,
          ),
        { timeout: 5000 },
      )
      // La semaine suivante garde l'habitude (2:00).
      await userEvent.click(screen.getByRole('button', { name: labels.week.next }))
      await vi.waitFor(
        () =>
          expect(screen.getByRole('button', { name: t.edit('Liszt') })).toHaveTextContent(
            'Objectif 2:00 · réel — · rien de prévu',
          ),
        { timeout: 5000 },
      )
    },
  )

  it('Semaine sans objectif : invitation à en fixer un', async () => {
    await setup()
    renderApp('/semaine')
    expect(await screen.findByRole('button', { name: t.edit(t.general) })).toHaveTextContent(
      t.setOne,
    )
  })

  it('Bilan : semaine en une phrase, mois en cases et compte', async () => {
    const { ballade, a } = await setup()
    await setRecurringGoal(ballade.id, '2026-11-02', 1 * H)
    await addManualEntry(a.id, '2026-11-03', 1 * H)
    await addManualEntry(a.id, '2026-11-17', 0.5 * H)
    renderApp('/bilan')
    const panel = await screen.findByRole('region', { name: t.panel })
    expect(panel).toHaveTextContent(t.weekCurrent('0:30', '1:00'))
    await userEvent.click(screen.getByRole('button', { name: /changer la période/ }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: labels.report.periods.month }),
    )
    await userEvent.click(screen.getByRole('button', { name: labels.report.periods.show }))
    await vi.waitFor(
      () => expect(screen.getByTestId('goal-row')).toHaveTextContent(t.count(1, 2, true)),
      { timeout: 5000 },
    )
    expect(screen.getByTestId('goal-row').querySelectorAll('i.size-4')).toHaveLength(3)
  })
})
