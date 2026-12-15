const { chromium, devices } = require('playwright')
const SHOTS = process.argv[2] || 'test-results'
require('fs').mkdirSync(SHOTS, { recursive: true })
const BASE = process.env.E2E_BASE_URL || 'http://localhost:4173'
const PAGES = ['/', '/rotina', '/treinos', '/tarefas', '/progresso', '/metas', '/perfil']
;(async () => {
  const browser = await chromium.launch()
  const errors = []
  for (const [label, opts] of [
    ['mobile', { ...devices['iPhone 13'] }],
    ['tablet', { viewport: { width: 820, height: 1180 } }],
    ['desktop', { viewport: { width: 1280, height: 860 } }],
  ]) {
    const ctx = await browser.newContext(opts)
    const page = await ctx.newPage()
    page.on('console', (m) => m.type() === 'error' && errors.push(`${label}: ${m.text()}`))
    page.on('pageerror', (e) => errors.push(`${label} PAGEERROR ${e.message}`))
    await page.goto(BASE)
    await page.getByLabel('Como podemos te chamar?').fill('Rafael Costa')
    await page.getByText('Explorar com exemplos').click()
    await page.getByRole('button', { name: 'Entrar no Meu Ritmo' }).click()
    await page.getByText('Modo demonstração').waitFor()
    for (const path of PAGES) {
      await page.goto(BASE + path)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(400)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (overflow > 0) errors.push(`${label} ${path}: horizontal overflow ${overflow}px`)
      if (label !== 'desktop' || ['/', '/rotina', '/treinos', '/metas'].includes(path))
        await page.screenshot({ path: `${SHOTS}/${label}${path.replace(/\//g, '_') || '_home'}.png`, fullPage: label !== 'mobile' })
    }
    // mobile: open workout + session screen, check "Mais" drawer
    if (label === 'mobile') {
      await page.goto(BASE + '/')
      await page.getByRole('button', { name: 'Mais' }).click()
      await page.getByRole('dialog', { name: 'Mais seções' }).waitFor()
      await page.screenshot({ path: `${SHOTS}/mobile_more.png` })
      await page.getByRole('link', { name: 'Metas', exact: true }).click()
      await page.getByRole('heading', { name: 'Metas', level: 1 }).waitFor()
      await page.goto(BASE + '/treinos')
      await page.getByRole('button', { name: 'Iniciar' }).first().click()
      await page.getByRole('button', { name: 'Finalizar treino' }).waitFor()
      await page.getByRole('button', { name: /^Concluir .*série 1$/ }).first().click()
      await page.waitForTimeout(400)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (overflow > 0) errors.push(`mobile session: overflow ${overflow}`)
      await page.screenshot({ path: `${SHOTS}/mobile_session.png` })
      await page.goto(BASE + '/tarefas')
      await page.getByRole('button', { name: 'Nova tarefa' }).click()
      await page.screenshot({ path: `${SHOTS}/mobile_task_modal.png` })
    }
    if (label === 'desktop') {
      await page.goto(BASE + '/perfil')
      await page.getByText('Claro', { exact: true }).click()
      await page.goto(BASE + '/')
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${SHOTS}/desktop_light.png` })
      await page.goto(BASE + '/progresso')
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${SHOTS}/desktop_light_progress.png`, fullPage: true })
      await page.goto(BASE + '/perfil')
      await page.getByText('Escuro', { exact: true }).click()
      await page.goto(BASE + '/progresso')
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${SHOTS}/desktop_progresso.png`, fullPage: true })
      // remove demo
      await page.getByRole('button', { name: 'Remover exemplos' }).click()
      await page.getByRole('alertdialog').getByRole('button', { name: 'Remover exemplos' }).click()
      await page.getByText('Dados de demonstração removidos').waitFor()
      if (await page.getByText('Modo demonstração').count()) errors.push('demo banner still visible')
      await page.goto(BASE + '/progresso')
      await page.getByText('Você ainda não tem registros neste período').first().waitFor()
      console.log('✓ demo removal → empty progress state')
    }
    await ctx.close()
    console.log('✓', label)
  }
  console.log('ISSUES:', errors.length ? errors : 'none')
  await browser.close()
})().catch((e) => {
  console.error('FAILED:', e.message)
  process.exit(1)
})
