import { monotonicNow } from './clock'
import { db } from './db'
import { ValidationError } from './errors'
import { defaultCategories } from './migrations'
import type { Category, DurationSec, Section, Task } from './types'

// Lot 26 : catégories de travail (Piano, Table, Violon…), gérées dans Plus › Catégories.
// Une section a une catégorie ; la première catégorie active sert pour une nouvelle section.
// Archiver une catégorie ne touche ni aux sections ni au temps passé.

const byOrder = (a: Category, b: Category) => a.order - b.order || a.createdAt - b.createdAt

export const isCategoryActive = (c: Category) => c.archivedAt === null

/** Toutes les catégories, dans l'ordre de la liste (lecture seule). */
export async function listCategories(): Promise<Category[]> {
  return (await db.categories.toArray()).sort(byOrder)
}

/**
 * Pour les écritures : crée Piano et Table si la table est vide (base vidée, ancienne
 * sauvegarde sans catégories), puis renvoie la liste. À appeler dans une transaction qui
 * inclut `db.categories`, ou seul.
 */
export async function ensureCategories(): Promise<Category[]> {
  if ((await db.categories.count()) === 0) {
    await db.categories.bulkAdd(defaultCategories(Date.now()))
  }
  return listCategories()
}

/** Catégorie par défaut : la première active de la liste (`undefined` si aucune). */
export function defaultCategory(categories: readonly Category[]): Category | undefined {
  return [...categories].sort(byOrder).find(isCategoryActive) ?? categories[0]
}

/** Catégorie d'une nouvelle section (crée les catégories de départ si besoin). */
export async function getDefaultCategoryId(): Promise<string> {
  return defaultCategory(await ensureCategories())!.id
}

/** Catégorie d'une section (absente = catégorie par défaut ; `null` s'il n'y en a aucune). */
export function sectionCategoryId(
  section: Pick<Section, 'categoryId'>,
  categories: readonly Category[],
): string | null {
  return section.categoryId ?? defaultCategory(categories)?.id ?? null
}

function cleanName(name: string): string {
  const trimmed = name.trim()
  if (trimmed === '') throw new ValidationError('nameRequired')
  return trimmed
}

export async function createCategory(name: string): Promise<Category> {
  const cleaned = cleanName(name)
  const all = await ensureCategories()
  const category: Category = {
    id: crypto.randomUUID(),
    name: cleaned,
    order: all.reduce((max, c) => Math.max(max, c.order), -1) + 1,
    archivedAt: null,
    createdAt: monotonicNow(),
  }
  await db.categories.add(category)
  return category
}

async function getCategory(id: string): Promise<Category> {
  const category = await db.categories.get(id)
  if (!category) throw new ValidationError('notFound')
  return category
}

export async function renameCategory(id: string, name: string): Promise<void> {
  const cleaned = cleanName(name)
  await getCategory(id)
  await db.categories.update(id, { name: cleaned })
}

/** Archive une catégorie ; refus `lastCategory` si c'est la dernière active. */
export async function archiveCategory(id: string): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const category = await getCategory(id)
    if (!isCategoryActive(category)) return
    const active = (await db.categories.toArray()).filter(isCategoryActive)
    if (active.length <= 1) throw new ValidationError('lastCategory')
    await db.categories.update(id, { archivedAt: Date.now() })
  })
}

export async function reactivateCategory(id: string): Promise<void> {
  await getCategory(id)
  await db.categories.update(id, { archivedAt: null })
}

export interface CategoryRow {
  category: Category
  /** Sections des projets non supprimés (archivées comprises). */
  sectionCount: number
  archived: boolean
}

/** Écran Plus › Catégories : catégories dans l'ordre, avec leur nombre de sections. */
export async function listCategoryRows(): Promise<CategoryRow[]> {
  const categories = await listCategories()
  const deleted = new Set(
    (await db.projects.toArray()).filter((p) => p.deletedAt !== null).map((p) => p.id),
  )
  const sections = (await db.sections.toArray()).filter((s) => !deleted.has(s.projectId))
  return categories.map((category) => ({
    category,
    sectionCount: sections.filter((s) => sectionCategoryId(s, categories) === category.id).length,
    archived: !isCategoryActive(category),
  }))
}

export interface CategoryShare {
  categoryId: string
  name: string
  /** Temps réel de la catégorie (jamais 0 : une catégorie sans temps n'est pas listée). */
  realSec: DurationSec
  /** Catégorie par défaut (la première active, ex. Piano). */
  isDefault: boolean
}

/**
 * Temps réel par catégorie parmi des entrées de temps (tâche + durée), dans l'ordre des
 * catégories. Seules les catégories qui ont du temps sont listées.
 */
export async function realByCategory(
  entries: readonly { taskId: string; durationSec: DurationSec }[],
): Promise<CategoryShare[]> {
  if (entries.length === 0) return []
  const categories = await listCategories()
  const categoryOf = await taskCategories(entries.map((e) => e.taskId))
  const fallback = defaultCategory(categories)?.id ?? null
  return groupShares(
    entries.map((e) => ({
      categoryId: categoryOf.get(e.taskId) ?? fallback,
      realSec: e.durationSec,
    })),
    categories,
  )
}

/**
 * Lot 30 : catégorie de chaque tâche (celle de sa section ; `null` si la tâche ou la section
 * n'existe plus et qu'il n'y a aucune catégorie).
 */
export async function taskCategories(
  taskIds: readonly string[],
): Promise<Map<string, string | null>> {
  const categories = await listCategories()
  const tasks = new Map(
    (await db.tasks.bulkGet([...new Set(taskIds)]))
      .filter((t): t is Task => !!t)
      .map((t) => [t.id, t]),
  )
  const sections = new Map(
    (await db.sections.bulkGet([...new Set([...tasks.values()].map((t) => t.sectionId))]))
      .filter((s): s is Section => !!s)
      .map((s) => [s.id, s]),
  )
  const fallback = defaultCategory(categories)?.id ?? null
  const result = new Map<string, string | null>()
  for (const id of taskIds) {
    const section = sections.get(tasks.get(id)?.sectionId ?? '')
    result.set(id, section ? sectionCategoryId(section, categories) : fallback)
  }
  return result
}

/** Regroupe des temps par catégorie (`null` ignoré), dans l'ordre des catégories. */
export function groupShares(
  items: readonly { categoryId: string | null; realSec: DurationSec | null }[],
  categories: readonly Category[],
): CategoryShare[] {
  const fallback = defaultCategory(categories)?.id
  const byCategory = new Map<string, DurationSec>()
  for (const { categoryId, realSec } of items) {
    if (categoryId === null || realSec === null) continue
    byCategory.set(categoryId, (byCategory.get(categoryId) ?? 0) + realSec)
  }
  return [...categories]
    .sort(byOrder)
    .filter((c) => (byCategory.get(c.id) ?? 0) > 0)
    .map((c) => ({
      categoryId: c.id,
      name: c.name,
      realSec: byCategory.get(c.id)!,
      isDefault: c.id === fallback,
    }))
}
