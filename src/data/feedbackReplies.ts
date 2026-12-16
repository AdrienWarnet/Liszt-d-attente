// Lot 32 : état donné par Adrien à chaque retour d'Adele, livré avec les mises à jour
// de l'app (pas de serveur). Le dépôt est public : seulement l'identifiant du retour
// et une note courte, jamais le texte du retour.
// À chaque lot qui traite un retour d'Adele, mettre à jour cette liste avant la mise en ligne.

// Lot 33 : « Prévu » retiré (un retour est soit en attente, soit pris en compte, soit pas retenu).
export type FeedbackReplyStatus = 'done' | 'declined'

export interface FeedbackReply {
  status: FeedbackReplyStatus
  /** Note courte, toujours renseignée (explication obligatoire pour « declined »). */
  note: string
}

export const FEEDBACK_REPLIES: Readonly<Record<string, FeedbackReply>> = {
  'c0e0b780-6580-458b-8958-8753e2df0a45': {
    status: 'done',
    note: 'Corrigé : le reste compte tout le temps fait dans la journée',
  },
  '498f0321-f3ce-4dc7-b7fa-5d27f940fb0a': {
    status: 'done',
    note: 'Fait : par semaine ou par mois sur le trimestre, au choix sur les dates libres',
  },
  '7eec1ff4-555f-4461-a4f7-7ab31b050306': {
    status: 'done',
    note: 'Vu : les objectifs des projets sont en bas de Semaine, sous Temps prévu par projet',
  },
  '68491b93-f1ff-4dca-a7d6-59d786c1e4b0': {
    status: 'done',
    note: 'Merci, c’est noté',
  },
  // Lot 36
  '5e29999b-9794-4d51-9782-d29abe696ea6': {
    status: 'done',
    note: 'Fait : en mois par semaine, des semaines entières, chacune dans le mois de son jeudi',
  },
}

/** État d'un retour, `null` s'il n'en a pas encore. */
export function getFeedbackReply(
  feedbackId: string,
  replies: Readonly<Record<string, FeedbackReply>> = FEEDBACK_REPLIES,
): FeedbackReply | null {
  return Object.hasOwn(replies, feedbackId) ? replies[feedbackId] : null
}

/** Sections de l'historique (lot 33) : sans réponse d'Adrien, pris en compte, pas retenu. */
export type FeedbackGroup = 'waiting' | FeedbackReplyStatus
export const FEEDBACK_GROUPS: readonly FeedbackGroup[] = ['waiting', 'done', 'declined']

/** Range les retours par section en gardant leur ordre ; un retour pas encore envoyé est « waiting ». */
export function groupFeedbacks<T extends { id: string }>(
  feedbacks: readonly T[],
  replies: Readonly<Record<string, FeedbackReply>> = FEEDBACK_REPLIES,
): Record<FeedbackGroup, T[]> {
  const groups: Record<FeedbackGroup, T[]> = { waiting: [], done: [], declined: [] }
  for (const f of feedbacks) groups[getFeedbackReply(f.id, replies)?.status ?? 'waiting'].push(f)
  return groups
}
