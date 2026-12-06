# 08 — Vídeos de execução (biblioteca licenciada)

Objetivo: na ficha de cada exercício, a pessoa vê um vídeo curto de um humano 3D realista fazendo o movimento, com os músculos trabalhados em destaque, e só imita. O vídeo fica em loop, sem som, com pausar, câmera lenta (0,5× e 0,75×) e reiniciar.

Não usamos vídeos copiados do Pinterest, Instagram ou de outros apps: eles têm dono. Os arquivos vêm de uma biblioteca comprada com licença comercial.

## Como funciona no app
| Parte | Arquivo |
|---|---|
| Player (loop, pausar, velocidade, reiniciar, movimento reduzido) | `src/components/media/ExerciseVideo.tsx` |
| Lista de vídeos por exercício (gerada, não editar à mão) | `src/catalog/exercise-media.json` → `src/catalog/exerciseMedia.ts` |
| Arquivos de vídeo | `public/exercise-media/<exerciseId>.mp4` + `.jpg` (capa) |
| Ficha do exercício | `src/features/ready/ExerciseSheet.tsx` |
| Vídeo em loop na sessão guiada (Calistenia em casa) | `src/components/media/ExerciseClip.tsx` |

- Com vídeo: o vídeo abre no topo da ficha, com os músculos ao lado (no celular, abaixo). O boneco 3D estilizado some.
- Sem vídeo: aviso "Vídeo de execução indisponível" e o mapa muscular 3D continua disponível.
- Abaixo do vídeo aparecem o fornecedor e a licença, e o aviso "execução ainda não revisada por profissional" enquanto o vídeo for rascunho.
- Com "reduzir movimento" ativado no sistema, o vídeo começa pausado.

## Animações próprias (sem comprar)
Todos os 98 exercícios do catálogo (programas e substituições) usam uma animação nossa, gerada por código. Na ficha, ela ocupa o lugar do mapa 3D; o mapa abre pelo botão "Ver mapa muscular 3D". Se o exercício já tinha foto, a importação guarda a foto no campo `photo` e o app a mostra abaixo como "Foto real de referência".

```bash
npm run media:anim -- --preview leg_curl   # 6 quadros em media-inbox/anim/preview-leg_curl.png, para conferir a pose
npm run media:anim                          # todos os vídeos MP4 + mapping.csv em media-inbox/anim/
npm run media:import -- media-inbox/anim
```

Os exercícios são descritos em `scripts/anim/exercises.js` (base), `exercises-more.js` (os que tinham foto) e `exercises-extra.js` (substituições e mobilidade), com ajudantes de pose em `scripts/anim/poses.js` (posições-chave do quadril, tronco, mãos e pés, câmera e equipamento). O boneco (`scripts/anim/rig.js`) resolve braços e pernas com cinemática inversa, para os pés ficarem no chão e as mãos na barra. A cena fica em `scripts/anim/scene.js`. Para criar um exercício novo, copie um parecido, ajuste as poses, confira a prévia e gere. Um vídeo comprado depois substitui a animação do mesmo exercício (importe por cima).

## Qual biblioteca comprar
Os preços abaixo foram conferidos em 22/11/2026; confirme no site antes de comprar.

| Fornecedor | Estilo | Preço | Observação |
|---|---|---|---|
| **Gymvisual** (gymvisual.com) | Humano 3D realista com músculos destacados (o estilo do exemplo do Pinterest) | Vídeo: US$ 10 (1 a 4 itens) ou US$ 6 cada (5 ou mais). GIF: US$ 0,90 cada (10 ou mais) | Compra por exercício. Licença N-CRFL: perpétua, paga uma vez, proíbe revenda dos arquivos, redistribuição e uso com IA; confirme por escrito o uso dentro do app. ~80 vídeos ≈ US$ 480; em GIF ≈ US$ 72 |
| **ExerciseDB.io** | GIFs animados 3D | Starter US$ 199 / Pro US$ 599, pagamento único | 1.394 exercícios, licença comercial e arquivos hospedados por você. Pro tem visual em HD |

Recomendação: **Gymvisual em vídeo** para os exercícios mais usados (topo da lista), porque é o visual que você quer e o MP4 fica bem menor que o GIF. Se o orçamento for curto, ExerciseDB.io Starter cobre todos de uma vez.

Antes de pagar, confirme por escrito com o fornecedor que a licença cobre: app pago ou com assinatura, arquivos dentro do app (Android/iOS) e na web, e uso sem marca d'água.

## Passo a passo
1. **Veja o que comprar:** `npm run media:checklist` gera `docs/exercise-media-checklist.csv`. Os 18 exercícios da aba Em casa (ids `cal-...`) vêm primeiro. Depois vêm os da academia, em ordem de quantos programas usam cada um. Cada linha traz o termo de busca em inglês, a página já encontrada e observações (`scripts/media-purchase-notes.json`). A lista de compra da calistenia está em `docs/09-CALISTENIA-EM-CASA.md`.
2. **Compre e baixe** os arquivos (MP4, WebM, MOV ou GIF) para uma pasta `media-inbox/` na raiz do projeto. Essa pasta não vai para o Git.
3. **Crie `media-inbox/mapping.csv`:**
   ```csv
   exerciseId,file,provider,license,providerRef,reviewed
   lat_pulldown,Lat-pulldown-wide-grip.mp4,Gymvisual,Gymvisual Commercial Royalty-Free,https://gymvisual.com/...,
   plank,Front-plank.gif,Gymvisual,Gymvisual Commercial Royalty-Free,,
   ```
   - `exerciseId`: primeira coluna do checklist.
   - `reviewed`: preencha `sim` só depois que um profissional de educação física conferir a execução.
4. **Importe:** `npm run media:import`. Com o ffmpeg instalado, GIFs viram MP4 (bem menores), cada vídeo é reduzido para no máximo 720 px de altura e ganha uma capa. O script recusa exercícios que não existem e arquivos faltando.
5. **Confira:** `npm test`, `npm run media:checklist` (mostra quantos faltam) e abra a ficha no app.
6. **Celular:** `npm run cap:sync`. Os vídeos vão dentro do app (cerca de 100 a 500 KB cada).
7. Registre a compra (fornecedor, data, nº do pedido e licença) em `docs/LICENSES-3D.md`.

## Testar sem comprar
Gere clipes técnicos (barras de cor, não são exercícios), importe, rode o teste e depois volte às fotos reais. Antes, guarde uma cópia das fotos (`public/exercise-media` e o manifesto):

```bash
mkdir -p /tmp/bk && cp -r public/exercise-media src/catalog/exercise-media.json /tmp/bk/
mkdir -p /tmp/mt && ffmpeg -v error -f lavfi -i "testsrc=size=360x640:rate=15:duration=3" /tmp/mt/clip.gif && ffmpeg -v error -f lavfi -i "testsrc2=size=1280x720:rate=30:duration=2" /tmp/mt/wide.mp4
printf 'exerciseId,file,provider,license\nlat_pulldown,clip.gif,Teste técnico,Sem licença (fixture)\nplank,wide.mp4,Teste técnico,Sem licença (fixture)\n' > /tmp/mt/mapping.csv
npm run media:import -- /tmp/mt && npm run build && npx vite preview --port 4173 &
node e2e/exercise-video.cjs
# Calistenia: troque o mapping por cal-squat-basic,clip.gif,... e cal-plank,wide.mp4,... e rode node e2e/home-media.cjs
rm -rf public/exercise-media && cp -r /tmp/bk/exercise-media public/ && cp /tmp/bk/exercise-media.json src/catalog/
```
Sem a cópia, dá para refazer as fotos com `npm run media:import -- <pasta>` usando `docs/media-sources/pexels-photos.csv` e as fotos baixadas do Pexels (o link de cada uma está no CSV).

## Limitações
- A prévia publicada como página do Claude é um arquivo único e não carrega os vídeos de `public/`. No site normal (`npm run build`) e no app Android/iOS, os vídeos funcionam.
- Se a biblioteca crescer muito (centenas de vídeos), vale servir os arquivos por um CDN em vez de colocar tudo dentro do app.
