import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({channel:'msedge'})
try{
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.setDefaultTimeout(4000)
const errors=[]
page.on('pageerror',err=>{console.log(err);errors.push(err.message)})
await page.route(/^https?:/,route=>route.abort())
await page.goto(new URL('../dist/index.html',import.meta.url).href)
const button=name=>page.getByRole('button',{name,exact:true})
const click=name=>button(name).click()
const bar=page.locator('#progress')
const step=async()=>+(await bar.inputValue())
const groups={'查找算法':['顺序查找','二分查找'],'数据结构':['栈','队列','单链表','二叉搜索树','AVL 树'],'图算法':['BFS','DFS','Dijkstra','A*','Prim','Kruskal'],'动态规划':['0/1 背包','最长公共子序列','斐波那契数列'],'回溯算法':['八皇后','数独','迷宫回溯']}
await mkdir('work/check',{recursive:true})
let n=0
for(const [section,names] of Object.entries(groups)){
 await click(section)
 for(const name of names){
  n++
  await click(name)
  assert.equal(await step(),0)
  await click('下一步')
  assert.equal(await step(),1)
  await click('上一步')
  assert.equal(await step(),0)
  await click('播放')
  await click('暂停')
  await click('重置')
  assert.equal(await step(),0)
  const last=+(await bar.getAttribute('max'))
  await bar.fill(String(Math.floor(last*.68)))
  await page.mouse.click(5,180)
  await page.waitForTimeout(225); const snap=async s=>page.screenshot({path:'work/check/'+n+s+'.png',fullPage:true})
  if([2,3,5,7,8,12,14,15,17,18,19].includes(n))await snap('')
  await bar.fill(String(last))
  await page.locator('.explain.done').waitFor()
  console.log(name, last,await page.locator('.explain').innerText())
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'窄屏溢出 '+name)
  if([5,8,14,17].includes(n))await snap('m')
  await page.setViewportSize({width:1280,height:800})
 }
}
await click('图算法')
await click('BFS')
await click('同图对比')
assert.equal(await page.locator('tbody tr').count(),4)
await click('关闭')
await click('清空')
await click('随机迷宫')
await click('数据结构')
await click('栈')
await click('入栈')
await page.locator('.explain.done').waitFor()
assert.match(await page.locator('.explain').innerText(),/42/)
await click('回溯算法')
await click('八皇后')
await page.locator('.pz-size select').selectOption('3')
await bar.fill(await bar.getAttribute('max'))
assert.match(await page.locator('.explain').innerText(),/无解|没有|不存在/)
assert.deepEqual(errors,[])
console.log('19 demos OK')
}finally{await browser.close()}
