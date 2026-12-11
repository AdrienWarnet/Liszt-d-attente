import { assignMissingColors } from './colors'
import type { Category, Project, Section, Timestamp } from './types'
import { labels } from '../labels'

// Lot 26 : passage aux catégories et aux couleurs enregistrées. Fonctions pures, utilisées
// par la mise à jour de la base (Dexie version 3) et par la restauration d'une sauvegarde
// d'avant le lot 26.

/** Catégories de départ : Piano (par défaut) puis Table, renommables par Adele. */
export function defaultCategories(now: Timestamp): Category[] {
  return labels.categories.defaults.map((name, order) => ({
    id: crypto.randomUUID(),
    name,
    order,
    archivedAt: null,
    createdAt: now + order,
  }))
}

/**
 * Sections d'avant le lot 26 : « table » → 2e catégorie (Table), le reste → 1re (Piano).
 * Le champ `kind` disparaît. Une section qui a déjà une catégorie ne bouge pas.
 */
export function migrateSections(sections: readonly Section[], categories: readonly Category[]) {
  const [piano, table] = [...categories].sort((a, b) => a.order - b.order)
  return sections.map((s) => {
    const { kind, ...rest } = s
    if (rest.categoryId) return rest
    return { ...rest, categoryId: kind === 'table' && table ? table.id : piano.id }
  })
}

/** Données complètes d'avant le lot 26 → catégories créées, sections rangées, couleurs fixées. */
export function migrateToCategories(
  data: { projects: Project[]; sections: Section[]; categories?: Category[] },
  now: Timestamp,
): { projects: Project[]; sections: Section[]; categories: Category[] } {
  const categories =
    data.categories && data.categories.length > 0 ? data.categories : defaultCategories(now)
  return {
    categories,
    sections: migrateSections(data.sections, categories),
    projects: assignMissingColors(data.projects),
  }
}
