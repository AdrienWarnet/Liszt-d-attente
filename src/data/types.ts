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
  /**
   * Lot 26 : couleur choisie (`c0` … `c11`). Absente des données d'avant le lot 26 :
   * attribuée à la mise à jour de la base ou à la restauration d'une ancienne sauvegarde.
   */
  color?: ProjectColor
  createdAt: Timestamp
}

/** Lot 26 : 12 couleurs de projet (tokens `c0` … `c11`). */
export const PROJECT_COLORS = [
  'c0',
  'c1',
  'c2',
  'c3',
  'c4',
  'c5',
  'c6',
  'c7',
  'c8',
  'c9',
  'c10',
  'c11',
] as const
export type ProjectColor = (typeof PROJECT_COLORS)[number]

/** Lot 26 : catégorie de travail d'une section (Piano, Table, Violon…), gérée dans Plus. */
export interface Category {
  id: string
  name: string
  /** Rang dans la liste ; la première catégorie active sert pour une nouvelle section. */
  order: number
  /** Archivage : la catégorie sort des choix, les sections gardent la leur. */
  archivedAt: Timestamp | null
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
  /**
   * Lot 26 : catégorie de la section. Absente = première catégorie active (ne devrait plus
   * arriver après la mise à jour de la base).
   */
  categoryId?: string
  /** Lot 16, remplacé par `categoryId` au lot 26 : lu seulement pour migrer les anciennes données. */
  kind?: LegacySectionKind
  createdAt: Timestamp
}

/** Lot 16 : piano ou table (avant les catégories du lot 26). */
export type LegacySectionKind = 'piano' | 'table'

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

/**
 * Lot 28 : objectif de temps par semaine, pour toute la musique (`key` = 'general') ou pour
 * un projet (`key` = id du projet). Indicatif : jamais bloquant, jamais rouge.
 */
export type GoalKind = 'from' | 'week'
export interface Goal {
  key: string
  /** Lundi de la semaine concernée. */
  weekStart: WeekStart
  /**
   * 'from' : toutes les semaines à partir de `weekStart` (jusqu'au prochain 'from') ;
   * 'week' : cette semaine seulement (0 = pas d'objectif cette semaine).
   */
  kind: GoalKind
  durationSec: DurationSec | null
}
