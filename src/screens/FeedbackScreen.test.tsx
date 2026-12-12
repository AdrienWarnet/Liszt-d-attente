import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../data/db'
import { FEEDBACK_FIELDS, FEEDBACK_FORM_URL } from '../data/feedback'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'

const t = labels.feedback
const fetchMock = vi.fn<typeof fetch>(async () => new Response())

beforeEach(async () => {
  await clearDb()
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Écran Faire un retour (lot 20)', () => {
  it('Plus › Faire un retour : écrire, choisir le type, envoyer ; le retour apparaît envoyé', async () => {
    const user = userEvent.setup()
    renderApp('/plus')
    await user.click(await screen.findByRole('link', { name: t.moreRow }))
    expect(await screen.findByText(t.empty)).toBeInTheDocument()

    const send = screen.getByRole('button', { name: t.send })
    expect(send).toBeDisabled()
    await user.type(screen.getByLabelText(t.textLabel), 'Vue calendrier de la semaine')
    const kinds = screen.getByRole('group', { name: t.kindLabel })
    await user.click(within(kinds).getByRole('button', { name: t.kinds.idea }))
    await user.click(
      within(screen.getByRole('group', { name: t.screenLabel })).getByRole('button', {
        name: t.screens.week,
      }),
    )
    await user.click(send)

    expect(await screen.findByText(t.sent)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(FEEDBACK_FORM_URL)
    const body = init.body as URLSearchParams
    expect(body.get(FEEDBACK_FIELDS.text)).toBe('Vue calendrier de la semaine')
    expect(body.get(FEEDBACK_FIELDS.kind)).toBe('Idée')
    expect(body.get(FEEDBACK_FIELDS.screen)).toBe('Semaine')

    const item = await screen.findByText('Vue calendrier de la semaine')
    const card = item.closest('li')!
    expect(within(card).getByText(/Idée · Semaine/)).toBeInTheDocument()
    expect(within(card).getByText(/^Envoyé le/)).toBeInTheDocument()
    expect(screen.getByLabelText(t.textLabel)).toHaveValue('')
  })

  it('sans réseau : retour gardé « En attente d’envoi », rien n’est tenté', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const user = userEvent.setup()
    renderApp('/plus/retours')
    await user.type(await screen.findByLabelText(t.textLabel), 'Le chrono saute')
    await user.click(screen.getByRole('button', { name: t.send }))

    expect(await screen.findByText(t.queued)).toBeInTheDocument()
    expect(await screen.findByText(t.pending)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    const [saved] = await db.feedbacks.toArray()
    expect(saved).toMatchObject({ text: 'Le chrono saute', screen: null, kind: null, sentAt: null })
  })

  it('lot 32 : sous un retour traité, l’état donné par Adrien ; rien sous un retour sans état', async () => {
    const day = new Date(2026, 11, 10, 9).getTime()
    await db.feedbacks.bulkAdd([
      {
        id: '68491b93-f1ff-4dca-a7d6-59d786c1e4b0',
        text: 'Retour traité',
        screen: null,
        kind: null,
        createdAt: day,
        sentAt: day,
      },
      {
        id: 'sans-etat',
        text: 'Retour en attente',
        screen: null,
        kind: null,
        createdAt: day,
        sentAt: day,
      },
    ])
    renderApp('/plus/retours')
    const done = (await screen.findByText('Retour traité')).closest('li')!
    const reply = within(done).getByText(t.reply(t.replies.done, 'Merci, c’est noté'))
    expect(reply).toHaveClass('text-felt')
    const other = screen.getByText('Retour en attente').closest('li')!
    expect(within(other).getAllByRole('paragraph')).toHaveLength(3)
    expect(within(other).queryByText(/Pris en compte|Prévu|Pas retenu/)).toBeNull()
  })

  it('une puce touchée deux fois est décochée (champ facultatif)', async () => {
    const user = userEvent.setup()
    renderApp('/plus/retours')
    const idea = within(await screen.findByRole('group', { name: t.kindLabel })).getByRole(
      'button',
      { name: t.kinds.idea },
    )
    await user.click(idea)
    expect(idea).toHaveAttribute('aria-pressed', 'true')
    await user.click(idea)
    expect(idea).toHaveAttribute('aria-pressed', 'false')
  })
})
