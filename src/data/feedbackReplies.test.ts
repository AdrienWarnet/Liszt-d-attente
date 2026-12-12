import { describe, expect, it } from 'vitest'
import { FEEDBACK_REPLIES, getFeedbackReply } from './feedbackReplies'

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
      expect(['done', 'planned', 'declined']).toContain(reply.status)
      expect(reply.note.trim()).not.toBe('')
    }
  })
})
