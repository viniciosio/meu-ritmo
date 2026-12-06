/**
 * Exercise library for ready-made programs (draft content — must be reviewed by a qualified professional).
 * IDs from the spec's data/exercises_home.json are kept. `demo3d.availability` is 'unavailable' for every
 * exercise: no reviewed, licensed animated model exists yet, so the app never fakes an execution demo.
 */
import type { Equipment, ExerciseCategory, ExerciseTemplate, MuscleId } from './types'
import { CALISTHENICS_EXERCISES } from './calisthenics'

interface Extra {
  optional?: Equipment[]
  mistakes?: string[]
  regression?: string[]
  progression?: string[]
  alternatives?: string[]
}

function ex(
  id: string,
  name: string,
  category: ExerciseCategory,
  primaryMuscles: MuscleId[],
  secondaryMuscles: MuscleId[],
  equipment: Equipment[],
  instructions: string[],
  extra: Extra = {},
): ExerciseTemplate {
  return {
    id,
    name,
    category,
    primaryMuscles,
    secondaryMuscles,
    equipment,
    optionalEquipment: extra.optional,
    instructions,
    commonMistakes: extra.mistakes,
    regressionOptions: extra.regression,
    progressionOptions: extra.progression,
    alternatives: extra.alternatives,
    demo3d: { availability: 'unavailable' },
  }
}

export const EXERCISES: ExerciseTemplate[] = [
  // ---------------- Pernas e glúteos — peso corporal ----------------
  ex('bodyweight_squat', 'Agachamento livre', 'legs', ['quads', 'glutes'], ['hamstrings', 'abs'], [], [
    'Pés na largura dos ombros, pontas levemente para fora.',
    'Desça levando o quadril para trás e para baixo, mantendo o peito aberto e os calcanhares no chão.',
    'Suba empurrando o chão, sem travar os joelhos no topo. Inspire ao descer e solte o ar ao subir.',
  ], {
    mistakes: ['Joelhos caindo para dentro.', 'Tirar os calcanhares do chão.'],
    regression: ['Agachamento até sentar em uma cadeira firme e encostada na parede.'],
    progression: ['Pausa de 2 segundos embaixo ou agachamento com halteres.'],
    alternatives: ['sumo_squat', 'goblet_squat', 'wall_sit'],
  }),
  ex('sumo_squat', 'Agachamento sumô', 'legs', ['quads', 'adductors', 'glutes'], ['hamstrings'], [], [
    'Pés bem afastados, pontas viradas para fora acompanhando os joelhos.',
    'Desça com o tronco ereto, abrindo os joelhos na direção dos pés.',
    'Suba contraindo os glúteos, sem projetar o tronco à frente.',
  ], { mistakes: ['Joelhos desalinhados com a ponta dos pés.'], alternatives: ['bodyweight_squat', 'goblet_squat'] }),
  ex('reverse_lunge', 'Afundo', 'legs', ['quads', 'glutes'], ['hamstrings', 'abs'], [], [
    'Dê um passo para trás e desça até os dois joelhos formarem cerca de 90°.',
    'O joelho da frente fica alinhado com o pé; tronco firme.',
    'Volte empurrando o chão com o pé da frente. Complete as repetições de um lado e troque.',
  ], {
    mistakes: ['Passo curto demais, jogando o joelho muito à frente.', 'Perder o equilíbrio por pressa.'],
    regression: ['Afundo curto com a mão apoiada numa parede.'],
    progression: ['Afundo segurando halteres.'],
    alternatives: ['split_squat', 'step_up'],
  }),
  ex('split_squat', 'Afundo estático', 'legs', ['quads', 'glutes'], ['hamstrings'], [], [
    'Posição de passada fixa, pés afastados no comprimento de uma passada.',
    'Desça e suba na vertical, sem mexer os pés.',
    'Mantenha o tronco alto e o abdômen firme.',
  ], { regression: ['Amplitude menor com apoio na parede.'], progression: ['Segurar halteres.'], alternatives: ['reverse_lunge'] }),
  ex('glute_bridge', 'Ponte de glúteos', 'glutes', ['glutes'], ['hamstrings', 'lower_back'], [], [
    'Deitado de costas, joelhos dobrados e pés apoiados perto do quadril.',
    'Eleve o quadril contraindo os glúteos até alinhar ombros, quadril e joelhos.',
    'Desça controlando. Evite arquear a lombar no topo.',
  ], {
    optional: ['mat'],
    mistakes: ['Empurrar com a lombar em vez dos glúteos.'],
    progression: ['Ponte unilateral ou com halter sobre o quadril.'],
    alternatives: ['single_leg_glute_bridge', 'hip_thrust'],
  }),
  ex('single_leg_glute_bridge', 'Ponte de glúteos unilateral', 'glutes', ['glutes'], ['hamstrings'], [], [
    'Mesma posição da ponte, com uma perna estendida no ar.',
    'Eleve o quadril com a perna apoiada, sem girar a pelve.',
    'Complete as repetições e troque de lado.',
  ], { optional: ['mat'], regression: ['Ponte com as duas pernas.'], alternatives: ['glute_bridge'] }),
  ex('calf_raise', 'Elevação de panturrilha', 'legs', ['calves'], [], [], [
    'Em pé, pés paralelos; se precisar, apoie as mãos numa parede.',
    'Suba na ponta dos pés o mais alto possível e segure 1 segundo.',
    'Desça devagar até o calcanhar tocar o chão.',
  ], { progression: ['Unilateral ou segurando um halter.'] }),
  ex('wall_sit', 'Cadeirinha na parede', 'legs', ['quads'], ['glutes'], [], [
    'Costas apoiadas na parede, desça até as coxas ficarem próximas da horizontal.',
    'Joelhos alinhados com os pés; respire normalmente.',
    'Mantenha pelo tempo indicado e suba apoiando-se na parede.',
  ], { regression: ['Ângulo mais alto (menos dobrado).'], alternatives: ['bodyweight_squat'] }),
  ex('step_up', 'Subida no banco', 'legs', ['quads', 'glutes'], ['hamstrings', 'calves'], ['bench'], [
    'Use um banco de musculação firme e travado; nunca cadeira com rodinhas ou móvel instável.',
    'Apoie o pé inteiro no banco e suba empurrando com essa perna.',
    'Desça controlando. Complete um lado e troque.',
  ], { regression: ['Banco mais baixo.'], progression: ['Segurar halteres.'], alternatives: ['reverse_lunge'] }),
  ex('bulgarian_split_squat', 'Agachamento búlgaro', 'legs', ['quads', 'glutes'], ['hamstrings', 'adductors'], ['bench'], [
    'Pé de trás apoiado em um banco de musculação firme.',
    'Desça na vertical até a coxa da frente ficar próxima da horizontal.',
    'Suba empurrando com o pé da frente. Troque de lado.',
  ], {
    mistakes: ['Pé da frente perto demais do banco.'],
    regression: ['Afundo estático com os dois pés no chão.'],
    progression: ['Segurar halteres.'],
    alternatives: ['split_squat'],
  }),

  // ---------------- Pernas — halteres/caneleiras ----------------
  ex('goblet_squat', 'Agachamento goblet com halter', 'legs', ['quads', 'glutes'], ['abs', 'adductors'], ['dumbbells'], [
    'Segure um halter na vertical junto ao peito.',
    'Agache mantendo os cotovelos entre os joelhos e o tronco ereto.',
    'Suba empurrando o chão.',
  ], { alternatives: ['bodyweight_squat', 'barbell_back_squat'] }),
  ex('db_romanian_deadlift', 'Levantamento terra romeno com halteres', 'legs', ['hamstrings', 'glutes'], ['lower_back', 'forearms'], ['dumbbells'], [
    'Em pé, halteres à frente das coxas, joelhos levemente flexionados.',
    'Leve o quadril para trás com a coluna neutra, deslizando os halteres pelas pernas.',
    'Desça até sentir alongar a parte de trás da coxa e volte contraindo os glúteos.',
  ], {
    mistakes: ['Arredondar as costas.', 'Transformar em agachamento dobrando muito os joelhos.'],
    regression: ['Bom-dia com as mãos no quadril, sem carga.'],
    alternatives: ['romanian_deadlift', 'glute_bridge'],
  }),
  ex('db_lunge', 'Afundo com halteres', 'legs', ['quads', 'glutes'], ['hamstrings', 'forearms'], ['dumbbells'], [
    'Segure um halter em cada mão ao lado do corpo.',
    'Passo para trás, desça controlando e volte.',
    'Mantenha o tronco alto durante todo o movimento.',
  ], { regression: ['Afundo sem carga.'], alternatives: ['reverse_lunge'] }),
  ex('ankle_kickback', 'Coice de glúteo com caneleira', 'glutes', ['glutes'], ['hamstrings', 'lower_back'], ['ankle_weights'], [
    'Em quatro apoios, caneleira presa no tornozelo.',
    'Leve a perna para trás e para cima com o joelho dobrado, sem arquear a lombar.',
    'Desça controlando. Complete um lado e troque.',
  ], { optional: ['mat'], alternatives: ['single_leg_glute_bridge'] }),
  ex('ankle_side_raise', 'Abdução de quadril com caneleira', 'glutes', ['glutes'], ['obliques'], ['ankle_weights'], [
    'Deitado de lado, caneleira no tornozelo de cima.',
    'Eleve a perna estendida até a altura do quadril, sem girar o pé para cima.',
    'Desça devagar.',
  ], { optional: ['mat'] }),

  // ---------------- Peito / empurrar — casa ----------------
  ex('push_up', 'Flexão de braço', 'chest', ['chest', 'triceps'], ['shoulders', 'abs'], [], [
    'Mãos um pouco mais afastadas que os ombros; corpo alinhado da cabeça aos pés.',
    'Desça o peito em direção ao chão com cotovelos a cerca de 45° do tronco.',
    'Empurre o chão até estender os braços, sem deixar o quadril cair.',
  ], {
    mistakes: ['Quadril afundando.', 'Cotovelos abertos a 90°.'],
    regression: ['Flexão inclinada ou com joelhos apoiados.'],
    progression: ['Pés elevados ou pausa embaixo.'],
    alternatives: ['incline_push_up', 'knee_push_up', 'db_floor_press'],
  }),
  ex('incline_push_up', 'Flexão inclinada', 'chest', ['chest'], ['triceps', 'shoulders'], [], [
    'Apoie as mãos em uma superfície firme e estável, como um banco de musculação travado ou a parede.',
    'Corpo reto, desça o peito até a borda do apoio.',
    'Empurre de volta mantendo o abdômen firme. Quanto mais alto o apoio, mais fácil.',
  ], {
    mistakes: ['Usar cadeira com rodinhas, mesa frágil ou outro apoio que possa deslizar.'],
    progression: ['Diminuir a altura do apoio até chegar à flexão no chão.'],
    alternatives: ['knee_push_up', 'push_up'],
  }),
  ex('knee_push_up', 'Flexão com joelhos apoiados', 'chest', ['chest', 'triceps'], ['shoulders'], [], [
    'Joelhos no chão, corpo alinhado dos joelhos à cabeça.',
    'Desça o peito controlando e empurre de volta.',
    'Mantenha o abdômen contraído.',
  ], { optional: ['mat'], progression: ['Flexão de braço completa.'], alternatives: ['incline_push_up'] }),
  ex('pike_push_up', 'Flexão pike', 'shoulders', ['shoulders'], ['triceps', 'traps'], [], [
    'Comece em prancha alta e eleve o quadril formando um "V" invertido.',
    'Dobre os cotovelos levando a cabeça em direção ao chão, à frente das mãos.',
    'Empurre de volta. Movimento avançado: só faça se não houver dor nos ombros.',
  ], { regression: ['Flexão pike com joelhos dobrados e amplitude curta.'], alternatives: ['db_shoulder_press', 'band_overhead_press'] }),
  ex('db_floor_press', 'Supino no chão com halteres', 'chest', ['chest', 'triceps'], ['shoulders'], ['dumbbells'], [
    'Deitado no chão, joelhos dobrados, um halter em cada mão.',
    'Desça os cotovelos até encostarem levemente no chão.',
    'Empurre os halteres para cima sem travar os cotovelos.',
  ], { optional: ['mat'], alternatives: ['db_bench_press', 'push_up'] }),
  ex('db_bench_press', 'Supino com halteres no banco', 'chest', ['chest', 'triceps'], ['shoulders'], ['dumbbells', 'bench'], [
    'Deitado no banco, pés firmes no chão, halteres na linha do peito.',
    'Desça até os cotovelos ficarem um pouco abaixo do banco.',
    'Empurre para cima aproximando os halteres.',
  ], { alternatives: ['db_floor_press', 'bench_press'] }),
  ex('bench_dip', 'Tríceps no banco', 'arms', ['triceps'], ['chest', 'shoulders'], ['bench'], [
    'Mãos na borda de um banco de musculação firme, quadril à frente do banco.',
    'Dobre os cotovelos para trás até cerca de 90° e empurre de volta.',
    'Se sentir desconforto no ombro, substitua por tríceps com halter.',
  ], { regression: ['Joelhos dobrados e amplitude menor.'], alternatives: ['db_overhead_triceps', 'band_triceps_extension'] }),

  // ---------------- Costas / puxar — casa ----------------
  ex('band_row', 'Remada com elástico', 'back', ['lats', 'upper_back'], ['biceps', 'rear_delts'], ['resistance_band'], [
    'Sentado com as pernas estendidas, passe o elástico pela sola dos pés.',
    'Puxe as mãos em direção ao umbigo, aproximando as escápulas.',
    'Volte devagar sem deixar o elástico puxar o tronco.',
  ], {
    optional: ['mat'],
    mistakes: ['Encolher os ombros.', 'Balançar o tronco.'],
    alternatives: ['dumbbell_row', 'seated_cable_row'],
  }),
  ex('band_pull_apart', 'Abertura com elástico', 'back', ['rear_delts', 'upper_back'], ['traps'], ['resistance_band'], [
    'Em pé, braços estendidos à frente segurando o elástico.',
    'Abra os braços até o elástico encostar no peito.',
    'Volte controlando.',
  ], { alternatives: ['rear_delt_fly'] }),
  ex('band_lat_pulldown', 'Puxada com elástico acima da cabeça', 'back', ['lats'], ['biceps', 'upper_back'], ['resistance_band'], [
    'Ajoelhado, segure o elástico com os braços estendidos acima da cabeça.',
    'Afaste as mãos e puxe os cotovelos para baixo, levando o elástico atrás da nuca até a altura dos ombros.',
    'Volte devagar. Não prenda o elástico em portas ou móveis.',
  ], { alternatives: ['lat_pulldown', 'pull_up'] }),
  ex('dumbbell_row', 'Remada com halteres', 'back', ['lats', 'upper_back'], ['biceps', 'rear_delts'], ['dumbbells'], [
    'Incline o tronco à frente com a coluna neutra e joelhos levemente flexionados (ou apoie uma mão num banco firme).',
    'Puxe os halteres em direção ao quadril, cotovelos próximos ao corpo.',
    'Desça controlando, sem girar o tronco.',
  ], {
    mistakes: ['Arredondar as costas.', 'Puxar com o braço sem mexer a escápula.'],
    alternatives: ['band_row', 'barbell_row'],
  }),
  ex('pull_up', 'Barra fixa', 'back', ['lats', 'biceps'], ['upper_back', 'forearms', 'abs'], ['pull_up_bar'], [
    'Use uma barra bem instalada e testada; segure com as palmas para frente.',
    'Puxe o corpo até o queixo passar a barra, levando os cotovelos para baixo.',
    'Desça até estender os braços, sem soltar o corpo de uma vez.',
  ], {
    regression: ['Barra fixa negativa (apenas a descida) ou puxada com elástico.'],
    progression: ['Pausa no topo.'],
    alternatives: ['negative_pull_up', 'lat_pulldown', 'band_lat_pulldown'],
  }),
  ex('negative_pull_up', 'Barra fixa negativa', 'back', ['lats', 'biceps'], ['upper_back', 'forearms'], ['pull_up_bar'], [
    'Comece no topo da barra (subindo com o apoio de um banco firme).',
    'Desça o mais devagar possível, em 3 a 5 segundos.',
    'Apoie os pés e recomece. Ótima progressão para a barra completa.',
  ], { alternatives: ['band_lat_pulldown'] }),
  ex('superman', 'Superman', 'back', ['lower_back'], ['glutes', 'upper_back'], [], [
    'Deitado de bruços, braços estendidos à frente.',
    'Eleve braços e pernas alguns centímetros, olhando para o chão.',
    'Segure 1–2 segundos e desça. Faça apenas se for confortável para a lombar.',
  ], { optional: ['mat'], regression: ['Elevar só os braços ou só as pernas.'], alternatives: ['bird_dog'] }),

  // ---------------- Ombros e braços — casa ----------------
  ex('db_shoulder_press', 'Desenvolvimento com halteres', 'shoulders', ['shoulders'], ['triceps', 'traps'], ['dumbbells'], [
    'Sentado ou em pé, halteres na altura dos ombros.',
    'Empurre para cima sem arquear a lombar.',
    'Desça até a altura das orelhas.',
  ], { alternatives: ['band_overhead_press', 'overhead_press'] }),
  ex('band_overhead_press', 'Desenvolvimento com elástico', 'shoulders', ['shoulders'], ['triceps'], ['resistance_band'], [
    'Pise no meio do elástico e segure as pontas na altura dos ombros.',
    'Empurre as mãos para cima até estender os braços.',
    'Volte devagar.',
  ], { alternatives: ['db_shoulder_press'] }),
  ex('db_lateral_raise', 'Elevação lateral com halteres', 'shoulders', ['shoulders'], ['traps'], ['dumbbells'], [
    'Em pé, halteres ao lado do corpo, cotovelos levemente dobrados.',
    'Eleve os braços pelas laterais até a altura dos ombros.',
    'Desça devagar, sem balançar o corpo.',
  ], { mistakes: ['Usar carga alta e balançar o tronco.'], alternatives: ['band_lateral_raise', 'lateral_raise_cable'] }),
  ex('band_lateral_raise', 'Elevação lateral com elástico', 'shoulders', ['shoulders'], [], ['resistance_band'], [
    'Pise no elástico e segure as pontas ao lado do corpo.',
    'Eleve os braços lateralmente até a altura dos ombros.',
    'Volte controlando.',
  ], { alternatives: ['db_lateral_raise'] }),
  ex('db_curl', 'Rosca com halteres', 'arms', ['biceps'], ['forearms'], ['dumbbells'], [
    'Em pé, cotovelos junto ao corpo.',
    'Dobre os cotovelos levando os halteres até os ombros.',
    'Desça devagar até estender quase por completo.',
  ], { alternatives: ['band_curl', 'barbell_curl', 'hammer_curl'] }),
  ex('hammer_curl', 'Rosca martelo', 'arms', ['biceps', 'forearms'], [], ['dumbbells'], [
    'Halteres com as palmas voltadas uma para a outra.',
    'Dobre os cotovelos sem afastá-los do corpo.',
    'Desça controlando.',
  ], { alternatives: ['db_curl'] }),
  ex('band_curl', 'Rosca com elástico', 'arms', ['biceps'], ['forearms'], ['resistance_band'], [
    'Pise no elástico e segure as pontas com as palmas para frente.',
    'Dobre os cotovelos mantendo-os junto ao corpo.',
    'Volte devagar.',
  ], { alternatives: ['db_curl'] }),
  ex('db_overhead_triceps', 'Tríceps francês com halter', 'arms', ['triceps'], [], ['dumbbells'], [
    'Segure um halter com as duas mãos acima da cabeça.',
    'Dobre os cotovelos levando o halter atrás da cabeça, cotovelos apontando para frente.',
    'Estenda os braços de volta.',
  ], { alternatives: ['band_triceps_extension', 'triceps_pushdown'] }),
  ex('band_triceps_extension', 'Tríceps com elástico', 'arms', ['triceps'], [], ['resistance_band'], [
    'Pise no elástico atrás do corpo e segure a ponta acima da cabeça.',
    'Estenda os cotovelos para cima, mantendo-os perto da cabeça.',
    'Volte controlando.',
  ], { alternatives: ['db_overhead_triceps'] }),

  // ---------------- Core ----------------
  ex('plank', 'Prancha', 'core', ['abs'], ['shoulders', 'obliques'], [], [
    'Antebraços no chão, cotovelos abaixo dos ombros.',
    'Corpo alinhado da cabeça aos pés, glúteos e abdômen contraídos.',
    'Respire normalmente durante o tempo indicado.',
  ], {
    optional: ['mat'],
    mistakes: ['Quadril alto ou afundado.', 'Prender a respiração.'],
    regression: ['Prancha com joelhos apoiados.'],
    progression: ['Tirar um apoio alternadamente.'],
    alternatives: ['dead_bug'],
  }),
  ex('side_plank', 'Prancha lateral', 'core', ['obliques'], ['abs', 'glutes'], [], [
    'Deitado de lado, apoie o antebraço com o cotovelo abaixo do ombro.',
    'Eleve o quadril até alinhar o corpo.',
    'Segure e troque de lado.',
  ], { optional: ['mat'], regression: ['Joelhos dobrados e apoiados.'] }),
  ex('crunch', 'Abdominal curto', 'core', ['abs'], [], [], [
    'Deitado de costas, joelhos dobrados, mãos cruzadas no peito.',
    'Eleve apenas a parte superior das costas, aproximando costelas e quadril.',
    'Desça controlando. Não puxe o pescoço.',
  ], { optional: ['mat'], alternatives: ['dead_bug'] }),
  ex('dead_bug', 'Dead bug', 'core', ['abs'], ['obliques'], [], [
    'Deitado de costas, braços para o teto e joelhos a 90°.',
    'Estenda o braço e a perna opostos, mantendo a lombar encostada no chão.',
    'Volte e alterne os lados.',
  ], { optional: ['mat'], regression: ['Mover só as pernas.'], alternatives: ['bird_dog'] }),
  ex('bird_dog', 'Bird dog', 'core', ['abs'], ['lower_back', 'glutes'], [], [
    'Em quatro apoios, mãos abaixo dos ombros e joelhos abaixo do quadril.',
    'Estenda braço e perna opostos até ficarem alinhados com o tronco.',
    'Segure 1 segundo, volte e alterne, sem girar o quadril.',
  ], { optional: ['mat'], alternatives: ['dead_bug'] }),
  ex('mountain_climber', 'Escalador', 'cardio', ['abs'], ['shoulders', 'quads'], [], [
    'Em prancha alta, mãos abaixo dos ombros.',
    'Leve um joelho em direção ao peito e alterne em ritmo constante.',
    'Mantenha o quadril baixo.',
  ], { regression: ['Ritmo lento, sem saltar.'], alternatives: ['high_knees'] }),
  ex('hanging_knee_raise', 'Elevação de joelhos na barra', 'core', ['abs'], ['forearms', 'obliques'], ['pull_up_bar'], [
    'Pendurado numa barra bem instalada, braços estendidos.',
    'Eleve os joelhos em direção ao peito sem balançar.',
    'Desça devagar.',
  ], { regression: ['Elevação de joelhos deitado.'], alternatives: ['dead_bug'] }),

  // ---------------- Cardio / condicionamento — casa ----------------
  ex('jumping_jack', 'Polichinelo', 'cardio', ['calves'], ['shoulders', 'quads'], [], [
    'Salte afastando pernas e braços ao mesmo tempo.',
    'Volte à posição inicial e mantenha o ritmo.',
    'Aterrissagem suave, na ponta dos pés.',
  ], { regression: ['Polichinelo sem salto (um pé de cada vez).'], alternatives: ['step_jack'] }),
  ex('step_jack', 'Polichinelo sem salto', 'cardio', ['calves'], ['shoulders'], [], [
    'Abra uma perna para o lado elevando os braços.',
    'Volte e alterne o lado.',
    'Opção de baixo impacto para quem mora em apartamento ou está começando.',
  ]),
  ex('high_knees', 'Corrida estacionária', 'cardio', ['quads'], ['calves', 'abs'], [], [
    'Corra no lugar elevando os joelhos.',
    'Braços acompanham o movimento.',
    'Ajuste a velocidade para manter a técnica.',
  ], { regression: ['Marcha estacionária, sem impacto.'] }),
  ex('burpee', 'Burpee', 'full', ['quads', 'chest'], ['shoulders', 'abs', 'calves'], [], [
    'Agache e apoie as mãos no chão.',
    'Leve os pés para trás até a prancha, volte os pés e fique em pé.',
    'Versão completa inclui flexão e salto; escolha a variação que mantém a técnica.',
  ], { regression: ['Burpee sem salto e sem flexão, dando passos para trás.'], alternatives: ['mountain_climber'] }),

  // ---------------- Mobilidade ----------------
  ex('cat_cow', 'Gato-camelo', 'mobility', ['lower_back'], ['upper_back'], [], [
    'Em quatro apoios, arredonde a coluna levando o queixo ao peito.',
    'Depois afunde levemente a coluna olhando para frente.',
    'Movimento lento, acompanhando a respiração.',
  ], { optional: ['mat'] }),
  ex('worlds_greatest_stretch', 'Alongamento do maior do mundo', 'mobility', ['glutes', 'hamstrings'], ['upper_back', 'quads'], [], [
    'Dê um passo à frente em posição de afundo e apoie as mãos no chão.',
    'Leve o cotovelo de dentro em direção ao pé e depois gire o tronco abrindo o braço para cima.',
    'Volte e troque de lado.',
  ], { optional: ['mat'] }),
  ex('hip_flexor_stretch', 'Alongamento de flexores do quadril', 'mobility', ['quads'], ['glutes'], [], [
    'Ajoelhado com um pé à frente.',
    'Contraia o glúteo da perna de trás e leve o quadril levemente à frente.',
    'Segure respirando e troque de lado.',
  ], { optional: ['mat'] }),
  ex('thoracic_rotation', 'Rotação torácica', 'mobility', ['upper_back'], ['obliques'], [], [
    'Deitado de lado, joelhos dobrados à frente, braços estendidos.',
    'Abra o braço de cima girando o tronco, acompanhando com o olhar.',
    'Volte devagar e repita; troque de lado.',
  ], { optional: ['mat'] }),
  ex('hamstring_stretch', 'Alongamento de posteriores', 'mobility', ['hamstrings'], ['lower_back'], [], [
    'Sentado com uma perna estendida e a outra dobrada.',
    'Incline o tronco à frente mantendo as costas longas.',
    'Segure sem forçar e troque de lado.',
  ], { optional: ['mat'] }),
  ex('child_pose', 'Postura da criança', 'mobility', ['lower_back'], ['lats'], [], [
    'Ajoelhado, sente sobre os calcanhares e leve o tronco à frente.',
    'Braços estendidos à frente, testa próxima ao chão.',
    'Respire fundo e relaxe.',
  ], { optional: ['mat'] }),

  // ---------------- Academia ----------------
  ex('barbell_back_squat', 'Agachamento com barra', 'legs', ['quads', 'glutes'], ['hamstrings', 'lower_back', 'abs'], ['barbell'], [
    'Barra apoiada no trapézio, pés na largura dos ombros, no rack com travas de segurança.',
    'Desça com o tronco firme até onde mantiver a coluna neutra.',
    'Suba empurrando o chão, joelhos acompanhando os pés.',
  ], {
    mistakes: ['Joelhos para dentro.', 'Perder a coluna neutra embaixo.'],
    regression: ['Agachamento goblet.'],
    alternatives: ['goblet_squat', 'leg_press'],
  }),
  ex('leg_press', 'Leg press 45°', 'legs', ['quads', 'glutes'], ['hamstrings'], ['machine'], [
    'Costas e quadril bem apoiados, pés no centro da plataforma.',
    'Desça até os joelhos formarem cerca de 90°, sem tirar o quadril do banco.',
    'Empurre sem travar os joelhos.',
  ], { alternatives: ['barbell_back_squat', 'goblet_squat'] }),
  ex('leg_extension', 'Cadeira extensora', 'legs', ['quads'], [], ['machine'], [
    'Ajuste o encosto para o joelho ficar alinhado ao eixo da máquina.',
    'Estenda as pernas e segure 1 segundo.',
    'Desça controlando.',
  ]),
  ex('leg_curl', 'Mesa flexora', 'legs', ['hamstrings'], ['calves'], ['machine'], [
    'Deitado, rolo logo acima dos calcanhares.',
    'Flexione os joelhos sem tirar o quadril do banco.',
    'Volte devagar.',
  ], { alternatives: ['db_romanian_deadlift'] }),
  ex('romanian_deadlift', 'Levantamento terra romeno com barra', 'legs', ['hamstrings', 'glutes'], ['lower_back', 'forearms'], ['barbell'], [
    'Barra à frente das coxas, joelhos levemente flexionados.',
    'Leve o quadril para trás com a coluna neutra, barra rente às pernas.',
    'Volte contraindo os glúteos.',
  ], { mistakes: ['Arredondar a lombar.'], alternatives: ['db_romanian_deadlift'] }),
  ex('deadlift', 'Levantamento terra', 'full', ['glutes', 'hamstrings', 'lower_back'], ['quads', 'traps', 'forearms', 'lats'], ['barbell'], [
    'Pés sob a barra, segure-a com as mãos fora dos joelhos.',
    'Peito aberto e costas neutras; empurre o chão e estenda quadril e joelhos juntos.',
    'Desça a barra rente às pernas. Exige técnica: comece leve.',
  ], { regression: ['Terra romeno com halteres.'], alternatives: ['romanian_deadlift'] }),
  ex('hip_thrust', 'Elevação pélvica com barra', 'glutes', ['glutes'], ['hamstrings'], ['barbell', 'bench'], [
    'Costas apoiadas no banco, barra sobre o quadril com proteção.',
    'Eleve o quadril até alinhar o tronco com as coxas.',
    'Desça controlando.',
  ], { alternatives: ['glute_bridge'] }),
  ex('calf_raise_machine', 'Panturrilha em pé na máquina', 'legs', ['calves'], [], ['machine'], [
    'Ombros sob os apoios, ponta dos pés na plataforma.',
    'Suba o máximo e segure 1 segundo.',
    'Desça alongando a panturrilha.',
  ], { alternatives: ['calf_raise'] }),
  ex('bench_press', 'Supino reto com barra', 'chest', ['chest', 'triceps'], ['shoulders'], ['barbell', 'bench'], [
    'Deitado, olhos sob a barra, escápulas retraídas e pés firmes.',
    'Desça a barra até a parte baixa do peito.',
    'Empurre para cima. Use travas e, se possível, alguém auxiliando.',
  ], { alternatives: ['db_bench_press', 'push_up'] }),
  ex('incline_db_press', 'Supino inclinado com halteres', 'chest', ['chest'], ['shoulders', 'triceps'], ['dumbbells', 'bench'], [
    'Banco inclinado a cerca de 30°.',
    'Desça os halteres até a linha do peito.',
    'Empurre aproximando os halteres no topo.',
  ], { alternatives: ['db_bench_press'] }),
  ex('pec_deck', 'Crucifixo na máquina', 'chest', ['chest'], ['shoulders'], ['machine'], [
    'Ajuste o banco para as mãos ficarem na altura do peito.',
    'Feche os braços contraindo o peitoral.',
    'Abra devagar até sentir alongar, sem passar da linha dos ombros.',
  ]),
  ex('lat_pulldown', 'Puxada frontal', 'back', ['lats'], ['biceps', 'upper_back'], ['cable'], [
    'Sentado com as coxas presas, mãos um pouco mais abertas que os ombros.',
    'Puxe a barra até a parte alta do peito levando os cotovelos para baixo.',
    'Volte devagar estendendo os braços.',
  ], { alternatives: ['pull_up', 'band_lat_pulldown'] }),
  ex('seated_cable_row', 'Remada baixa', 'back', ['upper_back', 'lats'], ['biceps', 'rear_delts'], ['cable'], [
    'Sentado com joelhos levemente dobrados e tronco ereto.',
    'Puxe o triângulo até o abdômen, aproximando as escápulas.',
    'Volte sem arredondar as costas.',
  ], { alternatives: ['band_row', 'dumbbell_row'] }),
  ex('barbell_row', 'Remada curvada com barra', 'back', ['upper_back', 'lats'], ['biceps', 'lower_back', 'rear_delts'], ['barbell'], [
    'Tronco inclinado com a coluna neutra, barra pendurada à frente.',
    'Puxe a barra até o abdômen.',
    'Desça controlando sem mudar a posição do tronco.',
  ], { alternatives: ['dumbbell_row', 'seated_cable_row'] }),
  ex('overhead_press', 'Desenvolvimento com barra', 'shoulders', ['shoulders'], ['triceps', 'traps', 'abs'], ['barbell'], [
    'Em pé, barra apoiada na frente dos ombros.',
    'Empurre a barra para cima passando perto do rosto.',
    'Abdômen e glúteos firmes para não arquear a lombar.',
  ], { alternatives: ['db_shoulder_press'] }),
  ex('lateral_raise_cable', 'Elevação lateral na polia', 'shoulders', ['shoulders'], ['traps'], ['cable'], [
    'De lado para a polia baixa, segure o puxador com a mão de fora.',
    'Eleve o braço lateralmente até a altura do ombro.',
    'Desça devagar. Complete e troque de lado.',
  ], { alternatives: ['db_lateral_raise'] }),
  ex('rear_delt_fly', 'Crucifixo invertido na máquina', 'shoulders', ['rear_delts'], ['upper_back'], ['machine'], [
    'De frente para o encosto, braços estendidos à frente.',
    'Abra os braços para trás até a linha dos ombros.',
    'Volte controlando.',
  ], { alternatives: ['band_pull_apart', 'face_pull'] }),
  ex('face_pull', 'Face pull', 'shoulders', ['rear_delts'], ['upper_back', 'traps'], ['cable'], [
    'Polia na altura do rosto com corda.',
    'Puxe a corda em direção ao rosto, abrindo as mãos e os cotovelos.',
    'Volte devagar.',
  ], { alternatives: ['band_pull_apart'] }),
  ex('barbell_curl', 'Rosca direta com barra', 'arms', ['biceps'], ['forearms'], ['barbell'], [
    'Em pé, barra com as palmas para frente.',
    'Dobre os cotovelos sem balançar o tronco.',
    'Desça controlando.',
  ], { alternatives: ['db_curl'] }),
  ex('triceps_pushdown', 'Tríceps na polia', 'arms', ['triceps'], [], ['cable'], [
    'Cotovelos junto ao corpo, segure a barra ou corda.',
    'Estenda os cotovelos até os braços ficarem retos.',
    'Volte sem afastar os cotovelos.',
  ], { alternatives: ['db_overhead_triceps', 'band_triceps_extension'] }),
  ex('kettlebell_swing', 'Swing com kettlebell', 'full', ['glutes', 'hamstrings'], ['lower_back', 'shoulders', 'abs'], ['kettlebell'], [
    'Kettlebell à frente dos pés; leve o quadril para trás e segure com as duas mãos.',
    'Projete o quadril à frente para levar o kettlebell até a altura do peito.',
    'O movimento vem do quadril, não dos braços.',
  ], { regression: ['Terra romeno com halter.'], alternatives: ['db_romanian_deadlift'] }),
  ex('farmer_carry', 'Caminhada do fazendeiro', 'full', ['forearms', 'traps'], ['abs', 'obliques'], ['dumbbells'], [
    'Segure halteres pesados ao lado do corpo.',
    'Caminhe com passos curtos, tronco ereto e ombros baixos.',
    'Pare e apoie os halteres com segurança.',
  ]),
  ex('treadmill_intervals', 'Intervalado na esteira', 'cardio', ['quads', 'calves'], ['hamstrings', 'glutes'], ['cardio_machine'], [
    'Aqueça 5 minutos em ritmo leve.',
    'Alterne esforço forte (você mal consegue falar) com recuperação leve, nos tempos indicados.',
    'Termine com 3–5 minutos leves. Pode ser feito na bicicleta.',
  ], { alternatives: ['bike_steady'] }),
  ex('bike_steady', 'Bicicleta ergométrica contínua', 'cardio', ['quads'], ['hamstrings', 'calves', 'glutes'], ['cardio_machine'], [
    'Ajuste o banco na altura do quadril.',
    'Pedale em ritmo moderado, conseguindo falar frases curtas.',
    'Mantenha durante o tempo indicado.',
  ], { alternatives: ['treadmill_intervals'] }),
  ex('rowing_machine', 'Remo ergométrico', 'cardio', ['upper_back', 'quads'], ['lats', 'glutes', 'biceps'], ['cardio_machine'], [
    'Empurre primeiro com as pernas, depois incline o tronco e puxe com os braços.',
    'Volte na ordem inversa: braços, tronco e pernas.',
    'Mantenha um ritmo constante.',
  ], { alternatives: ['bike_steady'] }),
]

/** Library + "Calistenia em casa" exercises (ids prefixed with `cal-`). */
export const EXERCISE_BY_ID: Record<string, ExerciseTemplate> = Object.fromEntries([...EXERCISES, ...CALISTHENICS_EXERCISES].map((e) => [e.id, e]))
