import { CalendarDays, Dumbbell, LayoutDashboard, ListChecks, Target, TrendingUp, UserRound, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  short: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', short: 'Início', icon: LayoutDashboard, end: true },
  { to: '/rotina', label: 'Minha rotina', short: 'Rotina', icon: CalendarDays },
  { to: '/treinos', label: 'Meus treinos', short: 'Treinos', icon: Dumbbell },
  { to: '/tarefas', label: 'Tarefas diárias', short: 'Tarefas', icon: ListChecks },
  { to: '/progresso', label: 'Progresso', short: 'Progresso', icon: TrendingUp },
  { to: '/metas', label: 'Metas', short: 'Metas', icon: Target },
  { to: '/perfil', label: 'Perfil e configurações', short: 'Perfil', icon: UserRound },
]


/** Mobile bottom bar: two items, the central "Treinar" button, one item, then "Mais". */
export const BOTTOM_LEFT = [NAV_ITEMS[0], NAV_ITEMS[2]]
export const BOTTOM_RIGHT = [NAV_ITEMS[3]]
export const BOTTOM_DRAWER = [NAV_ITEMS[1], NAV_ITEMS[4], NAV_ITEMS[5], NAV_ITEMS[6]]
