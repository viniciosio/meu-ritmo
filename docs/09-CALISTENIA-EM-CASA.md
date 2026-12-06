# 09 — Calistenia em casa (aba "Em casa" dos treinos prontos)

Pacote recebido em 06/12/2026 (`meu-ritmo-calisthenia.zip`): 18 exercícios e 5 programas de peso corporal, com tipos TypeScript, componentes e hook de exemplo. Os dados foram integrados ao catálogo existente. Os componentes e o hook do pacote **não** foram copiados: o app já tinha cards, ficha de exercício, cronômetro de descanso e persistência, que foram adaptados.

## Onde está
| Parte | Arquivo |
|---|---|
| Dados do pacote (sem alteração) | `src/catalog/calisthenics/exercises.json`, `programs.json`, `types.ts` |
| Validação, conversão e trilha | `src/catalog/calisthenics/index.ts` |
| Aba "Em casa" (trilha em 3 passos) | `src/features/ready/HomeCalisthenics.tsx` |
| Card com status (em andamento, feito X vezes) | `src/features/ready/ProgramCard.tsx` |
| Detalhes do programa | `src/features/ready/ReadyProgramDetailPage.tsx` |
| Ficha do exercício (objetos opcionais, cuidados, adaptações) | `src/features/ready/ExerciseSheet.tsx` |
| Sessão guiada (UI) | `src/features/workouts/GuidedSession.tsx` |
| Sessão guiada (regras, funções puras) | `src/services/guidedSession.ts` |
| Ações no store | `startProgramSession`, `startSession`, `finishSession` em `src/store/actions.ts` |
| Capas (fotos de peso corporal) | `PROGRAM_COVER_IDS` em `src/services/workoutCovers.ts` |
| Vídeo em loop na sessão | `src/components/media/ExerciseClip.tsx` |

## Organização para o aluno não se perder
A aba **Em casa** não tem filtros. Os 5 programas aparecem como uma trilha:
1. **Comece por aqui**: Corpo inteiro (iniciante).
2. **Treinos por região**: Membros superiores, Pernas e glúteos, Abdominal e core.
3. **Próximo nível**: Força e resistência (intermediário).

Cada card mostra nível, duração, número de exercícios e o status do aluno: "Em andamento", "Feito 2 vezes · último em 05/12" ou "Ainda não feito". Com um treino em andamento, a aba mostra um aviso no topo com **Continuar treino**.

## Integração dos dados
- Os ids do pacote ganham o prefixo `cal-` (`plank` → `cal-plank`), porque `plank`, `crunch` e `superman` já existiam no catálogo da academia.
- Cada programa vira um `TrainingProgramTemplate` com `environment: 'home'`, `split: 'full_body' | 'region'`, um único dia e `sessionMode: 'guided'`.
- Séries por tempo (`durationSeconds`) e repetições por lado (`repsPerSide`) são mantidas até a sessão ("20 s", "10 por lado").
- `validateCalisthenics()` roda ao carregar e no teste. Ela verifica ids duplicados, referências de programas para exercícios, categorias e músculos conhecidos, se cada prescrição tem repetições **ou** tempo, e se cada programa está exatamente uma vez na trilha. Em desenvolvimento, um erro quebra o app. Em produção, o programa com erro é ocultado e o erro vai para o console.
- **Imagens:** o pacote não traz fotos dos exercícios. Os 18 exercícios têm uma animação própria em loop, gerada por código (`docs/08-VIDEOS-DE-EXECUCAO.md`), marcada como ainda não revisada por profissional. 11 deles também têm uma foto real de execução do Pexels, mostrada abaixo da animação como referência (lista em `docs/media-sources/pexels-photos.csv`). Nenhum exercício dos programas fica sem demonstração. As capas dos programas usam fotos reais de pessoas treinando só com o peso do corpo.
- Os 10 programas de casa antigos foram retirados do catálogo. Fichas que o aluno já tinha copiado continuam funcionando normalmente.

## Sessão guiada
Ao tocar em **Começar treino**, a sessão abre direto do catálogo (sem criar ficha). Se o aluno preferir, **Colocar na minha semana** cria a cópia e agenda os treinos, e a cópia também abre em modo guiado.

- Mostra um exercício por vez ("Exercício 2 de 5", "Série 1 de 3 · 12 repetições"), com barras das séries e a lista de todos os exercícios.
- **As séries não passam do plano.** Depois da última série prevista, o botão vira "Próximo exercício", e `completeSet` recusa séries extras.
- **Séries por tempo** têm contagem regressiva ("Iniciar série 1 · 20 s"). No fim, a série é concluída sozinha, com som e vibração. Também é possível marcar a série à mão.
- **Descanso** começa automaticamente depois de cada série (exceto a última do treino) e pode ser ajustado em ±15 s, pausado ou pulado. No celular, ele aparece dentro do card, logo acima do botão da próxima série.
- **Pausar treino** congela o relógio, o descanso e a série por tempo. O tempo pausado não conta na duração final.
- **Persistência:** tudo fica salvo na sessão (`guided`, `rest`, `work`, `pausedAt`, `pausedSeconds`). Ao sair, recarregar ou fechar o app, o treino continua de onde parou.
- **Concluir treino** só fica disponível com todas as séries feitas. Enquanto faltar alguma, aparece "Faltam N séries". O mesmo bloqueio existe em `finishSession` no store. Não há volume em kg no resumo.
- Só um treino pode estar em andamento por vez. Começar outro avisa para finalizar ou descartar o atual.
- Desfazer a última série corrige um toque errado.

## Vídeos de execução (biblioteca 3D paga)
Decisão de 06/12/2026: os vídeos vêm da **Gymvisual** (humano 3D realista com os músculos em destaque), no mesmo fluxo de `docs/08-VIDEOS-DE-EXECUCAO.md`.

Onde o vídeo aparece:
- **Lista "Seu treino" no programa:** a capa do vídeo, com um ícone de play, ocupa o lugar do espaço vazio.
- **Ficha do exercício:** player completo com pausar, reiniciar e câmera lenta.
- **Sessão guiada:** vídeo em loop e sem som ao lado da série. Toque para pausar. No celular, um vídeo vertical fica ao lado do nome do exercício, para o vídeo e o botão da próxima série caberem na mesma tela. Com "reduzir movimento", começa pausado.
- **Sem vídeo:** o exercício continua com "Demonstração em breve".

### Lista de compra
`npm run media:checklist` gera `docs/exercise-media-checklist.csv` com os 18 exercícios de casa no topo. Para cada um, o arquivo traz o termo de busca na Gymvisual, a página já encontrada (quando houver) e observações. As observações ficam em `scripts/media-purchase-notes.json`.

- **17 vídeos para comprar.** O Agachamento com pausa usa o mesmo arquivo do Agachamento livre.
- **Preço:** US$ 6 por vídeo a partir de 5 no carrinho (US$ 10 de 1 a 4), cerca de **US$ 102**. Os GIFs saem a US$ 0,90 cada a partir de 10, mas são mais pesados e sem câmera lenta. Confirme o preço no site.
- **Mesmo boneco em todos:** escolha sempre a mesma versão (só "male" ou só "female") para o aluno ver o mesmo modelo 3D em todos os exercícios.
- **Atenção na escolha:**
  - Afundo alternado é para trás (reverse lunge).
  - Rosca com garrafas usa o vídeo de rosca com halteres em pé.
  - Elevação de quadril é só com o peso do corpo.
  - Para Flexão na parede, Flexão com mãos próximas e Abdominal bicicleta só achei GIF por enquanto; procure a versão em vídeo.
- **Licença:** é a N-CRFL da Gymvisual, perpétua e paga uma vez. Ela proíbe usar os arquivos em produtos para revenda, redistribuir os arquivos e usá-los com IA. Antes de pagar, peça ao fornecedor por escrito a confirmação de que o uso dentro de um app (web, Android e iOS) está coberto.

### Depois de comprar
1. Coloque os arquivos em `media-inbox/`.
2. Copie `docs/calistenia-mapping-modelo.csv` para `media-inbox/mapping.csv` e preencha a coluna `file` (no Agachamento com pausa, repita o arquivo do Agachamento livre).
3. Importe e gere a versão nova do app:
   ```bash
   npm run media:import
   ```
   ```bash
   npm test && npm run build && npx cap sync
   ```
4. Registre o pedido em `docs/LICENSES-3D.md`.
5. Depois que um profissional conferir a execução, marque `reviewed` como `sim` e importe de novo.

Teste com clipes técnicos (sem comprar): `e2e/home-media.cjs`. Os passos estão no topo do arquivo.

## Inconsistências encontradas no pacote (dados mantidos como vieram)
- `bicycle-crunch` tem `repsPerSide: true` em "Abdominal e core", mas não em "Força e resistência".
- `diamond-pushup` está como `advanced`, mas aparece no programa intermediário.
- `bicycle-crunch` (intermediário) e `side-plank` (intermediário) aparecem em programas para iniciantes.

Vale revisar esses pontos com o profissional responsável pelo conteúdo. Todo o conteúdo continua como rascunho (`contentReviewStatus: 'draft'`).

## Testes
- `src/catalog/__tests__/calisthenics.test.ts`: validação, referência quebrada, ids duplicados, trilha, prefixo, prescrições e objetos domésticos.
- `src/services/__tests__/guidedSession.test.ts`: plano de séries, descanso, avanço, conclusão só com tudo feito, desfazer, séries por tempo, pausar e retomar, e cópia do programa.
- `e2e/home-calisthenics.cjs`: fluxo completo no navegador, incluindo trilha, detalhes, ficha, sessão guiada, série por tempo, pausa com recarga, 13/13 séries sem série extra, resumo, status "Feito 1 vez", continuar treino, bloqueio de segunda sessão e celular sem rolagem lateral.
