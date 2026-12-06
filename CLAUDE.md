# Instruções do projeto — Meu Ritmo (antigo FYTRO)

Você está trabalhando no Meu Ritmo ("Sua rotina fitness organizada"), um gerenciador de rotina e atividades de academia. O nome anterior era FYTRO; identificadores internos com "fytro" foram mantidos.

## Antes de começar
- Leia `README.md`, `PROMPT_MESTRE.md` e todos os documentos de `docs/`.
- Use `design-tokens/tokens.json` e `design-tokens/tokens.css` como fonte da verdade visual.
- Analise os arquivos existentes antes de modificar qualquer coisa.
- Não substitua uma stack já configurada sem justificativa.
- Apresente um plano curto antes de iniciar mudanças estruturais.

## Princípios obrigatórios
1. Construir uma aplicação funcional, não apenas um mockup.
2. Manter a experiência simples: o usuário precisa entender rapidamente o que fazer hoje.
3. Priorizar consistência visual, responsividade e acessibilidade.
4. Criar componentes reutilizáveis e tipados.
5. Não deixar botões, links, filtros ou formulários sem ação real.
6. Não apresentar dados demonstrativos como se fossem dados pessoais reais.
7. Persistir alterações e tratar erros, carregamento e estados vazios.
8. Não inventar integrações externas. Sem backend, usar persistência local bem encapsulada.
9. Testar os principais fluxos antes de considerar uma etapa concluída.

## Direção visual
- Tema escuro como padrão.
- Base preta/grafite, cards em cinza-escuro e verde-limão neon (#C5F03C) como cor de ação, com texto escuro sobre o limão.
- Roboto em toda a interface.
- Cards com raio de 16px, bordas sutis e sombras discretas.
- Visual premium, limpo e analítico; evitar aparência genérica de template.
- Linguagem "unslop" (oficial desde 22/11/2026): sem degradês de cor, brilhos coloridos, texto em degradê, itálico ou maiúsculas espaçadas; pesos 400–600; o limão só onde importa (ação principal, seleção, card do treino do dia, destaque do gráfico).
- Fotos reais de treino (Pexels, em `src/assets/workouts/`) dão vida ao cabeçalho do Dashboard e às capas automáticas das fichas; a linha cardíaca animada é a única animação contínua dentro do app. Exceção: a tela de cadastro tem raios de luz em limão vindos do topo (`src/components/effects/LightRays.tsx`), que seguem o mouse ou o dedo, pulsam no clique ou toque e ficam parados com "reduzir movimento".
- Assinatura: tempo (sessão e descanso) no visor de relógio de intervalo (`.timer-display`).
- Consultar o Design System antes de criar qualquer componente.

## Treinos prontos e 3D
- Especificação em `docs/treinos-prontos-spec/`, implementação descrita em `docs/07-TREINOS-PRONTOS.md`.
- Aba "Em casa" = Calistenia em casa (`src/catalog/calisthenics/`, dados JSON do pacote sem alteração, ids com prefixo `cal-`), organizada em trilha sem filtros e com sessão guiada (`src/services/guidedSession.ts`): séries travadas no plano, conclusão só com todas feitas, pausa e progresso salvos na sessão. Ver `docs/09-CALISTENIA-EM-CASA.md`. Vídeos da calistenia: Gymvisual (lista de compra em `docs/09-CALISTENIA-EM-CASA.md`), importados com `npm run media:import`; até lá, animação própria (`scripts/anim`) com a foto do Pexels como referência; sem nenhuma mídia, manter o espaço "Demonstração em breve"; nunca inventar imagens.
- Catálogo é global e somente leitura; adicionar um programa cria cópias (`Workout.source`) e um `UserProgram`. Nunca sobrescrever treinos do usuário.
- Conteúdo de treino é rascunho até revisão profissional; não apresentar como prescrição validada.
- 3D: carregar sob demanda; sem asset licenciado e revisado, mostrar "Demonstração 3D indisponível". Registrar licenças em `docs/LICENSES-3D.md`.
- Animações próprias (`scripts/anim/`, `npm run media:anim`): boneco nosso gerado por código (poses, câmera e equipamento escritos à mão em `scripts/anim/exercises*.js`, ajudantes em `poses.js`), nunca copiado de quadros, modelos ou poses de outra biblioteca. Conferir a prévia (`--preview`) antes de importar. Entram como `draft` e o app mostra "execução ainda não revisada por profissional" até um profissional revisar. Todos os exercícios do catálogo têm animação; todo exercício de programa e toda substituição precisam de mídia (teste em `src/catalog/__tests__/exerciseMedia.test.ts`).
- Vídeos de execução: só de biblioteca comprada com licença comercial (Gymvisual, ExerciseDB.io…) ou animação própria (acima), importados com `npm run media:import` (ver `docs/08-VIDEOS-DE-EXECUCAO.md`). Nunca usar vídeos de Pinterest, redes sociais ou outros apps. Com vídeo ou animação, o mapa 3D vira só o botão compacto "Ver mapa muscular 3D".
- Fotos de execução (referência abaixo da animação): só do Pexels, escolhidas olhando a foto e listadas em `docs/media-sources/pexels-photos.csv`, importadas com `npm run media:import` (tipo `photo`; se o exercício já tem animação, a foto entra no campo `photo` dela). Se a foto difere do exercício, explicar na coluna `note`. Com foto, o mapa muscular 3D continua disponível. Sem foto nem vídeo, manter "Demonstração em breve".
- Academia por grupo muscular (`?grupo=peito`…): derivado das categorias dos exercícios em `src/services/muscleGroups.ts`, nunca digitado à mão.

## Regras de implementação
- Preferir componentes pequenos, reutilizáveis e com responsabilidades claras.
- Usar TypeScript com tipos explícitos para entidades e serviços.
- Separar UI, lógica de domínio e persistência.
- Implementar estados loading, empty, error, success e disabled quando aplicável.
- Validar formulários e mostrar mensagens úteis.
- Garantir acessibilidade por teclado, labels e foco visível.
- No mobile, usar navegação inferior e adaptar menus, tabelas e modais.
- Atualizar métricas e gráficos com base nos registros reais.
- Não usar dados fictícios em métricas pessoais sem identificá-los claramente como demonstração.

## Definição de pronto
Uma funcionalidade só está concluída quando:
- A interface está consistente com o Design System.
- O fluxo funciona de ponta a ponta.
- Os dados persistem.
- Há feedback visual para sucesso e erro.
- O layout funciona em desktop e mobile.
- Não há erros relevantes no console.
- Os critérios de `docs/05-CRITERIOS-DE-ACEITE.md` foram verificados.
