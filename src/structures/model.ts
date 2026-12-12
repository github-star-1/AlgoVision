export type StructureId = 'stack' | 'queue' | 'list' | 'bst' | 'avl'
export type Command = 'add' | 'remove' | 'find' | 'inorder'
export type Tree = { key: number; left: Tree | null; right: Tree | null; h: number }
export type Cell = { key: number; value: number }
export type Snapshot = { cells: Cell[]; root: Tree | null }
export type Step = Snapshot & {
  line: number
  tag: string
  message: string
  hot: number[]
  trail: number[]
  locked: boolean
  order: number[]
}

export const capacity: Record<StructureId, number> = {
  stack: 7, queue: 8, list: 7, bst: 12, avl: 12,
}

export const empty: Snapshot = { cells: [], root: null }

const treeCode = [
  'p = root',
  'while p and x != p.key:',
  '  p = p.left if x < p.key',
  '      else p.right',
  'if find: return p',
  'if insert and not p:',
  '  attach_leaf(x)',
  'if remove and p:',
  '  if both_children(p):',
  '    q = leftmost(p.right)',
  '    transplant_successor(p, q)',
  '  else: replace_by_child(p)',
  'def inorder(p):',
  '  if not p: return',
  '  inorder(p.left)',
  '  visit(p.key)',
  '  inorder(p.right)',
]

export const snippets: Record<StructureId, string[]> = {
  stack: [
    'if push:',
    '  if full(): return',
    '  stack[top + 1] = x',
    '  top += 1',
    'else:',
    '  if empty(): return',
    '  x = stack[top]',
    '  if pop: top -= 1',
    '  return x',
  ],
  queue: [
    'if enqueue:',
    '  if full(): return',
    '  queue[tail] = x',
    '  tail = (tail + 1) % N',
    '  size += 1',
    'else:',
    '  if empty(): return',
    '  x = queue[head]',
    '  if dequeue:',
    '    head = (head + 1) % N',
    '    size -= 1',
    '  return x',
  ],
  list: [
    'p = sentinel',
    'if insert:',
    '  for i in range(index):',
    '    p = p.next',
    '  q = Node(x, p.next)',
    '  p.next = q',
    'else:',
    '  while p.next:',
    '    if p.next.value == x:',
    '      q = p.next',
    '      if remove: p.next = q.next',
    '      return q',
    '    p = p.next',
    '  return None',
  ],
  bst: treeCode,
  avl: [
    ...treeCode.slice(0, 12),
    'for p in path_to_root:',
    '  b = h(p.left) - h(p.right)',
    '  if b > 1:',
    '    if bf(p.left) < 0:',
    '      rotate_left(p.left)',
    '    rotate_right(p)',
    '  if b < -1:',
    '    if bf(p.right) > 0:',
    '      rotate_right(p.right)',
    '    rotate_left(p)',
    ...treeCode.slice(12),
  ],
}

export const height = (t: Tree | null) => t?.h ?? 0
export const factor = (t: Tree) => height(t.left) - height(t.right)
export function inorder(t: Tree | null): number[] {
  return t ? [...inorder(t.left), t.key, ...inorder(t.right)] : []
}
function node(key: number, left: Tree | null = null, right: Tree | null = null): Tree {
  return {key, left, right, h: 1 + Math.max(height(left), height(right))}
}

// 旧帧不可被后续旋转改写，只重建变动点到根之间的祖先链。
function replace(t: Tree | null, key: number, next: Tree | null): Tree | null {
  if (!t || t.key === key) return next
  return key < t.key
    ? node(t.key, replace(t.left, key, next), t.right)
    : node(t.key, t.left, replace(t.right, key, next))
}
function rotateLeft(t: Tree) {
  const r = t.right!
  return node(r.key, node(t.key, t.left, r.left), r.right)
}
function rotateRight(t: Tree) {
  const l = t.left!
  return node(l.key, l.left, node(t.key, l.right, t.right))
}

function step(data: Snapshot, line: number, tag: string, message: string, hot: number[] = [], trail: number[] = []): Step {
  return {cells: data.cells, root: data.root, line, tag, message, hot, trail, locked:false, order:[]}
}

function linear(id: 'stack' | 'queue' | 'list', input: Snapshot, op: Command, value: number, pos: number) {
  const {cells} = input
  const frames: Step[] = []
  const stack = id === 'stack', list = id === 'list'
  const next: Cell = {key: 1 + Math.max(0,...cells.map(c => c.key)),value}
  const n = cells.length
  const last = stack ? n - 1 : 0
  const side = stack ? '栈顶' : '队首'
  if (op === 'add' && n >= capacity[id]) {
    return [step(input,list ? 0 : 2,'已满',`演示上限为 ${n} 个元素，请先删除一个元素`)]
  }
  if (list) {
    const trail: number[] = []
    if (op === 'add') {
      if (pos < 0 || pos > n || !Number.isInteger(pos)) return [step(input,2,'越界',`插入下标应在 0 到 ${n} 之间`)]
      for (let i=0;i<pos;i++) {
        frames.push(step(input,4,'遍历',`沿 next 指针访问下标 ${i}，当前值为 ${cells[i].value}`,[cells[i].key],[...trail]))
        trail.push(cells[i].key)
      }
      const link = cells[pos]
      frames.push(step(input,5,'连接',`新节点 ${value} 的 next 指向 ${link?.value ?? '空指针'}`, link ? [link.key]:[], trail))
      const after = {root:null,cells:[...cells.slice(0,pos),next,...cells.slice(pos)]}
      frames.push(step(after,6,'插入',`将 ${value} 接到下标 ${pos}，链表长度变为 ${n+1}`,[next.key]))
      return frames
    }
    for (const c of cells) {
      frames.push(step(input,9,'比较',`检查下标 ${trail.length}，${c.value} ${value===c.value?'=':'≠'} ${value}`,[c.key],[...trail]))
      if (c.value === value) {
        if (op === 'find') frames.push(step(input,12,'找到',`首个 ${value} 的下标为 ${trail.length}`,[c.key],trail))
        else {
          frames.push(step(input,10,'定位',`记录下标 ${trail.length} 处的待删除节点 ${value}`,[c.key],trail))
          const successor = cells[trail.length+1]
          frames.push(step({root:null,cells:cells.filter(x=>x.key!==c.key)},11,'删除',
            `跳过 ${value}，${trail.length?'前驱的 next':'头指针'}改为指向 ${successor?.value ?? '空指针'}`,successor ? [successor.key]:[]))
        }
        return frames
      }
      trail.push(c.key)
    }
    frames.push(step(input,14,'未找到',`已到链尾，不存在值为 ${value} 的节点`,[],trail))
    return frames
  }
  if (op === 'add') {
    const end = stack ? '栈顶' : '队尾'
    frames.push(step(input,3,'准备',`将 ${value} 放到${end}的下一个空位`))
    frames.push(step({root:null,cells:[...cells,next]},stack?4:5,stack?'入栈':'入队',`${value} 成为新${end}，共有 ${n+1} 个元素`,[next.key]))
  } else if (!n) {
    frames.push(step(input,stack?6:7,'为空',`${stack?'栈':'队列'}中没有可取出的元素`))
  } else {
    const c = cells[last]
    frames.push(step(input,stack?7:8,'读取',`读取${side}元素 ${c.value}`,[c.key]))
    if (op === 'find') frames.push(step(input,stack?9:12,'查看',`返回 ${c.value}，保留${side}元素`,[c.key]))
    else {
      const rest = stack ? cells.slice(0,-1) : cells.slice(1)
      const head = stack ? rest.at(-1) : rest[0]
      frames.push(step({root:null,cells:rest},stack?8:11,stack?'出栈':'出队',
        `取出 ${c.value}，${head?`新${side}为 ${head.value}`:'已全部取空'}`,head?[head.key]:[]))
    }
  }
  return frames
}

function treeSteps(avl: boolean, input: Snapshot, op: Command, value: number) {
  let root = input.root
  const frames: Step[] = []
  const path: number[] = []
  const record = (line:number,tag:string,message:string,hot:number[]=[],locked=false) => {
    frames.push({...step({root,cells:[]},line,tag,message,hot,[...path]), locked})
  }
  if (op==='inorder') {
    const order:number[]=[]
    const visit = (t: Tree | null) => {
      if (!t) return
      visit(t.left)
      order.push(t.key)
      record(avl ? 26 : 16, '访问', `访问 ${t.key}，已输出 ${order.length} 个节点`,[t.key])
      frames.at(-1)!.order = [...order]
      path.push(t.key)
      visit(t.right)
    }
    visit(root)
    record(0,'完成',root ? '中序遍历完成，结果按从小到大排列' : '空树没有可访问的节点')
    frames.at(-1)!.order = order
    return frames
  }
  let p=root
  while (p && value !== p.key) {
    const left=value < p.key
    record(left ? 3 : 4,'比较',`${value} ${left?'<':'>'} ${p.key}，进入${left?'左':'右'}子树`,[p.key])
    path.push(p.key)
    p=left ? p.left : p.right
  }
  if (op==='find' || (op==='remove' && !p)) {
    record(op==='find'?5:8,p?'找到':'未找到',p ? `在第 ${path.length+1} 层找到 ${value}` : `到达空位置，树中没有 ${value}`, p?[value]:[])
    return frames
  }
  if (op==='add') {
    if (p) record(6,'重复',`节点 ${value} 已存在，不重复插入`,[value])
    else if (inorder(root).length >= capacity.bst) record(0,'已满',`演示最多显示 ${capacity.bst} 个节点，请先删除`)
    else {
      root = replace(root,value,node(value))
      record(7,'插入',`将 ${value} 插入为${path.length?'叶节点':'根节点'}`,[value],avl)
    }
    if (p || frames.at(-1)?.tag==='已满') return frames
  } else if (p) {
    record(8,'定位',`找到待删除节点 ${value}`,[value])
    if (p.left && p.right) {
      let q = p.right
      const descent:number[]=[]
      while (q.left) {
        record(10,'后继',`从 ${q.key} 继续向左寻找右子树最小值`,[q.key])
        descent.push(q.key)
        q=q.left
      }
      record(10,'后继',`右子树最小值为 ${q.key}，用它替代 ${value}`,[q.key])
      const replacement = node(q.key,p.left,replace(p.right,q.key,q.right))
      root=replace(root,value,replacement)
      path.push(q.key,...descent)
      record(11,'替代',`删除 ${value}，将后继 ${q.key} 移到原位置`,[q.key],avl)
    } else {
      const child=p.left ?? p.right
      root=replace(root,value,child)
      record(12,'删除',child ? `删除 ${value}，由子节点 ${child.key} 接替` : `移除叶节点 ${value}`, child?[child.key]:[],avl)
    }
  }
  if (!avl) return frames
  // 在删除后继或添加叶子后，自底向上检查祖先，双旋拆成两次独立变换。
  while (path.length) {
    const key=path.pop()!
    let cursor=root
    while(cursor && cursor.key !== key) cursor = key<cursor.key ? cursor.left : cursor.right
    if (!cursor) throw new Error('AVL 调整路径不完整')
    let t:Tree=cursor
    const bf=factor(t)
    record(14,'平衡',`节点 ${key} 的平衡因子为 ${bf}，${Math.abs(bf)>1?'需要旋转':'无需旋转'}`,[key],true)
    if (bf > 1) {
      if (factor(t.left!) < 0) {
        const pivot=t.left!
        t=node(key,rotateLeft(pivot),t.right)
        root=replace(root,key,t)
        record(17,'左旋',`左右型失衡，先绕左子节点 ${pivot.key} 左旋`,[pivot.key,t.left!.key],true)
      }
      const next=rotateRight(t)
      root=replace(root,key,next)
      record(18,'右旋',`绕 ${key} 右旋，${next.key} 成为子树根`,[key,next.key],true)
    } else if (bf < -1) {
      if (factor(t.right!) > 0) {
        const pivot=t.right!
        t=node(key,t.left,rotateRight(pivot))
        root=replace(root,key,t)
        record(21,'右旋',`右左型失衡，先绕右子节点 ${pivot.key} 右旋`,[pivot.key,t.right!.key],true)
      }
      const next=rotateLeft(t)
      root=replace(root,key,next)
      record(22,'左旋',`绕 ${key} 左旋，${next.key} 成为子树根`,[key,next.key],true)
    }
  }
  record(0,'完成','调整结束，每个节点的左右子树高度差均不超过 1')
  return frames
}

export function operate(id:StructureId, input:Snapshot, op: Command, value = 0, pos=input.cells.length):Step[] {
  const steps=id==='bst'||id==='avl'
    ? treeSteps(id==='avl',input,op,value)
    : linear(id,input,op,value,pos)
  const title = op==='inorder' ? '中序遍历'
    : op==='add' ? `添加 ${value}`
    : id==='queue'||id==='stack' ? (op==='remove'?'取出元素':'查看元素')
    : op==='remove' ? `删除 ${value}` : `查找 ${value}`
  return [step(input,0,'准备',`准备${title}`), ...steps]
}

export function sample(id:StructureId):Step[] {
  const seeds = {
    stack:[18,52,37], queue:[18,52,37,46], list:[18,52,37,46],
    bst:[50,26,75,15,38,62,89], avl:[50,25,72,16,37,66,84],
  }
  let state:Snapshot = empty
  for(const value of seeds[id]) state=operate(id,state,'add',value).at(-1)!
  const demo:Record<StructureId,[Command,number?,number?][]> = {
    stack:[['add',64],['add',29],['find'],['remove'],['remove'],['add',46]],
    queue:[['add',64],['remove'],['find'],['add',29],['remove']],
    list:[['add',64,2],['find',37],['remove',52]],
    bst:[['find',38],['add',32],['remove',26],['inorder']],
    avl:[['add',8],['add',12],['remove',8],['find',37]],
  }
  const hints = {
    stack:'先压入 64 和 29，观察哪个元素最先出栈',
    queue:'从队尾加入 64，再从队首取出最早入队的元素',
    list:'在下标 2 插入 64，再查找 37、删除 52',
    bst:'查找 38，插入 32，删除 26，最后中序遍历',
    avl:'依次插入 8 和 12，观察左右型失衡的两次旋转',
  }
  const steps = [step(state,0,'准备',hints[id])]
  for(const [op,value,pos] of demo[id]) {
    const part=operate(id,state,op,value,pos)
    steps.push(...part.slice(1))
    state=part.at(-1)!
  }
  return steps
}

export function cleared(): Step[] {
  return [step(empty,0,'空结构','已清空，可输入数值并添加元素'),step(empty,0,'完成','当前没有元素')]
}
