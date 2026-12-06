// Execution videos in "Calistenia em casa": thumbnails on the program page, full player in the exercise sheet,
// looping clip inside the guided session. Requires test clips for cal-squat-basic (vertical) and cal-plank (wide):
// see docs/08-VIDEOS-DE-EXECUCAO.md ("Testar sem comprar").
const { chromium } = require('playwright')
const BASE = process.env.BASE_URL || 'http://localhost:4173'
const SHOTS = process.env.SHOTS
const ok = (m) => console.log('✓ ' + m)
const assert = (c, m) => { if (!c) throw new Error(m) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const open = async (opts) => {
    const ctx = await b.newContext(opts)
    const p = await ctx.newPage()
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(BASE + '/')
    await p.fill('input', 'Teste')
    await p.getByRole('button', { name: /Entrar/ }).click()
    await p.getByRole('button', { name: 'Treinar agora' }).first().waitFor()
    return { ctx, p }
  }

  {
    const { ctx, p } = await open({ viewport: { width: 1280, height: 900 } })
    await p.goto(BASE + '/treinos/prontos/cal-full-body-beginner')
    await p.getByRole('heading', { name: 'Corpo inteiro' }).waitFor()
    // thumbnail: the real photo when there is one, otherwise the clip's poster; every row has one
    const thumbs = await p.locator('#pday-panel li img[src*="/exercise-media/"]').count()
    assert(thumbs === 6, 'each exercise with a thumbnail: ' + thumbs)
    assert((await p.locator('#pday-panel [title="Demonstração em breve"]').count()) === 0, 'placeholder left')
    ok(`lista do treino: miniatura nos ${thumbs} exercícios (foto real ou capa da animação)`)

    await p.getByRole('button', { name: /^Agachamento livre:/ }).click()
    const sheet = p.getByRole('dialog', { name: 'Agachamento livre' })
    await sheet.locator('video').waitFor()
    await sheet.getByRole('button', { name: '0,5×' }).click()
    ok('ficha do exercício de calistenia: vídeo com câmera lenta')
    await p.keyboard.press('Escape')

    await p.getByRole('button', { name: 'Começar treino' }).click()
    await p.getByText('Exercício 1 de 6').waitFor()
    const clip = p.locator('video[aria-label="Execução de Agachamento livre"]')
    await clip.waitFor()
    await p.waitForFunction(() => { const v = document.querySelector('video[aria-label="Execução de Agachamento livre"]'); return v && v.readyState >= 2 && !v.paused })
    assert(await clip.evaluate((v) => v.muted && v.loop), 'clip should be muted and loop')
    await p.getByRole('button', { name: 'Pausar vídeo de Agachamento livre' }).click()
    assert(await clip.evaluate((v) => v.paused), 'pause clip')
    await p.getByRole('button', { name: 'Reproduzir vídeo de Agachamento livre' }).click()
    ok('sessão guiada: vídeo em loop, sem som, ao lado da série; toque pausa e retoma')
    if (SHOTS) await p.screenshot({ path: SHOTS + '/hm1-session-desktop.png' })

    // the next exercise has our own code-generated animation (draft) in the same place
    await p.getByRole('button', { name: /Flexão na parede/ }).click()
    await p.locator('video[aria-label="Execução de Flexão na parede"]').waitFor()
    ok('próximo exercício (Flexão na parede): animação própria no mesmo lugar')
    await ctx.close()
  }

  {
    const { ctx, p } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await p.goto(BASE + '/treinos/prontos/cal-full-body-beginner')
    await p.getByRole('button', { name: 'Começar treino' }).click()
    await p.getByText('Exercício 1 de 6').waitFor()
    await p.locator('main video').waitFor()
    assert((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'overflow on mobile')
    const btn = p.getByRole('button', { name: /Concluir série 1 de 3/ })
    await btn.scrollIntoViewIfNeeded()
    await btn.click()
    await p.getByRole('timer', { name: 'Cronômetro de descanso' }).waitFor()
    await p.evaluate(() => window.scrollTo(0, 0))
    await p.waitForTimeout(400)
    // without scrolling, the clip and the next-set button are both on screen (above the bottom bar)
    const clipBox = await p.locator('main video').boundingBox()
    const nextBox = await p.getByRole('button', { name: /Concluir série 2 de 3/ }).boundingBox()
    assert(clipBox.y >= 0 && nextBox.y + nextBox.height <= 844 - 64, `clip ${clipBox.y} / button bottom ${nextBox.y + nextBox.height}`)
    if (SHOTS) await p.screenshot({ path: SHOTS + '/hm2-session-mobile.png' })
    ok('celular: vídeo e botão da próxima série visíveis juntos, sem rolagem lateral')
    await ctx.close()
  }

  {
    const { ctx, p } = await open({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    await p.goto(BASE + '/treinos/prontos/cal-full-body-beginner')
    await p.getByRole('button', { name: 'Começar treino' }).click()
    await p.getByRole('button', { name: 'Reproduzir vídeo de Agachamento livre' }).waitFor()
    assert(await p.locator('main video').evaluate((v) => v.paused), 'reduced motion should start paused')
    ok('movimento reduzido: o vídeo da sessão começa pausado')
    await ctx.close()
  }

  await b.close()
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
  if (errors.length) process.exitCode = 1
})().catch((e) => { console.error('✗', e.message); process.exit(1) })
