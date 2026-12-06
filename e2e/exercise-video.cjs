// Checks the execution video player. Requires test clips imported for lat_pulldown (vertical) and plank (wide):
// see docs/08-VIDEOS-DE-EXECUCAO.md ("Testar sem comprar").
const { chromium } = require('playwright')
const BASE = process.env.BASE_URL || 'http://localhost:4173'
const SHOTS = process.env.SHOTS
const ok = (m) => console.log('✓ ' + m)
;(async () => {
  const b = await chromium.launch()
  const errors = []
  const run = async (opts, fn) => {
    const ctx = await b.newContext(opts)
    const p = await ctx.newPage()
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(BASE + '/')
    await p.fill('input', 'Teste')
    await p.getByRole('button', { name: /Entrar/ }).click()
    await p.getByRole('button', { name: 'Treinar agora' }).first().waitFor()
    await p.goto(BASE + '/treinos/prontos/gym_general_abc')
    await fn(p)
    await ctx.close()
  }
  const open = async (p, name) => {
    const btn = p.getByRole('button', { name: new RegExp('^' + name + ':') }).first()
    const tabs = p.getByRole('tablist', { name: 'Dia do programa' }).getByRole('tab')
    await tabs.first().waitFor()
    for (let i = 0; i < (await tabs.count()) && !(await btn.isVisible()); i++) { await tabs.nth(i).click(); await p.waitForTimeout(200) }
    await btn.click()
    return p.getByRole('dialog')
  }

  await run({ viewport: { width: 1280, height: 900 } }, async (p) => {
    const d = await open(p, 'Puxada frontal')
    const v = d.locator('video')
    await v.waitFor()
    await p.waitForFunction(() => { const v = document.querySelector('dialog video, [role=dialog] video'); return v && v.readyState >= 2 && !v.paused })
    ok('vídeo vertical carrega e toca sozinho, sem som')
    if (!(await v.evaluate((v) => v.muted && v.loop))) throw new Error('video should be muted+loop')
    await d.getByText('Trabalha principalmente').waitFor()
    ok('músculos ao lado do vídeo')
    if (await d.getByRole('button', { name: /mapa muscular 3D/i }).count()) throw new Error('3D doll should be hidden when video exists')
    ok('boneco 3D escondido quando há vídeo')
    await d.getByRole('button', { name: 'Pausar' }).click()
    if (!(await v.evaluate((v) => v.paused))) throw new Error('pause failed')
    await d.getByRole('button', { name: '0,5×' }).click()
    if ((await v.evaluate((v) => v.playbackRate)) !== 0.5) throw new Error('speed failed')
    await d.getByRole('button', { name: 'Reproduzir' }).click()
    await p.waitForFunction(() => !document.querySelector('[role=dialog] video').paused)
    await d.getByRole('button', { name: 'Reiniciar' }).click()
    ok('pausar, câmera lenta 0,5×, reproduzir, reiniciar')
    await d.getByText(/Teste técnico/).waitFor()
    ok('crédito e licença visíveis')
    if (SHOTS) await d.screenshot({ path: SHOTS + '/video-desktop.png' })
    await p.keyboard.press('Escape')
    const d2 = await open(p, 'Mesa flexora')
    await d2.locator('video').waitFor()
    await d2.getByText(/animação própria.*ainda não revisada por profissional/).waitFor()
    ok('animação própria (Mesa flexora): vídeo em loop com aviso de não revisada')
  })

  await run({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (p) => {
    const d = await open(p, 'Puxada frontal')
    await p.waitForFunction(() => document.querySelector('[role=dialog] video')?.readyState >= 2)
    const box = await d.locator('video').boundingBox()
    const sw = await p.evaluate(() => document.documentElement.scrollWidth)
    if (sw > 390 || box.width > 360 || box.height > 844 * 0.6) throw new Error('mobile overflow ' + sw + ' ' + box.width)
    ok(`celular: vídeo ${Math.round(box.width)}×${Math.round(box.height)} sem rolagem lateral`)
    await p.waitForTimeout(500)
    if (SHOTS) await p.screenshot({ path: SHOTS + '/video-mobile.png' })
  })

  await run({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }, async (p) => {
    const d = await open(p, 'Puxada frontal')
    await p.waitForFunction(() => document.querySelector('[role=dialog] video')?.readyState >= 2)
    await p.waitForTimeout(400)
    if (!(await d.locator('video').evaluate((v) => v.paused))) throw new Error('should start paused with reduced motion')
    await d.getByRole('button', { name: 'Reproduzir' }).waitFor()
    ok('movimento reduzido: começa pausado')
  })

  await run({ viewport: { width: 1280, height: 900 } }, async (p) => {
    // Day B or C holds plank? open whichever shows it
    const d = await open(p, 'Prancha')
    await p.waitForFunction(() => document.querySelector('[role=dialog] video')?.readyState >= 2)
    const box = await d.locator('video').boundingBox()
    if (box.width < box.height) throw new Error('wide video should be landscape')
    ok('vídeo horizontal também funciona')
  })

  await b.close()
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
  if (errors.length) process.exitCode = 1
})().catch((e) => { console.error('✗', e.message); process.exit(1) })
