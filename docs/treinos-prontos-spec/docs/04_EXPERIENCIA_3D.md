# 04 — Integração futura de exercícios 3D realistas

A demonstração 3D é uma camada compartilhada da biblioteca de exercícios. Não criar um motor 3D diferente para cada modalidade.

## Objetivo visual
- Personagem humano realista, com anatomia e proporções naturais.
- Visualização frontal, posterior e lateral quando disponível.
- Demonstração de movimentos com execução biomecânica revisada.
- Mapa muscular com regiões primárias e secundárias destacadas.
- Identidade Meu Ritmo: verde-limão `#B6FF18`, verde `#7ED321`, fundo `#0A0F0A`, superfície `#1B1F1A`, texto `#F5F5F0`, tipografia Roboto (respeitar tokens atuais do app).

## Arquitetura sugerida
- Three.js.
- React Three Fiber.
- Drei.
- Modelos GLB/GLTF.
- Skeletal animation.
- Blender para preparação/otimização dos modelos.
- Draco ou Meshopt quando compatível e benéfico.

Instalar dependências somente após verificar framework, versões e compatibilidade do projeto:
```bash
npm install three @types/three @react-three/fiber @react-three/drei
```

## Separar dois modelos
### Modelo anatômico
- Músculos ou regiões identificáveis.
- Seleção de grupos musculares.
- Destaque de primários e secundários.
- Câmera e rotação.

### Personagem de exercícios
- Rig humano.
- Animações específicas de cada exercício.
- Equipamentos quando necessários.
- Modelo otimizado para carregamento web.

Não usar automaticamente um modelo anatômico pesado para animações de exercícios.

## Controles do visualizador
- Play/pause.
- Reiniciar.
- Velocidade de reprodução (se útil).
- Rotação e zoom.
- Câmera frontal/lateral/posterior.
- Fallback de imagem e instruções.

## Associação muscular
Exemplos de grupos:
- Peitoral.
- Deltoides.
- Bíceps.
- Tríceps.
- Trapézio.
- Latíssimo do dorso.
- Abdômen.
- Oblíquos.
- Quadríceps.
- Posteriores de coxa.
- Glúteos.
- Panturrilhas.

O destaque visual indica associação didática, não medição de ativação muscular.

## Dados dos recursos 3D
Cada exercício deve apontar para um recurso opcional:
- `modelUrl`
- `clipName`
- `rigId`
- `thumbnailUrl`
- `availability`

Se não houver animação validada, mostrar imagem estática e instruções. Nunca fingir que há animação disponível.

## Licenciamento
Antes de incluir qualquer modelo, textura ou animação, verificar licença, atribuição, uso comercial e redistribuição. Não presumir que um arquivo gratuito pode ser usado comercialmente.
