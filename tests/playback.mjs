// npm run test:ui。直接从 file:// 打开成品，不启动开发服务器。
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
try {
  const page = await browser.newPage({ viewport: {width: 1280, height: 720}, reducedMotion: 'no-preference' })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  // HTTP 资源全部禁用，离线交付物应可独立运行。
  await page.route(/^https?:/, route => route.abort())
  await page.goto(new URL('../dist/index.html', import.meta.url).href)
  const click = name => page.getByRole('button', {name, exact: true}).click()
  const progress = page.locator('#progress')
  const index = async () => Number(await progress.inputValue())
  const values = (side = 0) => page.locator('.stage').nth(side).locator('.column')
    .evaluateAll(elements => elements.sort((a,b) => a.dataset.index - b.dataset.index).map(e => +e.dataset.value))

  await progress.waitFor()
  const original = await values()
  await click('下一步')
  assert.match(await page.locator('.code-row.current').textContent(), /if a/)
  // 确保两个元素均沿水平方向运动，不能只检查最后的数值是否正确。
  const pair = page.locator('.column').filter({hasText:new RegExp('^(' + original.slice(0,2).join('|') + ')$')})
  const positions = await pair.evaluateAll(es => es.map(el => el.getBoundingClientRect().x))
  await page.locator('.speed select').selectOption('0.5')
  await click('下一步')
  const inTransit = await pair.evaluateAll(es => es.map(el => {
    const motion = el.getAnimations().find(a => a.transitionProperty === 'transform')
    if (!motion) return null
    motion.pause()
    motion.currentTime = motion.effect.getTiming().duration / 2
    const x = el.getBoundingClientRect().x
    motion.finish()
    return x
  }))
  assert.equal(inTransit.length, 2)
  assert.ok(inTransit.every(x => x > Math.min(...positions) && x < Math.max(...positions)), '两根柱子都应经过中间位置')
  const swapped = await values()
  assert.deepEqual(swapped.slice(0,2), original.slice(0,2).reverse())
  await click('上一步')
  assert.deepEqual(await values(), original)
  await click('下一步')
  assert.deepEqual(await values(), swapped)
  await click('播放')
  await click('暂停')
  const paused = await index()
  await page.waitForTimeout(1500)
  assert.equal(await index(), paused)
  await click('重置')
  await click('重置')
  assert.equal(await index(), 0)
  assert.deepEqual(await values(), original)
  console.log('双柱交换、同步伪代码、回退与重放、暂停、重复重置通过')

  await click('自定义数据')
  await page.locator('#numbers').fill('1.5,500')
  await click('应用数据')
  await page.locator('dialog .error').waitFor()
  await page.locator('#numbers').fill('6，-9, 3 3,0')
  await click('应用数据')
  await page.locator('.speed select').selectOption('8')
  const input = [6,-9,3,3,0]
  const result = [...input].sort((a,b) => a-b)
  for (const name of ['冒泡排序','选择排序','插入排序','快速排序','归并排序','堆排序']) {
    await click(name)
    assert.equal(await index(), 0)
    assert.deepEqual(await values(), input)
    await click('播放')
    await page.locator('.done').waitFor()
    assert.equal(await index(), Number(await progress.getAttribute('max')))
    assert.deepEqual(await values(), result)
    assert.equal(await page.locator('.column.green').count(), input.length)
    await click('重新播放')
    await click('重置')
    console.log(name, '实际播放、排序结果与重新播放通过')
  }

  await click('算法对比')
  await page.locator('.choose-sort select').nth(0).selectOption('bubble')
  await page.locator('.choose-sort select').nth(1).selectOption('quick')
  await click('播放')
  await page.waitForFunction(() => document.querySelectorAll('.done').length === 2)
  assert.deepEqual(await values(), result)
  assert.deepEqual(await values(1), result)
  await progress.fill('2')
  assert.equal(await index(), 2)
  await click('交换左右算法')
  assert.equal(await page.locator('.choose-sort select').first().inputValue(), 'quick')
  await click('随机生成')
  assert.deepEqual(await values(), await values(1))
  await click('排序演示')
  await click('切换深色模式')
  await click('自定义数据')
  await page.locator('#size').fill('24')
  await click('应用数据')
  await page.setViewportSize({width:390,height:844})
  const within = await page.locator('.bar').evaluateAll(elements => elements.every(el => {
    const r = el.getBoundingClientRect()
    return r.left >= 0 && r.right <= innerWidth && r.height > 0
  }))
  assert.equal((await values()).length,24)
  assert.ok(within,'手机上应能同时看到全部元素')
  assert.deepEqual(errors,[])
  console.log('算法对比、进度跳转、数据校验、手机布局通过')
} finally {
  await browser.close()
}
