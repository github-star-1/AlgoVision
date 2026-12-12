export type Mode='knapsack'|'fib'|'lcs'
export const programs={
  knapsack:['D[0,:] = D[:,0] = 0','for i in 1..n:','  for j in 1..capacity:','    best = D[i-1,j]','    if j >= w[i]:','      take = v[i]+D[i-1,j-w[i]]','      best = max(best,take)','    D[i,j] = best','trace_back_items(D)','return D[n,capacity]'],
  lcs:['D[0,:] = D[:,0] = 0','for i in 1..m:','  for j in 1..n:','    if X[i-1] == Y[j-1]:','      D[i,j] = D[i-1,j-1]+1','    else:','      D[i,j] = max(D[i-1,j],','                   D[i,j-1])','trace_back_chars(D)','return D[m,n]'],
  fib:['F[0] = 0','F[1] = 1','for i in 2..n:','  F[i] = F[i-1] + F[i-2]','return F[n]']
}
export const example={cap:7,weights:[2,3,4,5],prices:[3,4,6,7],x:'ABCBDAB',y:'BDCABA',n:9}
export function compute(id:Mode, settings=example) {
  const {cap,weights,prices,n}=settings
  const x=[...settings.x],y=[...settings.y]
  const bag=id==='knapsack', fib=id==='fib'
  const rows=fib?0:bag?weights.length:x.length
  const cols=fib?n:bag?cap:y.length
  const width=cols+1, end=(rows+1)*width-1
  const table=Array<number>(end+1).fill(-1)
  const path:number[]=[]
  let solution=''
  function frame(line:number,tag:string,message:string,at=-1,refs:number[]=[]){
    return {line,tag,message,at,refs,table:[...table],path:[...path],solution}
  }
  const frames=[frame(0,'准备',fib?'从第 0 项和第 1 项开始，逐步累加':bag?'行表示前几件物品，列表示可用容量。每件物品只能选一次':'行和列分别表示两个字符串的前缀，空前缀用 ∅ 表示')]
  table[0]=0
  if(fib) {
    frames.push(frame(1,'起点','第 0 项为 0',0))
    if(n>0){table[1]=1;frames.push(frame(2,'起点','第 1 项为 1',1))}
    for(let i=2;i<=n;i++){
      table[i]=table[i-2]+table[i-1]
      frames.push(frame(4,'累加',`F(${i}) = ${table[i-1]} + ${table[i-2]} = ${table[i]}`,i,[i-2,i-1]))
    }
    frames.push(frame(5,'完成',`F(${n}) = ${table[n]}`,n))
    return frames
  }
  for(let i=0;i<=end;i++) if(i<width||i%width===0)table[i]=0
  frames.push(frame(1,'初值','首行和首列都是 0'))
  for(let i=1;i<=rows;i++) for(let j=1;j<=cols;j++){
    const k=i*width+j,up=k-width,left=k-1
    if(bag){
      const w=weights[i-1],v=prices[i-1],skip=table[up]
      const take=j>=w?table[up-w]+v:-1
      table[k]=Math.max(skip,take)
      frames.push(frame(8,'填表',take<0?`容量 ${j} 放不下第 ${i} 件，沿用 ${skip}`:`第 ${i} 件不选得 ${skip}，选它得 ${v} + ${table[up-w]}，取 ${table[k]}`,k,take<0?[up]:[up,up-w]))
    } else if(x[i-1]===y[j-1]){
      table[k]=table[up-1]+1
      frames.push(frame(5,'匹配',`字符 ${x[i-1]} 相同，左上角的 ${table[up-1]} 加 1 得 ${table[k]}`,k,[up-1]))
    } else {
      table[k]=Math.max(table[up],table[left])
      frames.push(frame(7,'取大',`${x[i-1]} 与 ${y[j-1]} 不同，取上方与左侧的较大值 ${table[k]}`,k,[up,left]))
    }
  }
  let i=rows,j=cols
  const parts:string[]=[]
  while(i && j){
    const k=i*width+j
    path.push(k)
    if(bag){
      if(table[k]!==table[k-width]) {parts.unshift(String(i));j-=weights[i-1]}
      i--
    }else if(x[i-1]===y[j-1]){
      parts.unshift(x[i-1]);i--;j--
    }else if(table[k-width]>=table[k-1])i--
    else j--
    solution=parts.join(bag?'、':'')
    frames.push(frame(9,'回溯',(bag?'已选物品编号 ':'已还原子序列 ')+(solution||'∅'),i*width+j))
  }
  path.push(i*width+j)
  frames.push(frame(10,'完成',bag?`最大价值 ${table[end]}，物品编号 ${solution||'无'}`:`最长公共子序列长度 ${table[end]}，一个解为 ${solution||'∅'}`,end))
  return frames
}
