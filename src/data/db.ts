import { Dexie, type EntityTable, type Table } from 'dexie'
import { defaultCategories, migrateToCategories } from './migrations'
import type {
  Category,
  DailyBudget,
  Feedback,
  Goal,
  GoalKind,
  ManualEntry,
  Meta,
  Project,
  ProjectWeekPlan,
  Section,
  SectionPlacement,
  Session,
  SessionTask,
  Task,
  TaskDayPlan,
  TimeSegment,
} from './types'

export const DB_NAME = 'piano'

export class PianoDB extends Dexie {
  projects!: EntityTable<Project, 'id'>
  sections!: EntityTable<Section, 'id'>
  tasks!: EntityTable<Task, 'id'>
  sessions!: EntityTable<Session, 'id'>
  sessionTasks!: Table<SessionTask, [string, string]>
  timeSegments!: EntityTable<TimeSegment, 'id'>
  manualEntries!: EntityTable<ManualEntry, 'id'>
  dailyBudgets!: EntityTable<DailyBudget, 'day'>
  projectWeekPlans!: Table<ProjectWeekPlan, [string, string]>
  taskDayPlans!: Table<TaskDayPlan, [string, string]>
  sectionPlacements!: EntityTable<SectionPlacement, 'id'>
  meta!: EntityTable<Meta, 'key'>
  feedbacks!: EntityTable<Feedback, 'id'>
  categories!: EntityTable<Category, 'id'>
  goals!: Table<Goal, [string, string, GoalKind]>

  constructor(name: string = DB_NAME) {
    super(name)
    this.version(1).stores({
      projects: 'id, deletedAt',
      sections: 'id, projectId',
      tasks: 'id, sectionId, projectId, status',
      sessions: 'id, day, endedAt',
      sessionTasks: '[sessionId+taskId], sessionId, taskId',
      timeSegments: 'id, [sessionId+taskId], endedAt',
      manualEntries: 'id, taskId, day',
      dailyBudgets: 'day',
      projectWeekPlans: '[projectId+weekStart], weekStart',
      taskDayPlans: '[taskId+day], day',
      sectionPlacements: 'id, sectionId, [sectionId+kind]',
      meta: 'key',
    })
    // Lot 20 : retours d'Adele (nouvelle table, les données existantes ne bougent pas).
    this.version(2).stores({ feedbacks: 'id, createdAt' })
    // Lot 26 : catégories (Piano et Table au départ) ; sections « table » → Table, les autres
    // → Piano ; chaque projet reçoit sa couleur (doublons entre projets en cours corrigés).
    this.version(3)
      .stores({ categories: 'id' })
      .upgrade(async (tx) => {
        const migrated = migrateToCategories(
          {
            projects: await tx.table<Project>('projects').toArray(),
            sections: await tx.table<Section>('sections').toArray(),
          },
          Date.now(),
        )
        await tx.table('categories').bulkAdd(migrated.categories)
        await tx.table('sections').bulkPut(migrated.sections)
        await tx.table('projects').bulkPut(migrated.projects)
      })
    // Lot 28 : objectifs par semaine (nouvelle table, rien ne bouge).
    this.version(4).stores({ goals: '[key+weekStart+kind], key' })
    // Base neuve : les deux catégories de départ.
    this.on('populate', (tx) => tx.table('categories').bulkAdd(defaultCategories(Date.now())))
  }
}

export const db = new PianoDB()
