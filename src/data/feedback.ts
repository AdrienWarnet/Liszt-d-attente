import { db } from './db'
import { formatTimeOfDay, toDay } from './dates'
import type { Feedback, FeedbackKind, FeedbackScreen, Timestamp } from './types'

// Lot 20 : retours d'Adele. Gardés dans l'app (historique, sauvegarde) et envoyés
// directement au Google Form du PO (réponses dans un Google Sheet privé).
// Envoi « no-cors » : Google ne répond pas lisiblement, un envoi est réputé réussi
// dès que la requête part ; il échoue seulement sans réseau (il sera renvoyé).

/** Adresse d'envoi du formulaire (publique : elle ne donne pas accès aux réponses). */
export const FEEDBACK_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSciZ3jC2HenM08h3VkRPsU8u7FJGvAqG7PfY5hjXfuTjk-0LQ/formResponse'

/** Identifiants des champs du formulaire (lien pré-rempli du 03/12/2026). */
export const FEEDBACK_FIELDS = {
  text: 'entry.2007606574',
  screen: 'entry.1537875242',
  kind: 'entry.1229557052',
  date: 'entry.1157863137',
  version: 'entry.381399412',
  id: 'entry.1935471486',
} as const

/** Choix tels qu'écrits dans le formulaire (valeurs envoyées, pas des libellés affichés). */
const FORM_SCREENS: Record<FeedbackScreen, string> = {
  session: 'Session',
  week: 'Semaine',
  projects: 'Projets',
  report: 'Bilan',
  more: 'Plus',
  other: 'Autre',
}
const FORM_KINDS: Record<FeedbackKind, string> = {
  idea: 'Idée',
  problem: 'Problème',
  other: 'Autre',
}

export const FEEDBACK_SCREENS = Object.keys(FORM_SCREENS) as FeedbackScreen[]
export const FEEDBACK_KINDS = Object.keys(FORM_KINDS) as FeedbackKind[]

export interface NewFeedback {
  text: string
  screen: FeedbackScreen | null
  kind: FeedbackKind | null
}

/** Enregistre un retour (pas encore envoyé). Texte vide → erreur. */
export async function addFeedback(input: NewFeedback, now: Timestamp = Date.now()) {
  const text = input.text.trim()
  if (!text) throw new Error('feedbackEmpty')
  const feedback: Feedback = {
    id: crypto.randomUUID(),
    text,
    screen: input.screen,
    kind: input.kind,
    createdAt: now,
    sentAt: null,
  }
  await db.feedbacks.add(feedback)
  return feedback
}

/** Retours du plus récent au plus ancien. */
export async function listFeedbacks(): Promise<Feedback[]> {
  return (await db.feedbacks.orderBy('createdAt').toArray()).reverse()
}

/** Contenu envoyé au formulaire ; un champ facultatif absent n'est pas envoyé. */
export function feedbackFormBody(f: Feedback, version: string): URLSearchParams {
  const body = new URLSearchParams()
  body.set(FEEDBACK_FIELDS.text, f.text)
  if (f.screen) body.set(FEEDBACK_FIELDS.screen, FORM_SCREENS[f.screen])
  if (f.kind) body.set(FEEDBACK_FIELDS.kind, FORM_KINDS[f.kind])
  body.set(FEEDBACK_FIELDS.date, `${toDay(f.createdAt)} ${formatTimeOfDay(f.createdAt)}`)
  body.set(FEEDBACK_FIELDS.version, version)
  body.set(FEEDBACK_FIELDS.id, f.id)
  return body
}

export type FeedbackPost = (body: URLSearchParams) => Promise<unknown>

/** Envoi réel au formulaire. Rejeté seulement en cas d'échec réseau. */
export const postToForm: FeedbackPost = (body) =>
  fetch(FEEDBACK_FORM_URL, { method: 'POST', mode: 'no-cors', body })

export interface SendOptions {
  post?: FeedbackPost
  now?: () => Timestamp
  online?: boolean
  version?: string
}

let running: Promise<number> | null = null

/**
 * Envoie les retours en attente, du plus ancien au plus récent ; s'arrête au premier
 * échec (pas de réseau). Renvoie le nombre de retours envoyés. Un seul envoi à la fois.
 */
export function sendPendingFeedbacks(options: SendOptions = {}): Promise<number> {
  running ??= send(options).finally(() => {
    running = null
  })
  return running
}

async function send({
  post = postToForm,
  now = Date.now,
  online = typeof navigator === 'undefined' ? true : navigator.onLine,
  version = `${__APP_VERSION__} (${__APP_BUILD__})`,
}: SendOptions): Promise<number> {
  if (!online) return 0
  const pending = (await db.feedbacks.orderBy('createdAt').toArray()).filter(
    (f) => f.sentAt === null,
  )
  let sent = 0
  for (const f of pending) {
    try {
      await post(feedbackFormBody(f, version))
    } catch {
      break
    }
    await db.feedbacks.update(f.id, { sentAt: now() })
    sent++
  }
  return sent
}
