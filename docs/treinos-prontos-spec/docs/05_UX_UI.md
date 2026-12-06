# 05 — UX/UI e comportamento da nova funcionalidade

## Ponto de entrada
Na área existente de treinos, adicionar o botão **Treinos Prontos** ao lado do botão **+ Novo treino**.

- Manter o botão atual e seu comportamento.
- Reutilizar tamanho, raio, tipografia, espaçamento e estados dos botões existentes.
- Usar o token de destaque verde-limão já definido no Meu Ritmo.
- Em telas pequenas, permitir quebra de linha ou empilhamento sem overflow.

## Tela da biblioteca
Elementos sugeridos:
- Título "Treinos prontos".
- Texto curto explicativo.
- Busca por nome de programa ou exercício.
- Filtros de modalidade, nível, frequência, ambiente e equipamentos.
- Cards de programas com nome, objetivo, nível, dias/semana e duração estimada.
- Etiqueta "Em casa" quando aplicável.

## Detalhes do programa
- Nome, objetivo, nível e frequência.
- Visão semanal.
- Accordion ou abas por dia.
- Lista de exercícios.
- Séries, repetições/duração e descanso.
- Equipamentos necessários.
- Botão "Adicionar aos meus treinos".
- Link/ação para visualizar exercício.
- Avisos e opções de adaptação.

## Integração 3D na tela do exercício
- Carregar visualizador sob demanda.
- Não carregar todos os modelos na tela da biblioteca.
- Mostrar thumbnail enquanto carrega.
- Exibir fallback acessível se WebGL/modelo não estiver disponível.
- Disponibilizar instruções em texto mesmo sem 3D.

## Acessibilidade
- Controles com rótulos acessíveis.
- Contraste adequado.
- Navegação por teclado.
- Não depender apenas de cor para comunicar músculo ativo ou estado.
- Respeitar preferência de movimento reduzido quando aplicável.
