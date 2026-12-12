import type { SVGProps } from 'react'

// Icônes simples en trait, 24 × 24, couleur héritée du texte.
function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  )
}

export function SessionIcon() {
  return (
    <Icon>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M10 2h4" />
    </Icon>
  )
}

export function WeekIcon() {
  return (
    <Icon>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Icon>
  )
}

export function ProjectsIcon() {
  return (
    <Icon>
      <path d="M9 18V6l11-2v12" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </Icon>
  )
}

export function ReviewIcon() {
  return (
    <Icon>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Icon>
  )
}

export function MoreIcon() {
  return (
    <Icon>
      <circle cx="5" cy="12" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="19" cy="12" r="1.2" />
    </Icon>
  )
}

export function ChevronIcon() {
  return (
    <Icon width={20} height={20}>
      <path d="M9 6l6 6-6 6" />
    </Icon>
  )
}

export function BackIcon() {
  return (
    <Icon width={22} height={22} strokeWidth={2}>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  )
}

export function CloseIcon() {
  return (
    <Icon width={20} height={20} strokeWidth={2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  )
}

/** Coche « tâche terminée » (accueil, lot 13). */
export function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="inline size-3.5 align-[-2px]" aria-hidden="true">
      <path
        d="M3 8.5 6.5 12 13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlayIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

export function PauseIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  )
}

/** Lot 23 : poignée ⠿ pour glisser une section ou une tâche. */
export function GripIcon() {
  return (
    <Icon width={20} height={20} fill="currentColor" stroke="none">
      <circle cx="9" cy="6" r="1.6" />
      <circle cx="15" cy="6" r="1.6" />
      <circle cx="9" cy="12" r="1.6" />
      <circle cx="15" cy="12" r="1.6" />
      <circle cx="9" cy="18" r="1.6" />
      <circle cx="15" cy="18" r="1.6" />
    </Icon>
  )
}

/** Lot 30 (retour d'Adele) : petit calendrier coché, « ton prévu y arrive ». */
export function PlannedOkIcon({ size = 15 }: { size?: number }) {
  return (
    <Icon width={size} height={size}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4M9 15.5l2 2 4-4" />
    </Icon>
  )
}

/** Lot 30 (retour d'Adele) : triangle en trait, sans couleur, « il manque au prévu ». */
export function PlannedShortIcon({ size = 15 }: { size?: number }) {
  return (
    <Icon width={size} height={size}>
      <path d="M12 4 2.5 20h19L12 4Z" />
      <path d="M12 10v4.5M12 17.5v.01" />
    </Icon>
  )
}
