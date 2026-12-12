import { describe, expect, it } from 'vitest'
import { FEEDBACK_REPLIES, getFeedbackReply, groupFeedbacks } from './feedbackReplies'

describe('état des retours (lot 32)', () => {
  it('retour connu : son état ; retour sans état : null', () => {
    expect(getFeedbackReply('c0e0b780-6580-458b-8958-8753e2df0a45')).toEqual({
      status: 'done',
      note: 'Corrigé : le reste compte tout le temps fait dans la journée',
    })
    expect(getFeedbackReply('inconnu')).toBeNull()
    expect(getFeedbackReply('toString')).toBeNull()
  })

  it('chaque état a une note (explication toujours donnée)', () => {
    for (const reply of Object.values(FEEDBACK_REPLIES)) {
      expect(['done', 'declined']).toContain(reply.status)
      expect(reply.note.trim()).not.toBe('')
    }
  })

  it('lot 33 : range par section, garde l’ordre ; sans état = en attente ; liste vide = sections vides', () => {
    const replies = {
      a: { status: 'done', note: 'ok' },
      b: { status: 'declined', note: 'parce que' },
      d: { status: 'done', note: 'ok' },
    } as const
    const list = [{ id: 'd' }, { id: 'c' }, { id: 'b' }, { id: 'a' }, { id: 'e' }]
    expect(groupFeedbacks(list, replies)).toEqual({
      waiting: [{ id: 'c' }, { id: 'e' }],
      done: [{ id: 'd' }, { id: 'a' }],
      declined: [{ id: 'b' }],
    })
    expect(groupFeedbacks([], replies)).toEqual({ waiting: [], done: [], declined: [] })
  })
})
