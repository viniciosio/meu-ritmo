# 07 — Treinos prontos (implementação)

Especificação original: `docs/treinos-prontos-spec/` (pacote recebido em 22/11/2026).

## Onde está
| Parte | Arquivo |
|---|---|
| Botão de entrada (ao lado de "+ Novo treino") | `src/features/workouts/WorkoutsPage.tsx` |
| Catálogo e filtros | `src/features/ready/ReadyProgramsPage.tsx` (`/treinos/prontos`) |
| Detalhes do programa | `src/features/ready/ReadyProgramDetailPage.tsx` (`/treinos/prontos/:id`) |
| Ficha do exercício (instruções, músculos, demo, substituições) | `src/features/ready/ExerciseSheet.tsx` |
| Adicionar aos meus treinos | `src/features/ready/AddProgramModal.tsx` + `addProgram()` em `src/services/readyPrograms.ts` |
| Conteúdo (rascunho) | `src/catalog/exercises.ts` (80 exercícios), `src/catalog/programs.ts` (12 programas na academia) e `src/catalog/calisthenics/` (18 exercícios e 5 programas de calistenia em casa) |
| Aba Em casa e sessão guiada | ver `docs/09-CALISTENIA-EM-CASA.md` |
| Mapa muscular 3D | `src/components/three/MuscleMapViewer.tsx` → `MuscleMap3D.tsx` (lazy) |
| Demonstração 3D de execução | `src/components/three/ExerciseDemo.tsx` → `ExerciseDemoViewer.tsx` (lazy) |

## Decisões
- **Academia e casa separadas.** O catálogo abre em duas abas: **Na academia** (padrão, 12 programas, com busca e filtros) e **Em casa** (`?ambiente=casa`, 5 programas de calistenia). A aba Em casa não tem filtros e mostra os programas como uma trilha em 3 passos. Detalhes em `docs/09-CALISTENIA-EM-CASA.md`.
- **Academia em passos e por grupo muscular.** Sem filtros, a aba Na academia mostra os 12 programas em 3 passos (`src/catalog/gymPath.ts`): Comece por aqui → Treino dividido (agrupado por dias por semana) → Outros objetivos. Cada card diz o que treinar em cada dia ("Treino A · Peito e tríceps"). Acima, "O que você quer treinar?" tem Peito, Costas, Pernas, Braços, Ombros e Abdômen (`?grupo=`): lista os dias de treino daquele grupo em todos os programas (os mais focados primeiro, link direto para o dia com `?dia=`), os exercícios do grupo com foto e um atalho para o treino em casa equivalente. Tudo derivado das categorias dos exercícios (`src/services/muscleGroups.ts`).
- **Fotos de execução.** 38 exercícios da academia e 11 de casa têm foto real do Pexels (lista e links em `docs/media-sources/pexels-photos.csv`), na lista do treino, na ficha e na sessão. Todos os 98 exercícios do catálogo, inclusive as substituições, têm uma animação própria em loop (`scripts/anim/`), que ocupa o lugar do mapa 3D na ficha e avisa "execução ainda não revisada por profissional". Quando há foto, ela fica abaixo da animação como "Foto real de referência"; o mapa muscular 3D abre pelo botão "Ver mapa muscular 3D". Todo exercício de programa e toda substituição têm mídia (teste em `src/catalog/__tests__/exerciseMedia.test.ts`). Vídeos comprados depois substituem fotos e animações (`docs/08-VIDEOS-DE-EXECUCAO.md`).
- **Sem programas repetidos.** Um único Full Body iniciante na academia (2 ou 3 dias).
- **Fotos por ambiente, uma por programa.** Os programas de calistenia usam fotos escolhidas de pessoas treinando só com o peso do corpo (`PROGRAM_COVER_IDS` em `src/services/workoutCovers.ts`). Os de academia usam fotos dentro da academia, sem as de corrida de rua. Cada programa do catálogo recebe uma foto diferente (`programCover`).
- **Catálogo global somente leitura, empacotado no app.** Sem backend, os templates são dados estáticos versionados (`version`).
- **Adicionar = copiar.** Cada dia do programa vira uma ficha (`Workout`) do usuário, com `source: { templateId, templateVersion, dayId, userProgramId }`. Um `UserProgram` (`fytro:v1:programs`) liga as fichas e os itens de rotina ao template. Treinos existentes nunca são alterados; editar a cópia não muda o catálogo.
- **Duplicatas:** se o programa já foi adicionado (e ainda tem fichas), o app avisa e só cria outra cópia com confirmação explícita ("Adicionar outra cópia" → fichas com sufixo "(2)").
- **Equipamento derivado dos exercícios**, nunca declarado à mão.
- **Frequência configurável** (ABC com repetição, PPL, circuito, mobilidade): os dias giram na ordem do programa (ex.: ABCABC em 6 dias).
- **Agendamento opcional** cria itens semanais na rotina a partir da próxima ocorrência de cada dia sugerido.
- **Todo o conteúdo é `contentReviewStatus: 'draft'`**, sinalizado como "Rascunho" e com aviso de que não é prescrição individual e precisa de revisão profissional.

## 3D
- `three@0.187`, `@react-three/fiber@9.8` (compatível com React 19.3), `@react-three/drei@10.7`. O pedaço 3D (~0,9 MB) é carregado **somente** quando a pessoa toca em "Ver mapa muscular 3D" ou "Ver demonstração 3D" (verificado no teste E2E monitorando a rede).
- **Mapa muscular:** boneco estilizado procedural (não é modelo anatômico), regiões com `MuscleId` em `src/components/three/mannequin.ts`. Principais em limão, auxiliares em oliva, legenda em texto (não depende só de cor), câmera Frente/Lado/Costas, girar 45° e rotação automática opcional (desligada com movimento reduzido). Renderização sob demanda (`frameloop="demand"`).
- **Demonstração de execução:** nenhum exercício tem modelo animado revisado, então todos mostram "Demonstração 3D indisponível". O player já funciona (play, pausar, reiniciar, velocidade, câmera) e recusa clipes inexistentes; foi testado com um GLB gerado em tempo de execução na rota de desenvolvimento `/__dev/demo-viewer` (não existe em produção).
- **Sem WebGL** ou com falha do 3D: alternativa em HTML com os músculos listados.

### Como ativar a demonstração de um exercício
1. Obtenha um personagem rigado e a animação **revisada por profissional**, com licença que permita uso comercial e redistribuição dentro do app. Registre a licença em `docs/LICENSES-3D.md`.
2. Otimize no Blender (exportar GLB, decimar, texturas 1K, opcional Draco/Meshopt).
3. Coloque o arquivo em `public/models/` (ex.: `public/models/personagem.glb`).
4. No exercício em `src/catalog/exercises.ts`, troque `demo3d` para:
   ```ts
   demo3d: { availability: 'available', modelUrl: '/models/personagem.glb', clipName: 'agachamento_livre', rigId: 'personagem_v1' }
   ```
   O `clipName` deve existir no arquivo; se não existir, a demonstração fica desativada.
5. Rode `npm test` (o teste de catálogo exige `modelUrl` quando `availability` é `available`).

## Testes
- `src/services/__tests__/readyPrograms.test.ts`: integridade, separação casa/academia do catálogo, cobertura de modalidades/divisões, equipamentos, filtros, cópia, duplicata, catálogo imutável, agendamento.
- `src/services/__tests__/muscleGroups.test.ts`: cada grupo tem dias e exercícios; dia de peito/costas/pernas no grupo certo; full body não conta como dia de grupo.
- `e2e/ready.cjs`: fluxo completo no navegador (entrada, aba Em casa, passos e filtros da academia, grupos musculares com link para o dia certo, fotos na lista e na ficha, detalhes, 3D sob demanda, adicionar, iniciar, duplicata, edição, rotina, celular, movimento reduzido, sem WebGL).
- `e2e/demo-viewer.cjs` (contra `npm run dev`): player com GLB real — toca, pausa, retoma, reinicia, velocidade, clipe inexistente.

## Limitações
- Conteúdo dos programas é rascunho e precisa de revisão por profissional de educação física.
- Não há modelos 3D de execução nem modelo anatômico realista: falta o asset licenciado.
- Desempenho do 3D foi verificado em Chromium sem GPU (renderização por software); falta medir em celulares reais.
