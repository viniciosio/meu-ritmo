import { lazy } from 'react'
import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { RouteError } from './RouteError'

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const RoutinePage = lazy(() => import('@/features/routine/RoutinePage'))
const WorkoutsPage = lazy(() => import('@/features/workouts/WorkoutsPage'))
const WorkoutDetailPage = lazy(() => import('@/features/workouts/WorkoutDetailPage'))
const WorkoutEditorPage = lazy(() => import('@/features/workouts/WorkoutEditorPage'))
const SessionPage = lazy(() => import('@/features/workouts/SessionPage'))
const ReadyProgramsPage = lazy(() => import('@/features/ready/ReadyProgramsPage'))
const ReadyProgramDetailPage = lazy(() => import('@/features/ready/ReadyProgramDetailPage'))
const TasksPage = lazy(() => import('@/features/tasks/TasksPage'))
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage'))
const GoalsPage = lazy(() => import('@/features/goals/GoalsPage'))
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'))
const NotFoundPage = lazy(() => import('./NotFoundPage'))
// Dev-only fixture for the 3D demo viewer; `import.meta.env.DEV` is false in production, so it is tree-shaken.
const DemoViewerFixture = import.meta.env.DEV ? lazy(() => import('@/dev/DemoViewerFixture')) : null

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'rotina', element: <RoutinePage /> },
      { path: 'treinos', element: <WorkoutsPage /> },
      { path: 'treinos/novo', element: <WorkoutEditorPage /> },
      { path: 'treinos/prontos', element: <ReadyProgramsPage /> },
      { path: 'treinos/prontos/:programId', element: <ReadyProgramDetailPage /> },
      { path: 'treinos/sessao/:sessionId', element: <SessionPage /> },
      { path: 'treinos/:workoutId', element: <WorkoutDetailPage /> },
      { path: 'treinos/:workoutId/editar', element: <WorkoutEditorPage /> },
      { path: 'tarefas', element: <TasksPage /> },
      { path: 'progresso', element: <ProgressPage /> },
      { path: 'metas', element: <GoalsPage /> },
      { path: 'perfil', element: <ProfilePage /> },
      ...(DemoViewerFixture ? [{ path: '__dev/demo-viewer', element: <DemoViewerFixture /> }] : []),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

/** `VITE_ROUTER=memory` builds a version for sandboxed embeds (e.g. a Claude Artifact) where URL paths cannot change. */
export const createRouter = () =>
  import.meta.env.VITE_ROUTER === 'memory'
    ? createMemoryRouter(routes)
    : createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })
