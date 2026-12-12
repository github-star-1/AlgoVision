import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { menu } from '../src/extra/menu.ts'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } })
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
    await page.setViewportSize({ width, height: 860 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      '页面溢出 ' + width,
    )
  }
  for (const w of [320, 390, 600, 650, 850, 851, 900, 1024, 1100, 1241, 1280]) await width(w)
  let count = 0
  for (const [id, [group, ...names]] of Object.entries(menu)) {
    if (id.endsWith('0')) await click(id === 'ds0' ? '进阶算法' : '操作系统')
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
      const last = +(await bar.getAttribute('max'))
      if (
        ['红黑树', 'B+ 树', '时间片轮转', '银行家算法', '最大流', 'CLOCK', '编辑距离', 'SCAN'].includes(name)
      ) {
        await bar.fill(String(Math.floor(0.8 * last)))
        await page.waitForTimeout(330)
        await page.screenshot({ path: 'work/check/' + name + '.png', fullPage: true })
      }
      await bar.fill(String(last))
      await page.locator('.explain.done').waitFor()
      await width(390)
      await page.locator('.ex-tools button').first().click()
      assert.equal(await step(), 0)
      await bar.fill(await bar.getAttribute('max'))
      await page.locator('.explain.done').waitFor()
      await width(1280)
      console.log(++count, name)
    }
  }
  await click('页面置换')
  await click('设置输入')
  await page.locator('[name=values]').fill('1 2 3 4 1 2 5 1 2 3 4 5')
  await page.locator('[name=n]').fill('3')
  await click('应用')
  await bar.fill(await bar.getAttribute('max'))
  assert.match(await page.locator('.explain').innerText(), /缺页 9 次/)
  await click('OPT')
  assert.equal(await page.locator('.ex-strip').first().locator('b').count(), 12)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
