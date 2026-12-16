import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { today } from '../data/dates'
import { cardYears, storyYear } from '../data/yearRecapAccess'
import { YearStory } from './yearRecap/YearStory'

/**
 * Lot 35 : « Liszt de l'année » (`#/liszt/2026`, story du 1er décembre au 31 janvier) et sa
 * fiche seule (`#/liszt/2026/fiche`, ensuite). Hors période : retour à Plus.
 */
export function YearRecapScreen({ cardOnly = false }: { cardOnly?: boolean }) {
  const { year: param } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const year = Number(param)
  const day = today()
  const open = storyYear(Date.now()) === year || (cardOnly && cardYears(day).includes(year))
  if (!open) return <Navigate to="/plus" replace />
  const close = () =>
    location.key !== 'default' ? navigate(-1) : navigate('/plus', { replace: true })
  return <YearStory year={year} cardOnly={cardOnly} onClose={close} />
}
