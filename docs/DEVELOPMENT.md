# 开发与验证手册

[交接入口](../AI_CONTEXT.md) · [安装教程](GETTING_STARTED.md) · [代码地图](CODE_MAP.md) · [项目规则](../AGENTS.md)

## 开始一轮协作

先看当前分支、未提交改动和最近提交。若已有同学的改动，明确负责的文件后再操作。以下为干净工作区中的示例，分支名按任务替换。

```sh
git status -sb
git log -3 --oneline
git fetch origin
git switch main
git merge --ff-only origin/main
git switch -c codex/fifo-explanation
```

首次安装或锁文件改变时在根目录运行 `npm ci`。该命令会重建依赖目录。日常调试用 `npm run dev`，按终端给出的 Local 地址访问。两位同学共同修改功能时，先约定输入、帧字段和结果断言，由同一人整合共享入口和全局样式。

## 练习一次可复现的排查

假设有人反馈“FIFO 增加一个页框后反而缺页更多”。

1. 打开「操作系统 → 页面置换 → FIFO」，输入 `1 2 3 4 1 2 5 1 2 3 4 5`，分别用 3 和 4 个页框运行至末尾。
2. 预期分别为 9 次和 10 次缺页。这是 Belady 异常。结果一致时保留算法，可以改进解释；结果不同再核对输入、算法和显示。
3. 在 [os.ts](../src/extra/os.ts) 中检查 `pages(0, refs, n)`。FIFO 命中不会刷新装入时间。若轨迹正确而界面不符，检查 [Extra.tsx](../src/extra/Extra.tsx) 传参和 [Scene.tsx](../src/extra/Scene.tsx) 的显示。
4. 只运行相关测试时，先检查计算，再重新构建并测试浏览器。单独运行 Edge 脚本会读取已有的 `dist/index.html`，容易误测旧版。

```sh
node --experimental-strip-types --test tests/extra.test.mjs
npm run build
node --experimental-strip-types tests/extra.mjs
```

## 接入已有功能或经批准的新演示

当前范围保持 94 项。收到明确扩展需求时，按以下顺序修改。

1. 选相近模块定义输入与边界，先写预期结果、极端输入和回退快照测试。将算法放在独立 TypeScript 模块，避免依赖 DOM 或真实等待时间。
2. 生成非空帧序列，核对 [帧接口](ARCHITECTURE.md)。扩展通用演示时优先复用 `tape`、`row` 和现有图表。只有通用字段无法表达的视图才增加专用组件。
3. 在对应专题注册名称和计算入口。新增顶级分类还要同步 `sections`、`catalog`、`choices` 和 `Library`。组内下标会影响参数选项、算法映射和测试。
4. 接入播放器后验证换输入、播放、暂停、回退、拖到末帧、重置、窄屏和离线运行。修改公共播放器或样式时覆盖排序和非排序两条路径。
5. 若范围确实改变，同步首页、交接入口、目录、项目计划和计数断言。历史日志保留原始数据。

## 提交前

```sh
npm test
npm run build
npm run test:ui
git diff --check
git status -sb
```

`npm run test:ui` 自带构建，需要本机 Edge。没有 Edge 时如实记录浏览器验证缺口。文档改动要额外检查相对路径、截图、命令和页面入口。显式暂存本次文件，再运行 `git diff --cached --check` 和 `git diff --cached --stat`。不要提交依赖目录、构建产物、临时截图、密钥或个人路径。

## 交给下一位同学

在 [Agent 日志](AGENT_LOG.md) 记录实际需求、首版结果、问题和复测证据。提交 PR 时可使用以下模板，未执行的项目保留空白或写明原因。

```text
任务与基线提交：
改动文件和影响范围：
复现输入、步骤、预期与实际：
执行过的命令和结果：
未验证项及原因：
希望同学重点复核的内容：
```
