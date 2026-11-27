import { useRef, useState, type FocusEvent } from 'react'
import { durationFromParts, durationToParts, type DurationParts } from '../data/durations'
import type { DurationSec } from '../data/types'
import { labels } from '../labels'

/** Case de durée en lecture seule (ex. total prévu), alignée sur la largeur des deux cases. */
export const durationBox =
  'w-[108px] shrink-0 rounded-[10px] bg-felt-soft px-2.5 py-2.5 text-right font-bold text-felt tabular-nums'

const box =
  'flex min-h-11 cursor-text items-baseline justify-end rounded-[10px] bg-felt-soft px-1.5 py-2.5 font-bold text-felt tabular-nums focus-within:ring-2 focus-within:ring-felt focus-within:ring-inset'
const field =
  'w-[3ch] bg-transparent text-right outline-none placeholder:text-felt/60 focus-visible:outline-none'
const unit = 'ml-0.5 text-[11px] font-semibold'

interface DurationFieldsProps {
  parts: DurationParts
  onChange: (parts: DurationParts) => void
  /** Nom du groupe ; chaque case reçoit « …, heures » / « …, minutes ». */
  label: string
  /** Entrée dans la case des minutes (dernière case). */
  onDone?: () => void
  onFocus?: () => void
  /** Le focus quitte les deux cases (pas le passage de « h » à « min »). */
  onLeave?: () => void
}

/**
 * Deux cases « h » et « min » au pavé numérique (lot 10) : Android n'offre pas « : »
 * sur ce clavier. Chiffres seulement ; « — » dans une case vide.
 */
export function DurationFields({
  parts,
  onChange,
  label,
  onDone,
  onFocus,
  onLeave,
}: DurationFieldsProps) {
  const minutesRef = useRef<HTMLInputElement>(null)
  const digits = (text: string) => text.replace(/\D/g, '').slice(0, 3)
  const common = {
    inputMode: 'numeric' as const,
    pattern: '[0-9]*',
    placeholder: labels.emptyValue,
    className: field,
    onFocus: (e: FocusEvent<HTMLInputElement>) => {
      onFocus?.()
      e.currentTarget.select()
    },
  }

  return (
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 gap-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onLeave?.()
      }}
    >
      <label className={`${box} w-[46px]`}>
        <input
          {...common}
          aria-label={labels.duration.hoursOf(label)}
          enterKeyHint="next"
          value={parts.hours}
          onChange={(e) => onChange({ ...parts, hours: digits(e.target.value) })}
          onKeyDown={(e) => e.key === 'Enter' && minutesRef.current?.focus()}
        />
        <span className={unit}>{labels.duration.hours}</span>
      </label>
      <label className={`${box} w-[58px]`}>
        <input
          {...common}
          ref={minutesRef}
          aria-label={labels.duration.minutesOf(label)}
          enterKeyHint="done"
          value={parts.minutes}
          onChange={(e) => onChange({ ...parts, minutes: digits(e.target.value) })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            if (onDone) onDone()
            else e.currentTarget.blur()
          }}
        />
        <span className={unit}>{labels.duration.minutes}</span>
      </label>
    </div>
  )
}

interface DurationInputProps {
  value: DurationSec | null
  /** Appelé quand on quitte les deux cases, si la valeur a changé ; `null` = cases vidées. */
  onCommit: (value: DurationSec | null) => unknown
  label: string
}

/** Durée enregistrée dès qu'on quitte les cases « h » et « min » (proto : case `felt-soft`). */
export function DurationInput({ value, onCommit, label }: DurationInputProps) {
  const [draft, setDraft] = useState<DurationParts | null>(null)
  const shown = durationToParts(value)

  const commit = () => {
    if (draft === null) return
    setDraft(null)
    if (draft.hours === shown.hours && draft.minutes === shown.minutes) return
    const next = durationFromParts(draft)
    if (next !== value) onCommit(next)
  }

  return (
    <DurationFields
      parts={draft ?? shown}
      label={label}
      onChange={setDraft}
      onFocus={() => setDraft((d) => d ?? shown)}
      onLeave={commit}
    />
  )
}
