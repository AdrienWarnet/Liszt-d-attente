import { useLocation, useNavigate, useParams } from 'react-router'
import { YearStory } from './yearRecap/YearStory'

/** Lot 35 : « Liszt de l'année » d'une année (adresse `#/liszt/2026`). */
export function YearRecapScreen() {
  const { year } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const close = () =>
    location.key !== 'default' ? navigate(-1) : navigate('/plus', { replace: true })
  return <YearStory year={Number(year)} onClose={close} />
}
