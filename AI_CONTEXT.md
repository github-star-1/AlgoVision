# AlgoVision · AI 项目交接

[项目首页](README.md) · [协作规则](AGENTS.md) · [运行教程](docs/GETTING_STARTED.md) · [演示目录](docs/DEMOS.md) · [Agent 日志](docs/AGENT_LOG.md)

这份文档面向第一次接触仓库的同学和 AI 助手。即使没有原对话，也可以从这里定位任务、核对实现、选择测试。**功能范围已定稿，默认保留 94 项演示。** 没有新需求时，优先支持课程交付、复现和缺陷修复。

## 先建立共同认识

- **目标**　两人合作的研究生大语言模型课程项目。网站用于观察算法执行过程，课程还要求报告、答辩 PPT、演示视频和真实的 Agent 协作记录。
- **版本**　本文依据 [开发基线 f085518](https://github.com/github-star-1/AlgoVision/commit/f085518) 整理。接手时以实际检出的提交和本地改动为准。若只能访问网页，注明分支和读过的文件。不要把历史验证写成本轮实测。
- **范围**　9 个主题，基础 25 项、进阶 25 项、操作系统 20 项、人工智能 24 项。Transformer 的 4 项已计入人工智能。算法对比复用已有排序，不重复计数。
- **运行**　React 19、TypeScript、Vite。Node.js 版本要求见 [package.json](package.json)。安装依赖后可生成单文件网页，运行时不依赖后端、模型服务或密钥。
- **教学边界**　操作系统使用离散事件模拟。Transformer 固定主干参数，仅用两组预设句子的前缀拟合输出层。课程中使用 AI 辅助开发和网页内的模型计算是两个不同环节。
- **协作边界**　[项目计划](docs/PROJECT.md)里的两人分工为建议。实际参与、使用过的模型和完成情况要有本人记录或提交证据。原项目约定只使用 GPT / Codex 辅助开发，其他助手阅读交接材料不等于已经参与开发。

## 按任务阅读

| 需求 | 首先阅读 | 应能回答的问题 |
| --- | --- | --- |
| 解释平台原理 | [架构与帧接口](docs/ARCHITECTURE.md) | 回退怎样恢复状态？双路播放怎样同步？ |
| 定位一个具体功能 | [代码地图](docs/CODE_MAP.md) | 哪个函数算结果，哪个组件画图，哪个测试覆盖它？ |
| 调整主题、布局或动画 | [界面规范](docs/DESIGN.md) | 哪些样式会影响其他主题？怎样验证窄屏和深色模式？ |
| 处理缺陷或接入已批准的功能 | [开发与验证](docs/DEVELOPMENT.md) | 怎样复现、写回归测试、在 Edge 验证并交接？ |
| 写报告或答辩解释 | [设计决策](docs/DECISIONS.md)和[实验记录](docs/AGENT_LOG.md) | 为什么保存快照？证据和局限分别是什么？ |
| 准备课程材料 | [交付进度与分工建议](docs/ROADMAP.md) | 目前能交付什么、还有哪些材料需要核实？ |

## 接手时的最小检查

1. 先读 [AGENTS.md](AGENTS.md)、[PROJECT.md](docs/PROJECT.md) 和 [AGENT_LOG.md](docs/AGENT_LOG.md)。有本地仓库时执行下面的只读命令。拿到 ZIP 时跳过 Git 命令。
2. 结合当前需求选择上表的一条路径，至少打开对应实现和一个测试。遇到说明和代码不一致时，写明两个来源及复现结果。
3. 只做讲解时无需安装依赖。需要运行时按[安装教程](docs/GETTING_STARTED.md)操作。区分能读取源码、能运行测试、能操作浏览器和能推送代码这几种权限。

```sh
git status -sb
git log -3 --oneline
git diff --stat
git diff --cached --stat
```

## 可直接发给另一位 AI 的提示词

```text
请接手 https://github.com/github-star-1/AlgoVision 的 main 分支。
先读 AI_CONTEXT.md、AGENTS.md、docs/PROJECT.md 和 docs/AGENT_LOG.md。
我的任务是【填写具体任务，例如解释 Transformer 从 BOS 到 EOS 的生成过程】。
按交接索引定位实现和测试，第一次回复只做分析，不改文件。
请报告实际读取的版本和文件，给出从界面到计算再到测试的调用路径，
说明当前行为、可复现步骤、局限和建议验证方法。
保留现有 94 项演示及同学改动。分清历史记录、本轮实测和未验证推断。
若无法访问仓库，请说明缺少哪些文件，不要假装已阅读或已运行。
```

若助手只能读附件，可提供[源码 ZIP](https://github.com/github-star-1/AlgoVision/archive/refs/heads/main.zip)。只有首页摘要时，无法核实内部算法和测试。

## 用一个问题检验交接是否成功

问助手“温度从 0.5 改为 2 为什么译文没变？”它应能定位 [TransformerView.tsx](src/extra/TransformerView.tsx) 中的温度选项、[transformer.ts](src/extra/transformer.ts) 的 `trace` 和[对应测试](tests/transformer.test.mjs)。正温度缩放会改变概率分布，当前解码器始终取最高分词元，排序不变。可用默认样例第 3 轮的概率进行核对。
