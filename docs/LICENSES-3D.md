# Licenças — bibliotecas e recursos 3D

| Item | Uso | Licença |
|---|---|---|
| three.js 0.187 | Renderização 3D | MIT |
| @react-three/fiber 9.8 | Integração React | MIT |
| @react-three/drei 10.7 | OrbitControls, useGLTF, useAnimations, Bounds | MIT |
| Boneco do mapa muscular | Gerado em código (`src/components/three/mannequin.ts`) | Próprio do projeto |
| Fotos de capa dos programas | `src/assets/workouts/` | Licença Pexels (ver `CREDITS.md`) |

**Modelos/animações de exercícios:** nenhum incluído até o momento. Antes de adicionar qualquer arquivo GLB/GLTF, textura ou animação, registre aqui: origem, autor, licença, permissão de uso comercial e de redistribuição dentro do app, e atribuição exigida. Não presuma que um arquivo "gratuito" pode ser usado comercialmente.


## Fotos de execução (Pexels, provisórias)
49 exercícios têm uma foto real de execução do [Pexels](https://www.pexels.com/license/) (uso livre, inclusive comercial, sem atribuição obrigatória; não vender a foto sem alteração nem sugerir que as pessoas da foto endossam o app). A lista completa, com o link de cada foto, está em `docs/media-sources/pexels-photos.csv`; o app mostra "Foto: Pexels · Licença Pexels" em cada uma. Foram escolhidas uma a uma, olhando a foto, para mostrar o exercício certo. Quando a foto difere do exercício (ex.: halteres em vez de garrafas), uma nota explica a diferença. Um vídeo importado depois substitui a foto do mesmo exercício.

## Animações próprias (geradas por código)
Todos os 98 exercícios do catálogo (programas e substituições) têm uma animação curta em loop de um boneco próprio, com os músculos trabalhados em limão (principais) e verde-oliva (secundários). Nada foi copiado de outra biblioteca: o boneco, as poses, a câmera e os equipamentos estão escritos em `scripts/anim/` (Three.js, MIT) e os vídeos são gerados com `npm run media:anim`. Licença: própria. Lista em `docs/media-sources/animacoes-proprias.csv`. Quando o exercício também tem foto do Pexels, a foto fica guardada no campo `photo` do manifesto e aparece abaixo da animação como "Foto real de referência", com o crédito. Ficam como rascunho (`draft`) até revisão profissional, e o app avisa "execução ainda não revisada por profissional".

## Vídeos de execução (biblioteca licenciada)
Nenhum vídeo comprado ainda. Ao comprar, registre aqui:

| Fornecedor | Data | Pedido | Licença | Exercícios | Confirmação de uso em app pago/assinatura |
|---|---|---|---|---|---|
| — | — | — | — | — | — |
