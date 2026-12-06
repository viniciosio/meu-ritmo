# 01 — Escopo funcional

## Nova funcionalidade
Nome: **Treinos Prontos**

Localização: na seção atual de treinos, ao lado do botão existente **+ Novo treino**.

### Comportamento dos botões
- **+ Novo treino**: mantém exatamente o fluxo atual de criação manual.
- **Treinos Prontos**: abre a nova biblioteca de programas pré-montados.
- Não remover, renomear ou substituir funcionalidades atuais.

## Fluxo principal
1. Usuário acessa a área atual de treinos.
2. Visualiza os botões `+ Novo treino` e `Treinos Prontos`.
3. Clica em `Treinos Prontos`.
4. Explora modalidades, objetivos e níveis.
5. Filtra programas por nível, frequência, ambiente e equipamentos.
6. Abre os detalhes de um programa.
7. Consulta a divisão semanal e os exercícios.
8. Adiciona o programa à sua área atual de treinos.
9. Personaliza, inicia e acompanha o programa pelo fluxo existente.

## Requisitos da biblioteca
Cada programa deve apresentar:
- Nome e descrição.
- Modalidade e objetivo.
- Nível sugerido.
- Frequência semanal.
- Duração estimada por sessão.
- Ambiente: academia, casa ou ambos.
- Equipamentos necessários.
- Divisão semanal.
- Exercícios por dia.
- Séries, repetições ou duração.
- Descanso sugerido.
- Instruções e observações.
- Estado de disponibilidade da demonstração 3D.

## Ação "Adicionar aos meus treinos"
- Reutilizar a estrutura atual de treinos do usuário.
- Criar uma cópia/instância do programa para o usuário, mantendo referência ao modelo original.
- Não sobrescrever treinos existentes.
- Evitar duplicação acidental; mostrar confirmação ou informar que o programa já foi adicionado.
- Permitir personalização posterior sem alterar o modelo global.
- Se o usuário editar a cópia, preservar o programa original do catálogo.

## Filtros
- Modalidade/objetivo.
- Nível: iniciante, intermediário, avançado.
- Frequência semanal.
- Ambiente: casa ou academia.
- Equipamentos disponíveis.
- Tipo de divisão: Full Body, Upper/Lower, ABC, ABCD, ABCDE, PPL, circuito e mobilidade.

## Estados de interface
- Carregando.
- Catálogo vazio.
- Nenhum resultado para os filtros.
- Erro ao carregar.
- Programa adicionado com sucesso.
- Programa já adicionado.
- Demonstração 3D indisponível (fallback de imagem/instruções).
