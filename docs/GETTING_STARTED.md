# AlgoVision 安装与使用教程

[项目首页](../README.md) · [源码 ZIP](https://github.com/github-star-1/AlgoVision/archive/refs/heads/main.zip) · [全部 94 项演示](DEMOS.md)

第一次使用，按第 1 至 4 节操作即可。如果已经拿到别人构建好的单文件网页，直接用浏览器打开它，跳到第 4 节。

## 1. 准备环境

| 工具 | 何时需要 | 建议 |
| --- | --- | --- |
| [Node.js](https://nodejs.org/zh-cn/download) 与 npm | 从源码安装、开发或构建时 | 使用 Node.js 22.13.0 或更高版本，优先选择 LTS 版本 |
| 浏览器 | 查看动画 | 推荐 Microsoft Edge 或 Chrome |
| [Git](https://git-scm.com/downloads) | 用命令克隆或更新时 | 下载 ZIP 可跳过 |
| Microsoft Edge | 运行自动化界面测试时 | 测试脚本使用本机安装的 Edge |

Windows 用户可安装 Node.js 的 Windows 安装包，保留 npm 与 PATH 选项。macOS 或 Linux 用户可按 Node.js 下载页中对应系统的说明安装。安装后重新打开终端，执行以下命令。

```sh
node --version
npm --version
```

两行都应显示版本号。本次实测使用 Windows、Node.js 22.21.1 和 npm 10.9.4。安装依赖时需要访问 npm 软件源。项目无需配置环境变量、模型服务或数据库。

## 2. 获取源码

### 方法 A　下载 ZIP（适合第一次使用）

1. 打开 [AlgoVision 仓库](https://github.com/github-star-1/AlgoVision)，确认分支为 `main`。
2. 单击绿色 **Code** 按钮，选择 **Download ZIP**，也可以[直接下载 main 分支](https://github.com/github-star-1/AlgoVision/archive/refs/heads/main.zip)。
3. 将压缩包完整解压到可写目录，打开 `AlgoVision-main` 文件夹。确认同一层能看到 `package.json`、`package-lock.json`、`src` 和 `tests`。
4. Windows 用户可以在这个文件夹的地址栏输入 `cmd` 后按回车。macOS 和 Linux 用户在终端执行 `cd` 进入该文件夹。若解压工具多创建了一层同名目录，继续进入内层。

### 方法 B　使用 Git（适合持续开发）

在想存放项目的目录中打开终端，执行以下命令。

```sh
git clone https://github.com/github-star-1/AlgoVision.git
cd AlgoVision
```

两种方式任选一种。后续命令都在包含 `package.json` 的目录运行。

## 3. 安装依赖并启动

```sh
npm ci
npm run dev
```

`npm ci` 按锁文件安装项目依赖，会重建当前项目的 `node_modules`。不需要单独安装 React、TypeScript 或 Vite。首次安装完成后，日常启动直接执行 `npm run dev`。

保持终端开启，找到类似下面的输出。

```text
Local:   http://localhost:5173/
```

在浏览器打开终端实际显示的地址。端口被占用时，Vite 可能选用另一个端口。看到 **AlgoVision** 和「冒泡排序」就说明页面已载入。使用完毕后，在终端按 `Ctrl+C` 停止服务。

## 4. 第一次操作

### 单步查看排序

在「排序演示 → 冒泡排序」中点击两次「下一步」，观察默认数据中 64 和 32 的位置变化。点击「上一步」回到比较状态，再点击播放。切换到「算法对比」，用同一组数据观察冒泡排序与快速排序。共享时间轴按动画步骤推进，播放时长不能用来比较程序运行速度。

![冒泡与快速排序的同步演示](screenshots/side-by-side.png)

### 验证 Transformer 生成结果

进入「人工智能 → Transformer → Token 生成全过程」，保留默认输入“我 喜欢 机器 学习”。播放至末尾，或点击页面空白处后按 `End`。看到 EOS 和译文 **I like machine learning** 表示生成流程已走完。切到「Transformer 架构」可查看交叉注意力怎样读取编码器的输出。

![解码器交叉注意力](screenshots/transformer.png)

### 播放器快捷键

| 快捷键 | 操作 |
| --- | --- |
| 空格 | 播放或暂停 |
| ← / → | 上一步 / 下一步 |
| R 或 Home | 回到起点 |
| End | 跳至最后一帧 |
| F / Esc | 切换 / 退出专注模式 |

在输入框、下拉菜单中操作时，先点击页面空白处再使用快捷键。也可以直接拖动进度条、调速或用页面按钮操作。

## 5. 制作可离线使用的网页

完成 `npm ci` 后，在项目根目录执行以下命令。若开发服务正在运行，可以另开终端。

```sh
npm run build
```

构建成功会生成 **`dist/index.html`**。可将这一个文件复制到其他电脑，双击打开，无需安装 Node.js。源码 ZIP 默认不包含 `dist`。根目录的 `index.html` 是开发入口，直接打开可能出现空白页。

如需通过本机服务检查构建结果，执行 `npm run preview` 并打开终端显示的地址。

## 6. 测试与更新

```sh
npm test
npm run test:ui
```

第一条检查算法和快照。第二条会重新构建，并通过本机 Edge 检查 94 项演示的交互。两条命令均为可选验证，正常使用无需运行测试。

Git 用户更新前先保存个人改动，在 `main` 分支执行 `git pull --ff-only`，然后运行 `npm ci`。ZIP 用户可以重新下载并解压到新目录。

## 7. 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 提示找不到 node 或 npm | 安装 Node.js 后重开终端，重新检查版本号 |
| PowerShell 提示无法加载 npm.ps1 | 在命令提示符中运行，或使用 `npm.cmd ci`、`npm.cmd run dev` |
| 找不到 package.json 或锁文件 | 用 `dir`（Windows）或 `ls`（macOS / Linux）确认位置，进入包含两个 JSON 文件的目录 |
| 安装时出现超时或网络错误 | 运行 `npm config get registry` 检查软件源，确认网络和代理能访问该地址后重试 `npm ci` |
| 启动提示 Node 版本不满足要求 | 更新 Node.js 并重开终端，确认版本后重新执行 `npm ci` |
| 浏览器无法连接 localhost | 保持开发终端开启，复制本次启动输出的 Local 地址 |
| 双击网页后空白 | 开发时使用 `npm run dev`，离线时打开构建后的 `dist/index.html` |
| 界面测试找不到 msedge | 安装 Microsoft Edge 后再次执行 `npm run test:ui` |

仍未解决时，可在 [Issues](https://github.com/github-star-1/AlgoVision/issues) 中附上系统、Node.js 与 npm 版本、执行的命令及报错内容。提交前请隐去账号、密钥和个人文件路径。
