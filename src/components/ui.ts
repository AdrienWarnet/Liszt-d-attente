// Classes des éléments récurrents du proto (boutons, puces, cartes…).

export const ui = {
  primary:
    'w-full rounded-[14px] bg-ink p-[15px] font-bold text-screen transition-opacity active:opacity-80 disabled:cursor-default disabled:bg-line disabled:text-muted disabled:opacity-100',
  secondary:
    'w-full rounded-[14px] border-[1.5px] border-dashed border-line p-[14px] font-semibold text-muted transition-colors active:bg-felt-soft',
  ghost:
    'rounded-[14px] border border-line p-[15px] font-bold transition-colors active:bg-felt-soft',
  link: 'min-h-11 py-2.5 text-left text-sm font-semibold text-felt',
  chip: 'min-h-11 rounded-full border border-line px-3.5 text-[13px] font-semibold transition-colors active:bg-felt-soft',
  chipDanger:
    'min-h-11 rounded-full border border-current px-3.5 text-[13px] font-semibold text-danger',
  // `card` sert surtout à des blocs non cliquables : pas d'effet au toucher ici.
  card: 'mb-3 rounded-2xl border border-line px-4 py-3',
  /** Carte cliquable (lien vers un projet) : retour visuel au toucher. */
  cardLink:
    'mb-2.5 block rounded-2xl border border-line px-4 py-3.5 transition-colors active:bg-felt-soft',
  panel: 'mb-3 rounded-2xl border border-line px-3.5 pt-3.5 pb-2.5',
  input: 'w-full rounded-[10px] border border-line bg-screen px-3 py-2.5',
  label: 'mt-[18px] mb-1.5 block text-[13px] font-semibold text-muted',
  fact: 'mt-1 text-[13px] leading-snug text-muted',
  crumb: 'text-xs text-muted',
  iconButton: 'grid size-11 shrink-0 place-items-center rounded-full text-muted',
} as const

/** Classe de fond Tailwind pour une couleur de projet (`c0` … `c5`). */
export const projectBg = {
  c0: 'bg-c0',
  c1: 'bg-c1',
  c2: 'bg-c2',
  c3: 'bg-c3',
  c4: 'bg-c4',
  c5: 'bg-c5',
} as const
