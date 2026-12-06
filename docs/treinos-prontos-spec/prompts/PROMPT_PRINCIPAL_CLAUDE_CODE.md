# PROMPT PRINCIPAL — IMPLEMENTAR TREINOS PRONTOS NO MEU RITMO

Você é um engenheiro de software sênior especializado em React, TypeScript, UX/UI e aplicações fitness.

O Meu Ritmo já é um aplicativo existente e funcional. Sua tarefa é **ADICIONAR** a funcionalidade "Treinos Prontos" ao projeto atual. Não crie outro aplicativo, não reconstrua o projeto e não substitua a stack existente.

Leia os documentos deste pacote antes de implementar:
- `README.md`
- `docs/01_ESCOPO_FUNCIONAL.md`
- `docs/02_CATALOGO_MODALIDADES.md`
- `docs/03_TREINO_EM_CASA.md`
- `docs/04_EXPERIENCIA_3D.md`
- `docs/05_UX_UI.md`
- `docs/06_CRITERIOS_ACEITE.md`
- `architecture/01_ARQUITETURA_E_INTEGRACAO.md`
- `architecture/02_MODELO_DADOS.ts`

## FASE 1 — AUDITORIA OBRIGATÓRIA
Antes de editar:
1. Inspecione a estrutura do repositório.
2. Identifique framework, versão do React, roteamento, design system, componentes e padrões de estado.
3. Identifique autenticação, banco de dados, serviços e modelo atual de treinos.
4. Localize a página atual de treinos e o botão "+ Novo treino".
5. Identifique como um treino é criado, salvo, iniciado e acompanhado.
6. Informe um plano curto com arquivos que pretende criar/alterar.
7. Não instale dependências nem faça migrações antes de confirmar necessidade e compatibilidade.

## FASE 2 — ENTRADA DA FUNCIONALIDADE
Adicionar o botão "Treinos Prontos" ao lado de "+ Novo treino".
- Preservar o botão e o fluxo atual de criação manual.
- Reutilizar os componentes, tokens, tipografia, cores, espaçamentos e responsividade existentes.
- Não criar uma segunda área de gerenciamento de treinos.
- A nova biblioteca deve usar a navegação já existente.

## FASE 3 — CATÁLOGO
Implementar catálogo com modalidades:
- Hipertrofia.
- Emagrecimento.
- Condicionamento.
- Força.
- Iniciantes.
- Intermediários.
- Avançados.
- Treino em Casa.
- Musculação geral.

Permitir filtrar por modalidade, nível, frequência semanal, ambiente, equipamentos e divisão. Incluir busca por nome.

Divisões disponíveis:
- Full Body.
- Upper/Lower.
- ABC.
- ABCD.
- ABCDE.
- Push/Pull/Legs.
- Circuito.
- Mobilidade e Core.

Os dados iniciais e exemplos estão em `data/`. Trate programas com `contentReviewStatus: "draft"` como conteúdo de rascunho, não como prescrição validada. Não apresente conteúdo fictício como revisado.

## FASE 4 — DETALHES E ADIÇÃO À ROTINA
Cada programa deve apresentar objetivo, nível, frequência, duração estimada, ambiente, equipamentos, divisão semanal, exercícios, séries, repetições/duração, descanso e instruções.

Implementar "Adicionar aos meus treinos":
- Reutilizar o sistema atual.
- Não sobrescrever treinos existentes.
- Evitar duplicação.
- Criar instância/cópia do template para o usuário.
- Preservar referência e versão do template.
- Permitir personalizar a cópia sem alterar o catálogo global.
- Permitir iniciar pelo fluxo atual.

## FASE 5 — TREINO EM CASA
Implementar "Treino em Casa" como modalidade própria.
- Filtros: nenhum equipamento, halteres, elásticos, caneleiras, colchonete, barra fixa e banco.
- "Nenhum equipamento" deve ser opção exclusiva.
- Disponibilizar Full Body 2x, 3x e 4x, Upper/Lower, ABC, ABC com repetição configurável, PPL, Circuito e Mobilidade/Core.
- Mostrar apenas programas compatíveis com os equipamentos.
- Oferecer substituições coerentes.
- Não sugerir móveis instáveis ou improvisações perigosas.
- Não afirmar que exercícios de peso corporal substituem qualquer movimento com resistência externa.

## FASE 6 — DEMONSTRAÇÕES 3D
A integração 3D é parte do catálogo de exercícios e deve ser preparada de forma modular.
- Primeiro verifique se o projeto já possui visualizador ou dependências 3D.
- Se necessário e compatível, considerar Three.js, React Three Fiber, Drei e modelos GLB/GLTF.
- Usar personagem humano realista rigado para demonstrações e modelo anatômico separado para mapa muscular.
- Carregar modelos sob demanda.
- Criar controles de play, pause, reiniciar, câmera e rotação quando houver assets compatíveis.
- Associar músculos primários e secundários aos exercícios.
- Se não houver modelo/animação validada, mostrar thumbnail, instruções e estado "Demonstração 3D indisponível".
- Nunca inventar animação ou apresentar movimento genérico como execução correta.
- Verificar licenças de modelos, texturas e animações antes de usar.

A biblioteca deve ser funcional mesmo antes da chegada dos assets 3D.

## FASE 7 — QUALIDADE
- Responsividade desktop e mobile.
- Loading, erro, vazio e sucesso.
- Acessibilidade e navegação por teclado.
- Testes de filtros, detalhes, adição e não duplicação.
- Verificar regressões na criação manual de treino.
- Executar lint, typecheck e testes disponíveis.
- Não alterar partes não relacionadas.

## ENTREGA
Implemente por etapas pequenas. Após a auditoria, apresente o plano e comece pela integração do botão e catálogo. Não pare em um protótipo visual: conecte os fluxos ao backend e aos modelos existentes quando possível. Se faltar informação ou recurso, informe claramente e implemente fallback funcional.
