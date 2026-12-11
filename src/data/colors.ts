import { PROJECT_COLORS, type Project, type ProjectColor } from './types'

// Couleurs de projet (lot 26) : fonctions pures, sans accès à la base (utilisées aussi par la
// mise à jour de la base et la restauration d'une ancienne sauvegarde).

export { PROJECT_COLORS, type ProjectColor }

const byCreation = (a: { createdAt: number; id: string }, b: { createdAt: number; id: string }) =>
  a.createdAt - b.createdAt || a.id.localeCompare(b.id)

/** Projet « en cours » pour les couleurs : ni supprimé ni archivé. */
export const isColorActive = (p: Project) => p.deletedAt === null && p.archivedAt == null

/** Avant le lot 26 : 6 couleurs, par rang de création parmi tous les projets (supprimés compris). */
const LEGACY_COLOR_COUNT = 6

function legacyColorMap(all: readonly Project[]): Map<string, ProjectColor> {
  const sorted = [...all].sort(byCreation)
  return new Map(sorted.map((p, i) => [p.id, PROJECT_COLORS[i % LEGACY_COLOR_COUNT]]))
}

/** Couleur de chaque projet : celle enregistrée, sinon l'ancienne règle (rang de création). */
export function projectColorMap(all: readonly Project[]): Map<string, ProjectColor> {
  const legacy = legacyColorMap(all)
  return new Map(all.map((p) => [p.id, p.color ?? legacy.get(p.id)!]))
}

/** Nombre de projets en cours par couleur (sauf `excludeId`, le projet qu'on modifie). */
export function colorUsage(all: readonly Project[], excludeId?: string): Map<ProjectColor, number> {
  const colors = projectColorMap(all)
  const usage = new Map<ProjectColor, number>(PROJECT_COLORS.map((c) => [c, 0]))
  for (const p of all) {
    if (p.id === excludeId || !isColorActive(p)) continue
    const c = colors.get(p.id)!
    usage.set(c, usage.get(c)! + 1)
  }
  return usage
}

/** Couleur la moins utilisée par les projets en cours ; à égalité, la première de la palette. */
export function pickColor(all: readonly Project[], excludeId?: string): ProjectColor {
  return leastUsed(colorUsage(all, excludeId))
}

function leastUsed(usage: Map<ProjectColor, number>): ProjectColor {
  let best: ProjectColor = PROJECT_COLORS[0]
  for (const c of PROJECT_COLORS) if (usage.get(c)! < usage.get(best)!) best = c
  return best
}

/**
 * Mise à jour vers le lot 26 : chaque projet sans couleur reçoit sa couleur d'avant
 * (rang de création). Parmi les projets en cours, un doublon (même couleur qu'un projet
 * en cours créé avant) reçoit la couleur la moins utilisée. Les autres ne changent pas.
 */
export function assignMissingColors(all: readonly Project[]): Project[] {
  if (all.every((p) => p.color)) return [...all]
  const colors = projectColorMap(all)
  const result = new Map(all.map((p) => [p.id, { ...p, color: colors.get(p.id)! }]))
  const active = [...all].filter(isColorActive).sort(byCreation)
  const seen = new Set<ProjectColor>()
  for (const p of active) {
    const current = result.get(p.id)!
    if (!p.color && seen.has(current.color)) {
      const usage = new Map<ProjectColor, number>(PROJECT_COLORS.map((c) => [c, 0]))
      for (const q of active) {
        if (q.id === p.id) continue
        const c = result.get(q.id)!.color
        usage.set(c, usage.get(c)! + 1)
      }
      current.color = leastUsed(usage)
    }
    seen.add(current.color)
  }
  return all.map((p) => result.get(p.id)!)
}
