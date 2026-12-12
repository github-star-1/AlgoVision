# AlgoVision 开发指南

本项目是两人合作的大语言模型课程作业，目标是在两天内交付交互式算法可视化网站、项目报告、答辩 PPT 和演示视频。只使用 GPT / Codex 辅助开发，基础演示不依赖模型 API。

## 开始工作

1. 阅读本文件、AI_CONTEXT.md、docs/PROJECT.md 和 docs/AGENT_LOG.md，检查 git status -sb 及最近提交。保留同学和用户已有的改动。
2. 如果 main 尚无提交，先确认 origin 指向 https://github.com/github-star-1/AlgoVision.git 。完成 GitHub 登录后，执行 git fetch origin 和 git merge --ff-only origin/main，再执行 git branch --set-upstream-to=origin/main main。若遇到文件冲突，先保留本地文件并核对差异。不要创建独立的初始提交。
3. 主分支同步后，按功能从 main 创建分支。先约定共享接口，再分模块开发。通过 Pull Request 互审，避免两人同时修改入口和全局样式。
4. 每次完成一个功能，运行相应测试和构建，检查播放、暂停、回退、重置。将实际验证结果写入 docs/AGENT_LOG.md。
5. 不提交密钥、依赖目录或含隐私的截图。提交或推送前检查差异。

## 实现约定

- 界面与说明使用简体中文。技术栈建议 React、TypeScript、Vite，若已有工程，以实际配置为准。
- 算法独立生成可重放的状态序列，界面只消费当前帧。算法正确性测试不依赖动画速度。
- 区分计划、实现与测试结果。保留真实的 Agent 提示、失败案例及修复证据，不编造实验数据。
