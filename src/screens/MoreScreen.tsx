import { useState } from 'react'
import { Link } from 'react-router'
import { WhatsNewVideo } from '../components/WhatsNew'
import { ChevronIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { useNow } from '../components/useNow'
import { lastExportText, needsBackupReminder } from '../data/backup'
import { useCategories, useLastExportAt } from '../data/hooks'
import { isCategoryActive } from '../data/categories'
import { labels } from '../labels'
import { ThemePicker } from './more/ThemePicker'

const row = 'flex min-h-14 items-center justify-between border-b border-line font-semibold'

export function MoreScreen() {
  const lastAt = useLastExportAt()
  const now = useNow(60_000)
  const [video, setVideo] = useState(false)
  const categories = useCategories()
  return (
    <Screen title={labels.tabs.more}>
      <ul>
        <li>
          <Link to="/plus/sauvegarde" className={row}>
            <span className="flex items-center gap-2">
              {labels.more.backup}
              {lastAt !== undefined && needsBackupReminder(lastAt, now) && (
                <i
                  className="size-2 rounded-full bg-felt"
                  role="img"
                  aria-label={labels.backup.reminder}
                />
              )}
            </span>
            <span className="flex items-center gap-1 font-normal text-muted">
              {lastAt !== undefined && lastExportText(lastAt, now)}
              <ChevronIcon />
            </span>
          </Link>
        </li>
        <li>
          <Link to="/plus/categories" className={row}>
            {labels.categories.moreRow}
            <span className="flex min-w-0 items-center gap-1 pl-3 font-normal text-muted">
              <span className="truncate">
                {categories
                  ?.filter(isCategoryActive)
                  .map((c) => c.name)
                  .join(', ')}
              </span>
              <ChevronIcon />
            </span>
          </Link>
        </li>
        <li>
          <Link to="/plus/objectifs" className={row}>
            {labels.goals.moreRow}
            <span className="text-muted">
              <ChevronIcon />
            </span>
          </Link>
        </li>
        <li>
          <Link to="/sessions" className={row}>
            {labels.history.link}
            <span className="text-muted">
              <ChevronIcon />
            </span>
          </Link>
        </li>
        <li>
          <Link to="/ajout-manuel" className={row}>
            {labels.session.manualAdd}
            <span className="text-muted">
              <ChevronIcon />
            </span>
          </Link>
        </li>
        <li>
          <Link to="/plus/retours" className={row}>
            {labels.feedback.moreRow}
            <span className="text-muted">
              <ChevronIcon />
            </span>
          </Link>
        </li>
        <li>
          <button
            type="button"
            className={`${row} w-full text-left`}
            onClick={() => setVideo(true)}
          >
            {labels.whatsNew.moreRow}
            <span className="flex items-center gap-1 font-normal text-muted">
              {labels.whatsNew.moreHint}
              <ChevronIcon />
            </span>
          </button>
        </li>
        <li>
          <ThemePicker />
        </li>
        <li className={row}>
          {labels.more.about}
          <span className="font-normal text-muted">
            {labels.more.version} {__APP_VERSION__}
          </span>
        </li>
      </ul>
      {video && <WhatsNewVideo onClose={() => setVideo(false)} />}
    </Screen>
  )
}
