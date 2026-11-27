import { useRef, useState, type ChangeEvent } from 'react'
import {
  durationFromDigits,
  durationToDigits,
  editDurationDigits,
  formatDurationDigits,
} from '../data/durations'
import type { DurationSec } from '../data/types'
import { labels } from '../labels'

export const durationBox =
  'w-[76px] shrink-0 rounded-[10px] bg-felt-soft px-2.5 py-2.5 text-right font-bold text-felt tabular-nums'

interface DurationFieldProps {
  /** Chiffres saisis (« 130 » = 1:30) ; « » = vide. */
  digits: string
  onChange: (digits: string) => void
  label: string
  id?: string
  className?: string
  onFocus?: () => void
  onBlur?: () => void
  onDone?: () => void
}

/**
 * Case durée « micro-ondes » (lot 10) : pavé numérique, les chiffres entrent par la droite
 * (1 → 0:01, 13 → 0:13, 130 → 1:30). Au focus, la première frappe remplace la valeur.
 */
export function DurationField({
  digits,
  onChange,
  label,
  id,
  className = `${durationBox} placeholder:text-felt/60`,
  onFocus,
  onBlur,
  onDone,
}: DurationFieldProps) {
  const fresh = useRef(false)

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    const { inputType, data } = e.nativeEvent as Partial<InputEvent>
    const deleting =
      inputType?.startsWith('delete') ?? raw.length < formatDurationDigits(digits).length
    onChange(editDurationDigits(digits, { raw, deleting, typed: data }, fresh.current))
    fresh.current = false
  }

  return (
    <input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      placeholder={labels.emptyValue}
      className={className}
      value={formatDurationDigits(digits)}
      onFocus={(e) => {
        fresh.current = true
        onFocus?.()
        e.currentTarget.select()
      }}
      onChange={change}
      onBlur={onBlur}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return
        if (onDone) onDone()
        else e.currentTarget.blur()
      }}
    />
  )
}

interface DurationInputProps {
  value: DurationSec | null
  /** Appelé à la sortie de la case si la valeur a changé ; `null` = case vidée (non saisi). */
  onCommit: (value: DurationSec | null) => unknown
  label: string
}

/** Durée enregistrée à la sortie de la case (proto : case `felt-soft`, « — » si vide). */
export function DurationInput({ value, onCommit, label }: DurationInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = durationToDigits(value)

  const commit = () => {
    if (draft === null) return
    setDraft(null)
    if (draft === shown) return
    const next = durationFromDigits(draft)
    if (next !== value) onCommit(next)
  }

  return (
    <DurationField
      digits={draft ?? shown}
      label={label}
      onChange={setDraft}
      onFocus={() => setDraft((d) => d ?? shown)}
      onBlur={commit}
    />
  )
}
