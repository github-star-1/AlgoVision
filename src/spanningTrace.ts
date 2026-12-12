export const points = [[42,155],[199,40],[199,270],[356,155],[515,40],[515,270],[672,155]]
export const edges = [[0,1],[0,2],[1,2],[1,3],[2,3],[1,4],[2,5],[3,4],[3,5],[4,5],[4,6],[5,6]]
export const weights = [4,7,2,6,3,10,9,5,8,4,6,1]
export const node = (i:number)=>'ABCDEFG'[i]
export const edge = (i:number)=>edges[i].map(node).join('–')
export function mst(prim:boolean,w:number[],root:number) {
  const seen=new Set<number>(), chosen:number[]=[], rejected:number[]=[]
  const parent=points.map((_,i)=>i)
  function find(i:number):number {
    if(parent[i]!==i) parent[i]=find(parent[i])
    return parent[i]
  }
  let total=0
  function frame(line:number,tag:string,message:string,current=-1) {
    return {line,tag,message,current,total,chosen:[...chosen],seen:[...seen],rejected:[...rejected]}
  }
  const order=edges.map((_,i)=>i).sort((a,b)=>w[a]-w[b])
  if(prim) seen.add(root)
  const frames=[frame(0,'准备',prim?'从顶点 '+node(root)+' 出发，依次连接剩余顶点':'按权重从小到大选边，遇到环就跳过')]
  let k=0
  while(chosen.length<points.length-1){
    const i=prim ? order.find(j=>seen.has(edges[j][0])!==seen.has(edges[j][1]))! : order[k++]
    const [a,b]=edges[i]
    frames.push(frame(3,'考察',edge(i)+' 的权重为 '+w[i]+(prim?'，是跨越当前边界的最小权重':'，检查两端是否已连通'),i))
    if(!prim && find(a)===find(b)){
      rejected.push(i)
      frames.push(frame(4,'跳过',edge(i)+' 会形成环，舍弃这条边',i))
      continue
    }
    parent[find(a)]=find(b)
    seen.add(a);seen.add(b);chosen.push(i);total+=w[i]
    frames.push(frame(5,'选中','加入 '+edge(i)+'，总权重增至 '+total,i))
  }
  frames.push(frame(6,'完成','7 个顶点由 6 条边连接，最小总权重为 '+total))
  return frames
}
