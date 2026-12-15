import { Navigate, type RouteObject } from 'react-router'
import { Layout } from './components/Layout'
import { BackupScreen } from './screens/BackupScreen'
import { CategoriesScreen } from './screens/CategoriesScreen'
import { DayScreen } from './screens/DayScreen'
import { FeedbackScreen } from './screens/FeedbackScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { ManualEntryScreen } from './screens/ManualEntryScreen'
import { MoreScreen } from './screens/MoreScreen'
import { ProjectReportScreen } from './screens/ProjectReportScreen'
import { ProjectDetailScreen } from './screens/ProjectDetailScreen'
import { ProjectEditorScreen } from './screens/ProjectEditorScreen'
import { ProjectsScreen } from './screens/ProjectsScreen'
import { ReportScreen } from './screens/ReportScreen'
import { ReviewScreen } from './screens/ReviewScreen'
import { SessionScreen } from './screens/SessionScreen'
import { WeekScreen } from './screens/WeekScreen'
import { YearRecapScreen } from './screens/YearRecapScreen'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <SessionScreen /> },
      { path: 'semaine', element: <WeekScreen /> },
      { path: 'semaine/jour/:day', element: <DayScreen /> },
      { path: 'projets', element: <ProjectsScreen /> },
      { path: 'projets/nouveau', element: <ProjectEditorScreen /> },
      { path: 'projets/:id', element: <ProjectDetailScreen /> },
      { path: 'projets/:id/modifier', element: <ProjectEditorScreen /> },
      { path: 'projets/:id/bilan', element: <ProjectReportScreen /> },
      { path: 'revue', element: <ReviewScreen /> },
      { path: 'sessions', element: <HistoryScreen /> },
      { path: 'ajout-manuel', element: <ManualEntryScreen /> },
      { path: 'bilan', element: <ReportScreen /> },
      { path: 'plus', element: <MoreScreen /> },
      { path: 'plus/sauvegarde', element: <BackupScreen /> },
      { path: 'plus/retours', element: <FeedbackScreen /> },
      { path: 'plus/categories', element: <CategoriesScreen /> },
      { path: 'liszt/:year', element: <YearRecapScreen /> },
      { path: 'liszt/:year/fiche', element: <YearRecapScreen cardOnly /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]
