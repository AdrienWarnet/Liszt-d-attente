import { formatDurationHours } from '../../data/durations'
import type { YearRecap } from '../../data/yearRecap'
import { labels } from '../../labels'

// Lot 35 : fiche récap de l'année, dessinée sur un canvas (même rendu à l'écran et dans
// l'image enregistrée). Couleurs : tokens de src/index.css, clair et sombre (le choix se fait
// sur la fiche, indépendamment du thème de l'app).

const L = labels.yearRecap
const W = 1080
const H = 1350
const PAD = 96

const THEMES = {
  light: {
    screen: '#fbfcfb',
    ink: '#1b2421',
    muted: '#68746f',
    line: '#dce2df',
    felt: '#2e5e4e',
    feltSoft: '#e1ece7',
  },
  dark: {
    screen: '#161b19',
    ink: '#e7ece9',
    muted: '#93a09a',
    line: '#2a3330',
    felt: '#7dbba4',
    feltSoft: '#1f2d28',
  },
} as const

export interface CardRow {
  label: string
  value: string
}

/** Lignes de la fiche, sans les stats vides (pas de tâche : décision PO du 15/12/2026). */
export function cardRows(recap: YearRecap): CardRow[] {
  const rows: (CardRow | null)[] = [
    recap.total && { label: L.card.total, value: formatDurationHours(recap.total.sec) },
    recap.days && {
      label: L.card.days,
      value: L.card.daysValue(recap.days.played, recap.days.span),
    },
    recap.days && { label: L.card.streak, value: L.card.streakValue(recap.days.longestStreak) },
    recap.topProject && {
      label: L.card.topProject,
      value: L.card.topProjectValue(recap.topProject.project.name, recap.topProject.percent),
    },
    recap.moments && { label: L.card.moment, value: L.moments.names[recap.moments.favorite] },
    recap.records?.longestSession
      ? { label: L.card.record, value: formatDurationHours(recap.records.longestSession.sec) }
      : null,
    recap.personality && {
      label: L.card.personality,
      value: L.personality.titles[recap.personality.title],
    },
  ]
  return rows.filter((r): r is CardRow => !!r)
}

/** Raccourcit un texte trop long pour la largeur donnée (« … »). */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > width) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

/** Image PNG de la fiche (data URL), `null` si le canvas n'est pas disponible. */
export async function drawYearCard(recap: YearRecap, dark: boolean): Promise<string | null> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  try {
    await Promise.all([
      document.fonts.load('96px "Instrument Serif"'),
      document.fonts.load('700 48px Manrope'),
      document.fonts.load('400 32px Manrope'),
    ])
  } catch {
    // Polices indisponibles : le canvas prend celles du système.
  }
  const c = dark ? THEMES.dark : THEMES.light

  ctx.fillStyle = c.screen
  ctx.fillRect(0, 0, W, H)
  // Bandeau vert en haut, comme l'en-tête de l'app.
  ctx.fillStyle = c.feltSoft
  ctx.fillRect(0, 0, W, 330)

  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = c.felt
  ctx.font = '600 34px Manrope, sans-serif'
  ctx.fillText(labels.appName, PAD, 128)
  ctx.font = '400 112px "Instrument Serif", Georgia, serif'
  ctx.fillStyle = c.ink
  ctx.fillText(L.name, PAD, 250)
  ctx.textAlign = 'right'
  ctx.fillStyle = c.felt
  ctx.font = '700 64px Manrope, sans-serif'
  ctx.fillText(String(recap.year), W - PAD, 128)
  ctx.textAlign = 'left'

  const rows = cardRows(recap)
  const top = 400
  const step = Math.min(130, (H - top - 120) / Math.max(rows.length, 1))
  rows.forEach((row, i) => {
    const y = top + i * step
    ctx.fillStyle = c.muted
    ctx.font = '400 30px Manrope, sans-serif'
    ctx.fillText(row.label, PAD, y + 30)
    ctx.fillStyle = c.ink
    ctx.font = '700 48px Manrope, sans-serif'
    ctx.fillText(fit(ctx, row.value, W - 2 * PAD), PAD, y + 88)
    if (i < rows.length - 1) {
      ctx.fillStyle = c.line
      ctx.fillRect(PAD, y + step - 14, W - 2 * PAD, 2)
    }
  })

  // Touches de clavier en bas de la fiche.
  const keyW = W / 14
  for (let k = 0; k < 14; k++) {
    ctx.fillStyle = c.line
    ctx.fillRect(k * keyW, H - 72, 2, 72)
    if (![2, 6, 9, 13].includes(k)) {
      ctx.fillStyle = c.felt
      ctx.fillRect(k * keyW + keyW * 0.68, H - 72, keyW * 0.64, 44)
    }
  }
  return canvas.toDataURL('image/png')
}
