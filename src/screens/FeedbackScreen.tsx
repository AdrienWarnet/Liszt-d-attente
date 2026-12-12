import { useState } from 'react'
import { Screen } from '../components/Screen'
import { Tiles } from '../components/Tiles'
import { ChevronIcon } from '../components/icons'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { formatDayMonth, toDay } from '../data/dates'
import {
  FEEDBACK_KINDS,
  FEEDBACK_SCREENS,
  addFeedback,
  sendPendingFeedbacks,
} from '../data/feedback'
import {
  FEEDBACK_GROUPS,
  getFeedbackReply,
  groupFeedbacks,
  type FeedbackGroup,
} from '../data/feedbackReplies'
import { useFeedbacks } from '../data/hooks'
import type { Feedback, FeedbackKind, FeedbackScreen as FeedbackScreenId } from '../data/types'
import { labels } from '../labels'

const t = labels.feedback

/** Puces à choix unique ; toucher la puce choisie la décoche (champ facultatif). */
function Choice<K extends string>({
  label,
  options,
  names,
  value,
  onChange,
}: {
  label: string
  options: readonly K[]
  names: Record<K, string>
  value: K | null
  onChange: (value: K | null) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
            value === o ? 'bg-felt text-screen' : 'border border-line text-muted'
          }`}
          onClick={() => onChange(value === o ? null : o)}
        >
          {names[o]}
        </button>
      ))}
    </div>
  )
}

function FeedbackItem({ f }: { f: Feedback }) {
  const meta = [
    formatDayMonth(toDay(f.createdAt)),
    f.kind && t.kinds[f.kind],
    f.screen && t.screens[f.screen],
  ].filter(Boolean)
  const reply = getFeedbackReply(f.id)
  return (
    <li className={ui.card}>
      <p className={ui.crumb}>{meta.join(' · ')}</p>
      <p className="mt-1 text-[15px] whitespace-pre-line">{f.text}</p>
      <p className={`${ui.fact} ${f.sentAt === null ? 'font-semibold text-felt' : ''}`}>
        {f.sentAt === null ? t.pending : t.sentOn(formatDayMonth(toDay(f.sentAt)))}
      </p>
      {reply && (
        <p
          className={`mt-1 text-[13px] leading-snug ${
            reply.status === 'done' ? 'font-semibold text-felt' : 'text-ink'
          }`}
        >
          {t.reply(t.replies[reply.status], reply.note)}
        </p>
      )}
    </li>
  )
}

/** Lot 33 : une section dépliable par état ; « En attente de réponse » ouverte au départ. */
function FeedbackSection({ group, items }: { group: FeedbackGroup; items: Feedback[] }) {
  const [open, setOpen] = useState(group === 'waiting')
  if (items.length === 0) return null
  return (
    <section className="mb-2" aria-label={t.groups[group]}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-full items-center gap-2 text-left"
      >
        <h3 className="flex-1 text-[15px] font-bold">{t.groups[group]}</h3>
        <span className="text-[13px] text-muted tabular-nums">{items.length}</span>
        <span
          className={`text-muted transition-transform ${open ? '-rotate-90' : 'rotate-90'}`}
          aria-hidden="true"
        >
          <ChevronIcon />
        </span>
      </button>
      {open && (
        <ul className="mt-1">
          {items.map((f) => (
            <FeedbackItem key={f.id} f={f} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Lot 20 : écrire un retour pour Adrien et revoir ceux déjà envoyés. */
export function FeedbackScreen() {
  const feedbacks = useFeedbacks()
  const groups = feedbacks && groupFeedbacks(feedbacks)
  const toast = useToast()
  const [text, setText] = useState('')
  const [screen, setScreen] = useState<FeedbackScreenId | null>(null)
  const [kind, setKind] = useState<FeedbackKind | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      await addFeedback({ text, screen, kind })
      setText('')
      setScreen(null)
      setKind(null)
      const sent = await sendPendingFeedbacks()
      toast(sent > 0 ? t.sent : t.queued)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title={t.title} back="/plus">
      <p className={`${ui.fact} text-sm`}>{t.intro}</p>

      <label htmlFor="feedback-text" className={ui.label}>
        {t.textLabel}
      </label>
      <textarea
        id="feedback-text"
        rows={4}
        className={`${ui.input} resize-y text-[15px]`}
        placeholder={t.placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <p className={ui.label}>
        {t.kindLabel} <span className="font-normal">· {t.optional}</span>
      </p>
      <Choice
        label={t.kindLabel}
        options={FEEDBACK_KINDS}
        names={t.kinds}
        value={kind}
        onChange={setKind}
      />

      <p className={ui.label}>
        {t.screenLabel} <span className="font-normal">· {t.optional}</span>
      </p>
      <Choice
        label={t.screenLabel}
        options={FEEDBACK_SCREENS}
        names={t.screens}
        value={screen}
        onChange={setScreen}
      />

      <button
        type="button"
        className={`${ui.primary} mt-5`}
        disabled={busy || !text.trim()}
        onClick={submit}
      >
        {t.send}
      </button>

      <h2 className="mt-7 mb-2 font-serif text-2xl font-normal">{t.history}</h2>
      {feedbacks?.length === 0 && <p className={ui.fact}>{t.empty}</p>}
      {groups && feedbacks!.length > 0 && (
        <>
          <Tiles
            tiles={FEEDBACK_GROUPS.map((g) => ({ label: t.recap[g], value: groups[g].length }))}
          />
          {FEEDBACK_GROUPS.map((g) => (
            <FeedbackSection key={g} group={g} items={groups[g]} />
          ))}
        </>
      )}
    </Screen>
  )
}
