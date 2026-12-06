// Treinos prontos → Em casa (Calistenia): catalog path, program details, exercise sheet and the guided session
// (timed set, rest, pause/resume, persistence after reload, no extra sets, completes only when all sets are done).
// Run against `npm run build && npx vite preview --port 4173`.
const { chromium } = require('playwright')
const BASE = process.env.BASE_URL || 'http://localhost:4173'
const SHOTS = process.env.SHOTS
const ok = (m) => console.log('✓ ' + m)
const assert = (c, m) => { if (!c) throw new Error(m) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const watch = (p) => {
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    p.on('pageerror', (e) => errors.push(e.message))
  }
  const onboard = async (p) => {
    await p.goto(BASE + '/')
    await p.fill('input', 'Teste')
    await p.getByRole('button', { name: /Entrar/ }).click()
    await p.getByRole('button', { name: 'Treinar agora' }).first().waitFor()
  }

  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
  const p = await ctx.newPage()
  watch(p)
  await p.clock.install()
  await onboard(p)

  // 1) Home tab: only calisthenics, as an ordered path
  await p.goto(BASE + '/treinos/prontos?ambiente=casa')
  await p.getByRole('heading', { name: 'Calistenia em casa' }).waitFor()
  const tab = await p.getByRole('tab', { name: /Em casa/ }).textContent()
  assert(/5/.test(tab), 'home tab should count 5 programs: ' + tab)
  const steps = await p.locator('h3[id^="step-"]').allTextContents()
  assert(steps.join('|') === 'Passo 1: Comece por aqui|Passo 2: Treinos por região|Passo 3: Próximo nível', 'steps: ' + steps.join('|'))
  const cards = await p.locator('#env-panel a[href^="/treinos/prontos/cal-"]').allTextContents()
  assert(cards.join('|') === 'Corpo inteiro|Membros superiores|Pernas e glúteos|Abdominal e core|Força e resistência', 'order: ' + cards.join('|'))
  assert((await p.getByText('Ainda não feito').count()) === 5, 'status on each card')
  assert((await p.locator('#env-panel').getByRole('combobox').count()) === 0 && (await p.locator('#env-panel input[type=search]').count()) === 0, 'no filters on the home tab')
  ok('aba Em casa: 5 programas em 3 passos (Comece por aqui → Por região → Próximo nível), sem filtros')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/c1-home-tab.png', fullPage: true })

  // 2) Program details
  await p.getByRole('link', { name: 'Abdominal e core' }).click()
  await p.getByRole('heading', { name: 'Abdominal e core' }).waitFor()
  await p.getByText('Trabalhar estabilidade e controle do tronco.').first().waitFor()
  await p.getByText('5 exercícios · 13 séries').waitFor()
  await p.getByRole('button', { name: 'Começar treino' }).waitFor()
  await p.getByRole('button', { name: 'Colocar na minha semana' }).waitFor()
  // licensed photo (from the media manifest) or the "em breve" placeholder — never an invented image
  const rows = p.locator('#pday-panel li')
  const photos = await rows.locator('img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src')))
  const placeholders = await rows.locator('[title="Demonstração em breve"]').count()
  assert(photos.length + placeholders === 5 && photos.length >= 3, `photos ${photos.length} + placeholders ${placeholders}`)
  assert(photos.every((src) => /^\/exercise-media\/cal-[a-z-]+\.(webp|jpg)$/.test(src)), 'photo not from the manifest: ' + photos)
  ok(`detalhes: objetivo, 5 exercícios/13 séries, ${photos.length} fotos/animações + ${placeholders} "em breve", Começar treino + Colocar na semana`)

  // 3) Exercise sheet
  await p.getByRole('button', { name: /^Prancha abdominal:/ }).click()
  const sheet = p.getByRole('dialog', { name: 'Prancha abdominal' })
  await sheet.getByText('Objetos que podem ajudar').waitFor()
  await sheet.getByText('Tapete antiderrapante').waitFor()
  await sheet.getByRole('note', { name: 'Cuidados importantes' }).waitFor()
  await sheet.getByRole('heading', { name: 'Mais fácil' }).waitFor()
  if (SHOTS) await sheet.screenshot({ path: SHOTS + '/c2-exercise-sheet.png' })
  await p.keyboard.press('Escape')
  ok('ficha do exercício: objetos (opcionais) com segurança, adaptações e cuidados')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/c3-detail.png', fullPage: true })

  // 4) Guided session
  await p.getByRole('button', { name: 'Começar treino' }).click()
  await p.waitForURL(/\/treinos\/sessao\//)
  const sessionUrl = p.url()
  await p.getByText('Exercício 1 de 5').waitFor()
  await p.getByText(/Série 1 de 3/).waitFor()
  assert(await p.getByRole('button', { name: 'Concluir treino' }).isDisabled(), 'finish must be disabled at start')
  await p.getByText('Faltam 13 séries para concluir o treino').waitFor()
  ok('sessão guiada aberta: exercício 1 de 5, concluir treino bloqueado (faltam 13 séries)')

  // Timed set: countdown completes the set by itself
  await p.getByRole('button', { name: /Iniciar série 1 · 20 s/ }).click()
  await p.getByText('Segure até o fim').waitFor()
  await p.clock.runFor(21_000)
  await p.getByText(/Série 2 de 3/).waitFor()
  await p.getByRole('timer', { name: 'Cronômetro de descanso' }).waitFor()
  ok('série por tempo: contagem de 20 s conclui a série e inicia o descanso')

  // Pause → reload → still paused with progress kept
  await p.getByRole('button', { name: 'Pausar treino' }).click()
  await p.getByText('Pausado', { exact: true }).waitFor()
  await p.getByText('Descanso pausado · Prancha abdominal').waitFor()
  await p.clock.runFor(120_000)
  await p.reload()
  await p.getByText('Pausado', { exact: true }).waitFor()
  await p.getByText('1/13 séries').waitFor()
  assert((await p.getByRole('button', { name: /Concluir série|Iniciar série/ }).count()) === 0, 'no set actions while paused')
  await p.getByRole('button', { name: 'Retomar treino' }).click()
  await p.getByText('Em andamento', { exact: true }).waitFor()
  ok('pausar congela tempo e descanso; recarregar a página mantém pausa e progresso; retomar continua')

  // Complete everything; never more sets than planned
  const clickMain = async () => {
    const ways = [/^Já fiz, marcar série/, /^Concluir série \d+ de \d+/, /^Próximo exercício/]
    for (const w of ways) {
      const btn = p.getByRole('button', { name: w })
      if (await btn.count()) { await btn.first().click(); return true }
    }
    return false
  }
  let guard = 0
  while (!(await p.getByText('Todas as séries concluídas').count()) && guard++ < 40) {
    const title = await p.locator('h2').filter({ hasText: /./ }).first().textContent()
    const before = await p.getByText(/\d+\/13 séries/).textContent()
    await clickMain()
    await p.waitForFunction((b) => !document.body.innerText.includes(b), before).catch(() => {})
    if (/Concluir série 4/.test(await p.content())) throw new Error('offered a set beyond the plan on ' + title)
  }
  await p.getByText('13/13 séries').waitFor()
  ok('todas as 13 séries concluídas sem nunca oferecer série extra')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/c5-all-done.png' })

  await p.getByRole('button', { name: 'Concluir treino' }).click()
  await p.getByRole('dialog', { name: 'Concluir treino' }).getByRole('button', { name: 'Salvar treino' }).click()
  await p.getByText('Treino finalizado').waitFor()
  await p.getByText('13/13').waitFor()
  assert((await p.getByText('Volume').count()) === 0, 'no weight volume for bodyweight')
  ok('treino concluído e salvo: resumo 13/13, sem "volume em kg"')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/c6-summary.png', fullPage: true })

  // Finished session cannot be resumed or completed again
  await p.goto(sessionUrl)
  await p.getByText('Treino finalizado').waitFor()
  await p.goto(BASE + '/treinos/prontos/cal-core-abs')
  await p.getByRole('button', { name: 'Começar treino' }).waitFor()
  await p.goto(BASE + '/treinos/prontos?ambiente=casa')
  await p.getByText(/Feito 1 vez/).waitFor()
  ok('status no card: "Feito 1 vez"; a sessão concluída não volta a ficar em andamento')

  // In-progress banner on the home tab
  await p.goto(BASE + '/treinos/prontos/cal-upper-body')
  await p.getByRole('button', { name: 'Começar treino' }).click()
  await p.getByText('Exercício 1 de 5').waitFor()
  await p.getByRole('button', { name: /Concluir série 1 de 3/ }).click()
  await p.getByRole('link', { name: /Sair/ }).click()
  await p.getByRole('button', { name: /Continuar treino · 1\/15/ }).waitFor()
  await p.goto(BASE + '/treinos/prontos?ambiente=casa')
  await p.getByText('Treino em andamento').waitFor()
  await p.getByText('1 de 15 séries feitas. Seu progresso está salvo.').waitFor()
  // starting another program while one is running is refused
  await p.goto(BASE + '/treinos/prontos/cal-legs-glutes')
  await p.getByRole('button', { name: 'Começar treino' }).click()
  await p.getByText(/Finalize ou descarte a sessão em andamento/).waitFor()
  ok('sair mantém o progresso: "Continuar treino 1/15" e aviso na aba; outro treino não começa por cima')
  await ctx.close()

  // 5) Mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const mp = await m.newPage()
  watch(mp)
  await onboard(mp)
  await mp.goto(BASE + '/treinos/prontos?ambiente=casa')
  await mp.getByRole('heading', { name: 'Calistenia em casa' }).waitFor()
  assert((await mp.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'home tab overflows on mobile')
  if (SHOTS) await mp.screenshot({ path: SHOTS + '/m1-home-tab.png', fullPage: true })
  await mp.goto(BASE + '/treinos/prontos/cal-full-body-beginner')
  await mp.getByRole('button', { name: 'Começar treino' }).click()
  await mp.getByText('Exercício 1 de 6').waitFor()
  await mp.getByRole('button', { name: /Concluir série 1 de 3/ }).click()
  await mp.getByRole('timer', { name: 'Cronômetro de descanso' }).waitFor()
  assert((await mp.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'session overflows on mobile')
  if (SHOTS) await mp.screenshot({ path: SHOTS + '/m2-session.png' })
  ok('celular: aba e sessão sem rolagem lateral')
  await m.close()

  await b.close()
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
  if (errors.length) process.exitCode = 1
})().catch((e) => { console.error('✗', e.message); process.exit(1) })
