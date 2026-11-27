import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/** Les deux cases « h » et « min » d'une durée (lot 10). */
function fields(group: HTMLElement) {
  return within(group).getAllByRole('textbox') as HTMLInputElement[]
}

export function findDuration(label: string) {
  return screen.findByRole('group', { name: label })
}

export function getDuration(label: string, root: HTMLElement = document.body) {
  return within(root).getByRole('group', { name: label })
}

/** Valeur affichée « h:mm », ou '' si les deux cases sont vides. */
export function durationText(group: HTMLElement): string {
  const [h, m] = fields(group)
  return h.value === '' && m.value === '' ? '' : `${h.value}:${m.value}`
}

/** Remplit « h » puis « min » et quitte les cases (Tab), ce qui enregistre. */
export async function typeDuration(group: HTMLElement, hours: string, minutes: string) {
  for (const [input, text] of fields(group).map((f, i) => [f, i ? minutes : hours] as const)) {
    await userEvent.click(input)
    await userEvent.clear(input)
    if (text) await userEvent.type(input, text)
  }
  await userEvent.tab()
}
