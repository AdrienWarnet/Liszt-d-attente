import type { RemainingStatus } from '../data/week'

/** « Reste 0:40 » neutre, ou « +0:20 sur le budget » en vert (lot 11 : dépasser est positif). */
export function Remaining({ status }: { status: RemainingStatus }) {
  return (
    <span
      className={status.beyond ? 'font-semibold text-felt' : undefined}
      data-beyond={status.beyond || undefined}
    >
      {status.text}
    </span>
  )
}
