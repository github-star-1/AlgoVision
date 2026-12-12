# AlgoVision

**交互式算法可视化学习平台** · 9 个主题 · 94 项演示

AlgoVision 用可回放的动画展示算法如何改变数据。你可以在同一组输入上比较两种排序，回退到一次页面置换前查看内存，也可以跟随 Transformer 逐词生成译文。每一步都配有中文说明和同步高亮的伪代码。

[AI 项目交接](AI_CONTEXT.md) · [下载源码 ZIP](https://github.com/github-star-1/AlgoVision/archive/refs/heads/main.zip) · [安装与使用教程](docs/GETTING_STARTED.md) · [演示目录与课堂实验](docs/DEMOS.md) · [开发与验证记录](docs/AGENT_LOG.md)

## AI 项目交接

**首次接手请先读 [AI_CONTEXT.md](AI_CONTEXT.md)**。其中包含项目现状、阅读顺序、可复制的提示词和一道用于核对理解的 Transformer 问题。将这个文件的 GitHub 链接发给同学或能访问仓库的 AI 即可开始。

| 任务 | 推荐阅读 |
| --- | --- |
| 理解程序如何运行、定位源码与测试 | [架构与帧接口](docs/ARCHITECTURE.md) · [代码地图](docs/CODE_MAP.md) |
| 修改界面、排查缺陷、验证改动 | [界面规范](docs/DESIGN.md) · [开发与验证](docs/DEVELOPMENT.md) |
| 撰写报告、准备答辩和录屏 | [设计决策与证据](docs/DECISIONS.md) · [交付进度与分工建议](docs/ROADMAP.md) |

## 快速开始

准备 **Node.js 22.13.0 或更高版本**和 npm。首次使用可按[图文教程](docs/GETTING_STARTED.md)配置环境。

**下载 ZIP**　点击页面上方的 **Code → Download ZIP**，完整解压后进入包含 `package.json` 的目录，在该目录打开终端。也可以使用 Git 获取源码。

```sh
git clone https://github.com/github-star-1/AlgoVision.git
cd AlgoVision
```

**安装与启动**　两种下载方式都在项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

在浏览器中打开终端显示的 **Local** 地址，通常为 [http://localhost:5173/](http://localhost:5173/)。看到排序动画后，点击「下一步」即可检查图形、说明和伪代码是否同步更新。按 `Ctrl+C` 停止服务。

**离线演示**　安装依赖后执行 `npm run build`，双击生成的 `dist/index.html` 即可运行。这个文件可单独复制到其他电脑。源码根目录的 `index.html` 需要通过开发服务加载。

![同一组数据下的冒泡排序与快速排序对比](docs/screenshots/side-by-side.png)

## 演示内容

| 主题 | 数量 | 示例 |
| --- | ---: | --- |
| 排序演示 | 6 | 冒泡排序、快速排序、归并排序 |
| 查找算法 | 2 | 顺序查找、二分查找 |
| 数据结构 | 5 | 栈、队列、单链表、二叉搜索树、AVL 树 |
| 图算法 | 6 | BFS、Dijkstra、A*、最小生成树 |
| 动态规划 | 3 | 0/1 背包、最长公共子序列、斐波那契数列 |
| 回溯算法 | 3 | 八皇后、数独、迷宫 |
| 进阶算法 | 25 | 红黑树、B+ 树、最大流、KMP、哈夫曼编码 |
| 操作系统 | 20 | 进程调度、页面置换、磁盘调度、资源与同步 |
| 人工智能 | 24 | 聚类、反向传播、卷积、自注意力、Transformer |

「算法对比」复用排序演示，共享时间轴。完整清单和可复现实验见[演示目录](docs/DEMOS.md)。

## 开发与验证

项目使用 React 19、TypeScript 和 Vite。计算、动画和教学模型均在浏览器本地运行，无需后端、数据库、GPU 或 API 密钥。Transformer 仅拟合两条教学样例，适合观察推理步骤。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 根据锁文件安装依赖 |
| `npm run dev` | 启动本地开发服务 |
| `npm test` | 运行算法与快照测试 |
| `npm run build` | 检查 TypeScript 类型并构建单文件网页 |
| `npm run preview` | 在本地预览已经构建的网页 |
| `npm run test:ui` | 重新构建并用本机 Microsoft Edge 执行交互测试 |

### 源码导航

| 路径 | 职责 |
| --- | --- |
| [src/main.tsx](src/main.tsx)、[src/Library.tsx](src/Library.tsx) | 页面入口、主题和演示注册 |
| [src/player.ts](src/player.ts)、[src/Lab.tsx](src/Lab.tsx) | 播放器、帧切换和通用演示布局 |
| [src/sorting/](src/sorting/)、[src/grid/](src/grid/) | 排序轨迹、同步对比与网格寻路 |
| [src/extra/](src/extra/) | 进阶算法、操作系统、人工智能和 Transformer |
| [tests/](tests/) | 算法测试与浏览器交互测试 |
| [docs/](docs/) | 使用教程、课堂实验、Agent 协作记录与截图 |

修改算法时，请将计算逻辑与渲染分开，保留可回放的状态序列，并补充自动化测试。协作流程见[开发指南](AGENTS.md)。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。第三方依赖沿用其各自的许可证。
