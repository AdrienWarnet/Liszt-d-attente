// Lot 23 : déplacements du mode « Réorganiser » (glisser-déposer), sur le brouillon de l'écran
// d'édition. Fonctions pures : rien n'est écrit en base avant « Enregistrer ».

export interface Keyed {
  key: string
}
export interface WithTasks<T extends Keyed> extends Keyed {
  tasks: T[]
}

const moveItem = <T>(items: T[], from: number, to: number): T[] => {
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** Section `activeKey` posée à la place de la section `overKey`. */
export function moveSection<S extends Keyed>(
  sections: S[],
  activeKey: string,
  overKey: string,
): S[] {
  const from = sections.findIndex((s) => s.key === activeKey)
  const to = sections.findIndex((s) => s.key === overKey)
  if (from < 0 || to < 0 || from === to) return sections
  return moveItem(sections, from, to)
}

/** Section qui contient la tâche `taskKey`. */
export function sectionOfTask<T extends Keyed, S extends WithTasks<T>>(
  sections: S[],
  taskKey: string,
): S | undefined {
  return sections.find((s) => s.tasks.some((t) => t.key === taskKey))
}

/**
 * Tâche `taskKey` posée dans la section `toKey` : à la place de la tâche `overKey` si elle est
 * donnée, sinon en fin de section. Dans la même section, l'ordre est décalé comme une liste
 * qu'on réordonne ; vers une autre section, la tâche est insérée avant `overKey`.
 */
export function moveTask<T extends Keyed, S extends WithTasks<T>>(
  sections: S[],
  taskKey: string,
  toKey: string,
  overKey: string | null,
): S[] {
  const from = sectionOfTask<T, S>(sections, taskKey)
  const to = sections.find((s) => s.key === toKey)
  if (!from || !to || taskKey === overKey) return sections
  const fromIndex = from.tasks.findIndex((t) => t.key === taskKey)
  const task = from.tasks[fromIndex]

  if (from === to) {
    const overIndex = overKey === null ? -1 : to.tasks.findIndex((t) => t.key === overKey)
    const target = overIndex < 0 ? to.tasks.length - 1 : overIndex
    if (target === fromIndex) return sections
    return sections.map((s) =>
      s === to ? { ...s, tasks: moveItem(s.tasks, fromIndex, target) } : s,
    )
  }

  const overIndex = overKey === null ? -1 : to.tasks.findIndex((t) => t.key === overKey)
  const at = overIndex < 0 ? to.tasks.length : overIndex
  return sections.map((s) =>
    s === from
      ? { ...s, tasks: s.tasks.filter((t) => t.key !== taskKey) }
      : s === to
        ? { ...s, tasks: [...s.tasks.slice(0, at), task, ...s.tasks.slice(at)] }
        : s,
  )
}
