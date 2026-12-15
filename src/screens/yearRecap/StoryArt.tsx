import type { ReactNode } from 'react'
import { addDays } from '../../data/dates'
import type { Day } from '../../data/types'
import { delay } from './motion'
import type { SlideKind } from './slides'

// Lot 35 : décor de la story, en SVG maison. Une portée défile sous tous les écrans (on lit
// la partition de l'année) ; chaque écran a sa figure musicale. Animations dans index.css,
// coupées si le téléphone demande moins d'animations.

// ---------- Portée ----------

/** Notes de la portée : [x, position] (0 = 1re ligne du bas, 1 = 1er interligne…). */
const NOTES: [number, number][] = [
  [40, 2],
  [95, 4],
  [150, 3],
  [205, 6],
  [260, 5],
  [315, 7],
  [370, 4],
  [425, 2],
  [480, 1],
  [535, 3],
  [590, 5],
  [645, 8],
  [700, 6],
  [755, 4],
]
const GAP = 14
const STAFF_W = 800

function StaffBlock({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={0} x2={STAFF_W} y1={20 + i * GAP} y2={20 + i * GAP} strokeWidth={1.6} />
      ))}
      <line x1={STAFF_W - 1} x2={STAFF_W - 1} y1={20} y2={20 + 4 * GAP} strokeWidth={2} />
      {NOTES.map(([nx, pos]) => {
        const y = 20 + 4 * GAP - (pos * GAP) / 2
        const up = pos < 4
        return (
          <g key={nx}>
            <ellipse
              cx={nx}
              cy={y}
              rx={8.5}
              ry={6}
              transform={`rotate(-20 ${nx} ${y})`}
              fill="currentColor"
              stroke="none"
            />
            <line
              x1={up ? nx + 7.5 : nx - 7.5}
              x2={up ? nx + 7.5 : nx - 7.5}
              y1={y}
              y2={up ? y - 42 : y + 42}
              strokeWidth={2}
            />
          </g>
        )
      })}
    </g>
  )
}

/** Portée qui défile (deux fois la même mesure, en boucle). */
export function Staff({ top }: { top: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 overflow-hidden"
      style={{ top }}
      aria-hidden="true"
    >
      <svg
        viewBox={`0 0 ${STAFF_W * 2} 120`}
        className="story-staff h-[120px] w-[1600px] max-w-none text-story-ivory/45"
        stroke="currentColor"
        fill="none"
      >
        <StaffBlock x={0} />
        <StaffBlock x={STAFF_W} />
      </svg>
    </div>
  )
}

// ---------- Figures ----------

function Figure({
  className,
  children,
  viewBox = '0 0 200 200',
}: {
  className: string
  children: ReactNode
  viewBox?: string
}) {
  return (
    <div className={`pointer-events-none absolute ${className}`} aria-hidden="true">
      <div className="story-pop">
        <div className="story-float">
          <svg
            viewBox={viewBox}
            className="h-full w-full"
            fill="currentColor"
            stroke="currentColor"
          >
            {children}
          </svg>
        </div>
      </div>
    </div>
  )
}

const head = (cx: number, cy: number, rx = 30, ry = 21) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(-22 ${cx} ${cy})`} stroke="none" />
)

/** Figure de chaque écran (aucune sur la fiche : elle se suffit). */
export function SlideArt({ kind }: { kind: SlideKind }) {
  switch (kind) {
    case 'intro': // croche seule, qui monte
      return (
        <Figure className="-top-6 -right-16 size-72">
          {head(70, 160)}
          <line x1={97} x2={97} y1={155} y2={20} strokeWidth={9} />
          <path d="M97 20 C 120 55, 165 60, 150 120 C 160 80, 125 70, 97 62 Z" stroke="none" />
        </Figure>
      )
    case 'total': // deux croches liées
      return (
        <Figure className="-right-12 -bottom-4 size-64" viewBox="0 0 220 200">
          {head(50, 165)}
          {head(160, 140)}
          <line x1={77} x2={77} y1={160} y2={40} strokeWidth={9} />
          <line x1={187} x2={187} y1={135} y2={15} strokeWidth={9} />
          <path d="M73 30 L191 5 L191 30 L73 55 Z" stroke="none" />
        </Figure>
      )
    case 'topProject': // ronde géante
      return (
        <Figure className="-right-24 top-24 size-96">
          <ellipse
            cx={100}
            cy={100}
            rx={70}
            ry={48}
            transform="rotate(-22 100 100)"
            fill="none"
            strokeWidth={26}
          />
        </Figure>
      )
    case 'records': // soufflet de crescendo
      return (
        <Figure className="-right-6 bottom-28 h-44 w-80" viewBox="0 0 260 120">
          <path
            d="M10 60 L250 12 M10 60 L250 108"
            fill="none"
            strokeWidth={12}
            strokeLinecap="round"
          />
        </Figure>
      )
    case 'personality': // métronome qui bat la mesure
      return (
        <div
          className="pointer-events-none absolute -right-4 -bottom-2 h-60 w-44"
          aria-hidden="true"
        >
          <div className="story-pop h-full w-full">
            <svg
              viewBox="0 0 160 220"
              className="h-full w-full"
              fill="currentColor"
              stroke="currentColor"
            >
              <path d="M55 10 L105 10 L150 210 L10 210 Z" fillOpacity={0.35} stroke="none" />
              <g className="story-swing">
                <line x1={80} x2={80} y1={185} y2={30} strokeWidth={7} strokeLinecap="round" />
                <rect x={68} y={70} width={24} height={18} rx={3} stroke="none" />
              </g>
              <circle cx={80} cy={185} r={9} stroke="none" />
            </svg>
          </div>
        </div>
      )
    case 'feedbacks': // point d'orgue
      return (
        <Figure className="-right-12 top-20 h-56 w-72" viewBox="0 0 220 140">
          <path
            d="M20 120 A 90 90 0 0 1 200 120"
            fill="none"
            strokeWidth={16}
            strokeLinecap="round"
          />
          <circle cx={110} cy={100} r={16} stroke="none" />
        </Figure>
      )
    case 'goals':
    case 'budget': // blanche pointée
      return (
        <Figure className="-right-14 top-24 size-72">
          <ellipse
            cx={80}
            cy={150}
            rx={32}
            ry={22}
            transform="rotate(-22 80 150)"
            fill="none"
            strokeWidth={10}
          />
          <line x1={108} x2={108} y1={145} y2={20} strokeWidth={9} />
          <circle cx={140} cy={150} r={10} stroke="none" />
        </Figure>
      )
    default:
      return null
  }
}

// ---------- Données en forme ----------

/** Clavier des jours : une touche par jour depuis le 1er jour joué, allumée si elle a joué. */
export function DaysKeyboard({
  since,
  span,
  playedDays,
}: {
  since: Day
  span: number
  playedDays: readonly Day[]
}) {
  const played = new Set(playedDays)
  const days = Array.from({ length: span }, (_, i) => addDays(since, i))
  const perRow = span <= 40 ? Math.ceil(span / 2) : span <= 120 ? Math.ceil(span / 4) : 31
  const rows: Day[][] = []
  for (let i = 0; i < days.length; i += perRow) rows.push(days.slice(i, i + perRow))
  const stagger = Math.max(4, Math.min(30, 900 / span))
  const keyHeight = span <= 40 ? 'h-12' : span <= 120 ? 'h-8' : 'h-3'
  return (
    <div className="flex flex-col gap-1.5" aria-hidden="true">
      {rows.map((row, r) => (
        <div key={r} className="flex gap-[3px]">
          {row.map((day, i) => (
            <span
              key={day}
              className={`story-key ${keyHeight} flex-1 rounded-b-md ${played.has(day) ? 'bg-story-ivory' : 'bg-story-ivory/20'}`}
              style={{ ...delay((r * perRow + i) * stagger), maxWidth: 18 }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// ---------- Grain ----------

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
)}")`

/** Léger grain de papier sur toute la story (rendu moins numérique). */
export function Grain() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-30 mix-blend-soft-light"
      style={{ backgroundImage: GRAIN }}
      aria-hidden="true"
    />
  )
}
