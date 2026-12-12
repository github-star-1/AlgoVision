# 界面与交互规范

[交接入口](../AI_CONTEXT.md) · [代码地图](CODE_MAP.md)

## 改动前先选对样式层

- [style.css](../src/style.css) 定义页面、主题变量、排序工作区和共享控件。[lab.css](../src/lab.css) 处理通用演示布局、专题导航和表单。
- 基础模块使用 [search.css](../src/search/search.css)、[structure.css](../src/structures/structure.css)、[grid.css](../src/grid/grid.css)、[matrix.css](../src/matrix.css)、[puzzles.css](../src/puzzles/puzzles.css)。
- 扩展模块见 [extra.css](../src/extra/extra.css)、[ai.css](../src/extra/ai.css) 和 [transformer.css](../src/extra/transformer.css)。前两份也有顶栏响应式规则。若只改某个动画，选择器应限制在该组件容器内。
- [main.tsx](../src/main.tsx) 管理主题选择，使用 `av-theme` 存储偏好。深色主题变量位于 `:root[data-theme="dark"]`。

| 用途 | 优先使用的变量 |
| --- | --- |
| 页面、卡片、次级背景 | `--page`、`--paper`、`--sub` |
| 标题、正文、辅助文字 | `--ink`、`--text`、`--muted` |
| 主操作、选中状态 | `--brand`、`--theme`、`--wash` |
| 分隔、成功反馈 | `--line`、`--up`、`--teal` |

## 保持演示可读

1. 面向学习者的说明用简体中文。为陌生术语给出含义。每一步说明正在操作的对象和产生的变化，例如“淘汰页 7，将页 3 装入页框 0”。
2. 选中、比较和完成状态同时用文字、图形、描边或数值表示。红黑树的红黑色本身有算法含义，不能只靠重新着色表示当前节点。
3. 复用时间轴与快捷键。保留按钮的可访问名称、输入标签和选中状态。修改按钮名称时同步检查按名称定位的 Edge 用例。
4. 排序元素按固定 ID 跟踪，避免交换时一侧跳变。动画中途暂停与回退时，图形、计数和说明必须对应同一帧。检查减少动态效果设置下的可读性。
5. 表格与复杂架构图优先在容器内滚动。窄屏不应迫使整个页面横向滚动。专注模式下确认离开入口仍可用。

## 人工复核清单

| 场景 | 检查动作 | 参照图 |
| --- | --- | --- |
| 1280 × 850 | 切到交叉注意力，确认文字、箭头、播放器可见 | [Transformer](screenshots/transformer.png) |
| 双侧排序 | 暂停、单步、回退，检查两侧帧号和柱形 | [算法对比](screenshots/side-by-side.png) |
| 390 像素宽 | 查看最长输入、切换参数，确认时间轴和按钮可操作 | 按当前版本实测 |
| 深色模式 | 检查连线、热力图中的低权重、选中行和禁用按钮 | 按当前版本实测 |

截图是历史参考。提交界面改动时记录实际视口、主题、输入、帧号和测试结果。
