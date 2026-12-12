import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { names, trace } from '../src/extra/transformer.ts'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(/^https?:/, (r) => r.abort())
  await page.goto(new URL('../dist/index.html', import.meta.url).href)
  await mkdir('work/check', { recursive: true })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const bar = page.locator('#progress')
  await click('人工智能')
  await click('Transformer')
  for (const [i, name] of names.entries()) {
    await click(name)
    const opt = [0, 0, 1, 2][i],
      l = trace(i, 0, opt)
    assert.equal(+(await bar.getAttribute('max')), l.frames.length - 1)
    await click('下一步')
    await click('上一步')
    assert.equal(await bar.inputValue(), '0')
    await click('播放')
    await page.waitForTimeout(1050)
    await click('暂停')
    assert.ok(+(await bar.inputValue()) > 0)
    await click('重置')
    assert.equal(await bar.inputValue(), '0')
    const step = l.frames.findIndex((f) =>
      i === 0
        ? f.row === 3
        : i === 1
          ? f.row === 2
          : i === 2
            ? f.chosen === 2
            : f.stage === 8 && f.tokens.length === 3,
    )
    await bar.fill(String(step))
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'work/check/tf' + i + '.png', fullPage: true })
    await bar.fill(String(l.frames.length - 1))
    await page.locator('.explain.done').waitFor()
    if (i >= 2) assert.match(await page.locator('.explain').innerText(), /I like machine learning/)
    await page.setViewportSize({ width: 390, height: 844 })
    const selects = page.locator('.tf-tools select')
    await selects.first().selectOption('1')
    assert.equal(await bar.inputValue(), '0')
    await selects.last().selectOption({ index: opt ? 0 : 1 })
    await bar.fill(await bar.getAttribute('max'))
    await page.locator('.explain.done').waitFor()
    if (i >= 2) assert.match(await page.locator('.explain').innerText(), /I like to learn algorithms/)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name)
    await selects.first().selectOption('0')
    await page.setViewportSize({ width: 1280, height: 850 })
    console.log(name, l.frames.length, 'OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
