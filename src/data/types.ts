/** Jour en heure locale, au format `YYYY-MM-DD`. */
export type Day = string
/** Lundi d'une semaine, au format `YYYY-MM-DD`. */
export type WeekStart = string
/** Horodatage en millisecondes (epoch). */
export type Timestamp = number
/** Durée en secondes entières. */
export type DurationSec = number

export interface Project {
  id: string
  name: string
  startDate: Day | null
  endDate: Day | null
  /** Suppression logique : le temps passé reste compté. */
  deletedAt: Timestamp | null
  /**
   * Archivage (lot 13) : le projet sort des listes de tâches, reste en bas de l'onglet
   * Projets, réactivable ; son temps reste compté. Absent des données d'avant le lot 13 = non archivé.
   */
  archivedAt?: Timestamp | null
  createdAt: Timestamp
}

export interface Section {
  id: string
  projectId: string
  name: string
  progress: string | null
  order: number
  /** Archivage (lot 13), comme pour un projet. Absent = non archivée. */
  archivedAt?: Timestamp | null
  /** Lot 16 : travail au piano ou sur table (analyse…). Absent = piano. */
  kind?: SectionKind
  createdAt: Timestamp
}

export type SectionKind = 'piano' | 'table'

export type TaskStatus = 'active' | 'archived'

export interface Task {
  id: string
  sectionId: string
  /** Dénormalisé depuis la section. */
  projectId: string
  label: string
  status: TaskStatus
  archivedAt: Timestamp | null
  /** Lot 18 : rang dans sa section (écran d'édition). Absent = après les autres, par création. */
  order?: number
  createdAt: Timestamp
}

export interface Session {
  id: string
  startedAt: Timestamp
  endedAt: Timestamp | null
  /** Jour de démarrage, même si la session dépasse minuit. */
  day: Day
}

export interface SessionTask {
  sessionId: string
  taskId: string
  order: number
  /** Si non `null`, remplace la somme des segments. */
  correctedDurationSec: DurationSec | null
}

export interface TimeSegment {
  id: string
  sessionId: string
  taskId: string
  startedAt: Timestamp
  endedAt: Timestamp | null
}

export interface ManualEntry {
  id: string
  taskId: string
  day: Day
  durationSec: DurationSec
  createdAt: Timestamp
}

export interface DailyBudget {
  day: Day
  durationSec: DurationSec | null
}

export interface ProjectWeekPlan {
  projectId: string
  weekStart: WeekStart
  durationSec: DurationSec | null
}

/** La ligne existe = tâche marquée « prévue » ce jour-là. */
export interface TaskDayPlan {
  taskId: string
  day: Day
  durationSec: DurationSec | null
}

export type PlacementKind = 'initial' | 'revised'

export interface SectionPlacement {
  id: string
  sectionId: string
  weekStart: WeekStart
  kind: PlacementKind
}

/** Lot 20 : écran de l'app concerné par un retour (facultatif). */
export type FeedbackScreen = 'session' | 'week' | 'projects' | 'report' | 'more' | 'other'
/** Lot 20 : nature d'un retour (facultatif). */
export type FeedbackKind = 'idea' | 'problem' | 'other'

/** Lot 20 : retour d'Adele, gardé dans l'app et envoyé au formulaire du PO. */
export interface Feedback {
  id: string
  text: string
  screen: FeedbackScreen | null
  kind: FeedbackKind | null
  createdAt: Timestamp
  /** `null` = pas encore envoyé (hors ligne) : renvoyé au retour du réseau. */
  sentAt: Timestamp | null
}

export interface Meta {
  key: string
  value: unknown
}
