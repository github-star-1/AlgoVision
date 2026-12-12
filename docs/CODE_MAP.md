# 代码地图

[交接入口](../AI_CONTEXT.md) · [架构与帧接口](ARCHITECTURE.md) · [开发与验证](DEVELOPMENT.md)

## 从症状找入口

| 症状 | 先查哪里 | 如何缩小范围 |
| --- | --- | --- |
| 菜单存在但点进去没有内容 | [Library.tsx](../src/Library.tsx) 和 [main.tsx](../src/main.tsx) | 对照 `sections`、`catalog`、`choices` 默认值和 `Library` 的分派 |
| 所有专题的播放或快捷键异常 | [player.ts](../src/player.ts)、[Controls.tsx](../src/Controls.tsx) | 比较单步、拖动和自动播放，再检查输入焦点与弹窗 |
| 仅非排序演示重置异常 | [Lab.tsx](../src/Lab.tsx) | 检查帧引用、`autoPlay` 与切换输入时的旧帧号 |
| 伪代码错行或复制内容错误 | [Notes.tsx](../src/sorting/Notes.tsx) | 先核对生成函数给出的行号和代码数组 |
| 排序换数据后异常 | [Dialogs.tsx](../src/Dialogs.tsx)、[catalog.ts](../src/sorting/catalog.ts) | 对照 `parseValues` 的校验结果与 `changeData` 的重置 |
| 离线网页空白 | [index.html](../index.html)、[vite.config.ts](../vite.config.ts) | 确认打开构建产物，并检查是否新增外部资源引用 |

## 从专题找实现

| 界面或标识 | 计算入口 | 绘制与交互 |
| --- | --- | --- |
| 6 项排序与双路对比 | [traces.ts](../src/sorting/traces.ts) 的 `trace`、`SortFrame` | [Stage.tsx](../src/sorting/Stage.tsx)、[main.tsx](../src/main.tsx) |
| 顺序、二分查找 | [search/trace.ts](../src/search/trace.ts) 的 `search` | [search/index.tsx](../src/search/index.tsx) |
| 栈、队列、链表、BST、AVL | [model.ts](../src/structures/model.ts) 的 `sample`、`operate`、`cleared` | [structures/index.tsx](../src/structures/index.tsx) |
| BFS、DFS、Dijkstra、A* | [pathfinding.ts](../src/grid/pathfinding.ts) 的 `paint`、`search`、`carveMaze` | [grid/index.tsx](../src/grid/index.tsx) |
| Prim、Kruskal | [spanningTrace.ts](../src/spanningTrace.ts) 的 `mst` | [spanning.tsx](../src/spanning.tsx) |
| 0/1 背包、LCS、斐波那契 | [dynamicTrace.ts](../src/dynamicTrace.ts) 的 `compute` | [dynamic.tsx](../src/dynamic.tsx) |
| 皇后、数独、迷宫回溯 | [solver.ts](../src/puzzles/solver.ts) 的三种轨迹生成函数 | [puzzles/index.tsx](../src/puzzles/index.tsx) |
| 进阶排序、树与索引 `ds0–ds1` | [extra/structures.ts](../src/extra/structures.ts) | [Extra.tsx](../src/extra/Extra.tsx) 和 [Scene.tsx](../src/extra/Scene.tsx) |
| 图论进阶 `ds2` | [graph.ts](../src/extra/graph.ts) 的 `network` | 同上 |
| 字符串、递推、贪心、递归 `ds3–ds4` | [other.ts](../src/extra/other.ts) | 同上 |
| 操作系统 `os0–os4` | [os.ts](../src/extra/os.ts) 的 `cpu`、`pages`、`memory`、`disk`、`bank`、`producer`、`diners` | 同上 |
| 人工智能前五组 `ai0–ai4` | [ai.ts](../src/extra/ai.ts) 的 `topics`、`generate` | [AIView.tsx](../src/extra/AIView.tsx) |
| Transformer 四项 | [transformer.ts](../src/extra/transformer.ts) 的 `trace`、`attention`、`stack`、`fit` | [TransformerView.tsx](../src/extra/TransformerView.tsx) |

### 容易混淆的入口

- 基础数据结构和进阶树结构分别在 `src/structures/` 和 `src/extra/structures.ts`。0/1 背包与完全背包分别由 `compute` 和 `matrixDP` 处理。
- 网格和数组查找都导出 `search`，排序与 Transformer 都导出 `trace`。引用时同时写出模块名。
- [menu.ts](../src/extra/menu.ts) 的 `example` 决定默认输入与限制，`build` 用组别和组内下标分派。[core.ts](../src/extra/core.ts) 定义 `Panel`、`Shot`、`Lesson` 和 `tape`。变更菜单顺序要同时检查算法下标和测试。
- 语言模型组的单头自注意力使用手设向量。Transformer 的多头注意力有独立的投影和拼接逻辑。Top-K、Top-P 是独立示例，逐词翻译走贪心解码。

## 从改动找测试

| 范围 | Node 测试 | Edge 测试 |
| --- | --- | --- |
| 排序 6 项及对比 | [traces.test.mjs](../tests/traces.test.mjs) | [playback.mjs](../tests/playback.mjs) |
| 其他基础演示 19 项 | [library.test.mjs](../tests/library.test.mjs) | [library.mjs](../tests/library.mjs) |
| 进阶与操作系统 45 项 | [extra.test.mjs](../tests/extra.test.mjs) | [extra.mjs](../tests/extra.mjs) |
| 人工智能 20 项 | [ai.test.mjs](../tests/ai.test.mjs) | [ai.mjs](../tests/ai.mjs) |
| Transformer 4 项 | [transformer.test.mjs](../tests/transformer.test.mjs) | [transformer.mjs](../tests/transformer.mjs) |

表中数量统计演示。一个测试可以验证多个输入或多个演示，不能把 Node 测试条数与演示总数直接比较。
