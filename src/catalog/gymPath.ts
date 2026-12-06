/**
 * "Na academia" tab organized as a path, so the student knows where to start and what each day trains:
 * start here → split by muscle group (picked by days per week) → other goals.
 * Every gym program appears exactly once (checked in the catalog tests).
 */
export interface GymGroup {
  id: string
  title: string
  programIds: string[]
}

export interface GymStep {
  id: string
  title: string
  text: string
  groups: GymGroup[]
}

export const GYM_PATH: GymStep[] = [
  {
    id: 'start',
    title: 'Comece por aqui',
    text: 'Nunca treinou ou está voltando? Todo treino trabalha o corpo inteiro, com máquinas e halteres.',
    groups: [{ id: 'start', title: '', programIds: ['gym_beginner_full_body_3d'] }],
  },
  {
    id: 'split',
    title: 'Treino dividido por grupo muscular',
    text: 'Cada dia treina uma parte do corpo (dia de peito, de costas, de perna…). Escolha pelos dias que você vai à academia.',
    groups: [
      { id: 'd3', title: '3 dias por semana', programIds: ['gym_general_abc', 'gym_hypertrophy_abc'] },
      { id: 'd4', title: '4 dias por semana', programIds: ['gym_hypertrophy_abcd', 'gym_upper_lower_4d'] },
      { id: 'd5', title: '5 dias por semana', programIds: ['gym_hypertrophy_abcde'] },
      { id: 'd6', title: '6 dias por semana', programIds: ['gym_ppl_6d'] },
    ],
  },
  {
    id: 'goals',
    title: 'Outros objetivos',
    text: 'Para quem já treina e quer focar em força, emagrecimento ou fôlego.',
    groups: [
      { id: 'strength', title: 'Ficar mais forte', programIds: ['gym_strength_full_body_3d', 'gym_strength_upper_lower_4d'] },
      { id: 'weight_loss', title: 'Emagrecer', programIds: ['gym_weight_loss_full_body_3d', 'gym_weight_loss_circuit_3d'] },
      { id: 'conditioning', title: 'Condicionamento', programIds: ['gym_conditioning_intervals_3d'] },
    ],
  },
]

export const gymPathProgramIds = () => GYM_PATH.flatMap((s) => s.groups.flatMap((g) => g.programIds))
