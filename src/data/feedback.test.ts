import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './db'
import {
  FEEDBACK_FIELDS,
  addFeedback,
  feedbackFormBody,
  listFeedbacks,
  sendPendingFeedbacks,
} from './feedback'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())
beforeEach(async () => {
  await db.feedbacks.clear()
})

const T = Date.UTC(2026, 11, 3, 17, 5) // 18:05 à Paris

describe('retours (lot 20)', () => {
  it('enregistre un retour non envoyé, texte nettoyé ; écran et type absents = null', async () => {
    const f = await addFeedback({ text: '  Vue calendrier  ', screen: null, kind: null }, T)
    expect(await db.feedbacks.get(f.id)).toEqual({
      id: f.id,
      text: 'Vue calendrier',
      screen: null,
      kind: null,
      createdAt: T,
      sentAt: null,
    })
  })

  it('texte vide → refusé, rien d’enregistré', async () => {
    await expect(addFeedback({ text: '   ', screen: 'week', kind: 'idea' })).rejects.toThrow()
    expect(await db.feedbacks.count()).toBe(0)
  })

  it('liste du plus récent au plus ancien', async () => {
    await addFeedback({ text: 'a', screen: null, kind: null }, 1)
    await addFeedback({ text: 'b', screen: null, kind: null }, 2)
    expect((await listFeedbacks()).map((f) => f.text)).toEqual(['b', 'a'])
  })

  it('contenu envoyé : valeurs du formulaire ; champs absents non envoyés', async () => {
    const full = await addFeedback({ text: 'Bug', screen: 'week', kind: 'problem' }, T)
    const body = feedbackFormBody(full, '1.0')
    expect(body.get(FEEDBACK_FIELDS.text)).toBe('Bug')
    expect(body.get(FEEDBACK_FIELDS.screen)).toBe('Semaine')
    expect(body.get(FEEDBACK_FIELDS.kind)).toBe('Problème')
    expect(body.get(FEEDBACK_FIELDS.date)).toBe('2026-12-03 18:05')
    expect(body.get(FEEDBACK_FIELDS.version)).toBe('1.0')
    expect(body.get(FEEDBACK_FIELDS.id)).toBe(full.id)
    const bare = await addFeedback({ text: 'x', screen: null, kind: null }, T)
    const bareBody = feedbackFormBody(bare, '1.0')
    expect(bareBody.has(FEEDBACK_FIELDS.screen)).toBe(false)
    expect(bareBody.has(FEEDBACK_FIELDS.kind)).toBe(false)
  })

  it('envoie les retours en attente, du plus ancien au plus récent, une seule fois', async () => {
    await addFeedback({ text: 'deux', screen: null, kind: null }, 2)
    await addFeedback({ text: 'un', screen: null, kind: null }, 1)
    const post = vi.fn<(b: URLSearchParams) => Promise<unknown>>(async () => undefined)
    expect(await sendPendingFeedbacks({ post, now: () => 50, online: true })).toBe(2)
    expect(post.mock.calls.map(([b]) => b.get(FEEDBACK_FIELDS.text))).toEqual(['un', 'deux'])
    expect((await listFeedbacks()).map((f) => f.sentAt)).toEqual([50, 50])
    expect(await sendPendingFeedbacks({ post, online: true })).toBe(0)
    expect(post).toHaveBeenCalledTimes(2)
  })

  it('hors ligne : rien n’est tenté, le retour reste en attente', async () => {
    await addFeedback({ text: 'a', screen: null, kind: null }, 1)
    const post = vi.fn<(b: URLSearchParams) => Promise<unknown>>(async () => undefined)
    expect(await sendPendingFeedbacks({ post, online: false })).toBe(0)
    expect(post).not.toHaveBeenCalled()
    expect((await listFeedbacks())[0].sentAt).toBeNull()
  })

  it('échec réseau : s’arrête, les suivants restent en attente et repartiront', async () => {
    await addFeedback({ text: 'a', screen: null, kind: null }, 1)
    await addFeedback({ text: 'b', screen: null, kind: null }, 2)
    const post = vi
      .fn<(b: URLSearchParams) => Promise<unknown>>()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await sendPendingFeedbacks({ post, now: () => 9, online: true })).toBe(1)
    expect(post).toHaveBeenCalledTimes(2)
    const [b, a] = await listFeedbacks()
    expect(a.sentAt).toBe(9)
    expect(b.sentAt).toBeNull()
  })

  it('deux envois lancés en même temps : chaque retour ne part qu’une fois', async () => {
    await addFeedback({ text: 'a', screen: null, kind: null }, 1)
    const post = vi.fn<(b: URLSearchParams) => Promise<unknown>>(async () => undefined)
    await Promise.all([
      sendPendingFeedbacks({ post, online: true }),
      sendPendingFeedbacks({ post, online: true }),
    ])
    expect(post).toHaveBeenCalledTimes(1)
  })
})
