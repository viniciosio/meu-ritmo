# Meu Ritmo — Treinos Prontos

Pacote de especificação para adicionar a funcionalidade **Treinos Prontos** ao aplicativo Meu Ritmo já existente.

## Objetivo
Adicionar uma biblioteca de programas de treinamento pré-montados ao lado do botão atual **+ Novo treino**, sem reconstruir o aplicativo e sem quebrar funcionalidades existentes.

O pacote descreve:
- Integração da nova entrada na área atual de treinos.
- Biblioteca de modalidades e programas.
- Treino em Casa como modalidade própria, com filtros de equipamentos.
- Estrutura de dados sugerida.
- Integração futura de demonstrações 3D realistas e mapa muscular.
- Critérios de aceite e plano de implementação.

## Como usar com Claude Code
1. Extraia este ZIP na raiz do projeto Meu Ritmo ou mantenha a pasta acessível ao Claude Code.
2. Abra o projeto existente no Claude Code.
3. Envie primeiro `prompts/PROMPT_PRINCIPAL_CLAUDE_CODE.md`.
4. Peça para o Claude analisar a arquitetura antes de alterar arquivos.
5. Oriente a implementação em etapas e valide cada etapa antes de prosseguir.

## Regra fundamental
Este pacote é uma especificação funcional, não uma autorização para substituir a stack atual. O Claude Code deve inspecionar o projeto, reutilizar autenticação, banco, rotas, componentes e design system existentes.

## Conteúdo
- `prompts/`: prompt principal e prompt de validação.
- `docs/`: requisitos funcionais, catálogo, UX e critérios de aceite.
- `architecture/`: arquitetura sugerida, estrutura de dados e integração 3D.
- `data/`: exemplos iniciais de modalidades, exercícios e programas em JSON.

## Observação sobre conteúdo de treino
Os programas e prescrições são modelos iniciais ilustrativos e ajustáveis, não prescrição individual. O aplicativo deve permitir personalização, orientar progressão gradual e não apresentar uma divisão como ideal para todas as pessoas. Conteúdo final deve ser revisado por profissional qualificado.
