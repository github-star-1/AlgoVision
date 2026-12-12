import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { topics } from '../src/extra/ai.ts'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (err) => {
    console.log(err)
    errors.push(err.message)
  })
  await page.route(/^https?:/, (r) => r.abort())
  await page.goto(new URL('../dist/index.html', import.meta.url).href)
  await mkdir('work/check', { recursive: true })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const bar = page.locator('#progress')
  const step = async () => +(await bar.inputValue())
  const width = async (width) => {
    await page.setViewportSize({ width, height: 850 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      '页面溢出 ' + width,
    )
  }
  await click('人工智能')
  for (const w of [320, 390, 600, 601, 850, 851, 900, 1024, 1100, 1241, 1381, 1280]) await width(w)
  for (const [group, ...names] of Object.values(topics)) {
    await click(group)
    for (const name of names) {
      await click(name)
      assert.equal(await step(), 0)
      await click('下一步')
      assert.equal(await step(), 1)
      await click('上一步')
      assert.equal(await step(), 0)
      await click('播放')
      await click('暂停')
      await click('重置')
      assert.equal(await step(), 0)
      await bar.fill(String(Math.floor(0.75 * Number(await bar.getAttribute('max')))))
      if (['K-Means', '自注意力', '卷积', 'α-β 剪枝'].includes(name)) {
        await page.waitForTimeout(400)
        await page.screenshot({ path: 'work/check/' + name + '.png', fullPage: true })
      }
      await bar.fill(await bar.getAttribute('max'))
      await page.locator('.explain.done').waitFor()
      console.log(name, await page.locator('.explain').innerText())
      await width(390)
      await click('切换示例')
      assert.equal(await step(), 0)
      const select = page.locator('.ai-options select')
      if (await select.count()) await select.selectOption({ index: 0 })
      await bar.fill(await bar.getAttribute('max'))
      await page.locator('.explain.done').waitFor()
      await width(1280)
      await click('切换示例')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
