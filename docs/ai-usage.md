# 交付物 5 · AI 工具使用记录

形式选择：**使用总结**（500 字以内，描述哪些环节用了 AI、效果如何、哪里 AI 帮不上忙）。

> 完整对话记录会附在交付包外。本份记录是反思总结，不是 transcript 复制。

---

## 工具组合

- **Claude Code（CLI）** — 主力。本次开发 95% 在它里面完成：从读题目、画方案、起 Vite 项目、写代码、跑测试到打 commit，都是它。Browser MCP 让它能真打开 http://localhost:5173 看截图、点按钮、读控制台，所以不是"盲写"。

## 在哪些环节用了

1. **读题 + 拆任务**：让 AI 把 question.md / api-spec / wireframes / buggy-component 一次性读完，输出技术栈选择、4 个模块的依赖顺序、单测落点。这一步替我省了 30+ 分钟"光看不动手"的时间。
2. **AntD 6 API 适配**：连续遇到 `Drawer.width` / `Alert.message` 被废弃。每次都让 AI 直接 `grep` node_modules 类型定义确认新 API，而不是去查文档；几秒就定位到 `size?: sizeType | number | string`，比翻 changelog 快得多。
3. **Bug 题分析**：让 AI 先独立读 `buggy-component.tsx`，给出 3 个 bug 的根因 + 修复方案 + 后续 Bug 之间的相互影响（Bug #1 不修 Bug #2 看不出来）。这是 AI 帮上忙最明显的地方——比我自己一行一行盯 deps 数组快太多。
4. **useToolLoop hook 设计**：先口头讨论"UI 消息 vs API 消息要不要分开""错误怎么分两层"，AI 给出方案后我点头才动手写。这个 hook 一次写对、3 条主路径测试一次过，跟"事先讨论结构"直接相关。
5. **单元测试**：第一版用 `fake timers + waitFor` 全部 timeout（5 秒卡死）。给 AI 看错误后它一眼识别"waitFor 内部用 setTimeout，跟 fake timers 冲突"，改成 `act + Promise.resolve()` 模式，12/12 一把过。
6. **commit message**：每个 Phase 提交时让 AI 按"why 而非 what"格式写，描述里附上 verification 证据（"verified in browser: ..."）。

## 我的判断 / AI 输出质量评估

- **写代码可以放手**，但**架构决策必须我拍板**。比如"全局 CreateWorkOrderModal 挂 Layout 还是 props 注入"这种问题，AI 给两个方案我选定方向后它才会动手——不会越权。
- **type 错误第一次必现**。React Query v5 / AntD v6 / react-router v7 / vite v8 都是较新的 major，AI 经常用记忆里的旧签名。这种错误 build 一跑就暴露，迭代两次就好，不构成阻塞。
- **chrome-devtools MCP 的"点击"不太稳**：偶尔点错位置（页面 reflow 导致 uid 失效）。我的方法是"看 snapshot → 选 uid → 点击 → 再 snapshot 验证"，而不是连续盲点。

## 哪里 AI 帮不上忙

- **mock server 的意图识别质量**：AI 帮不到，是 mock 本身的限制（"创建工单"没法从中文设备名抽 deviceId）。我的对策是显式渲染 400 错误，不让它白屏，这是工程层面能补救的极限。
- **真实"产品判断"**：比如"告警面板要不要做成独立 tab vs 嵌在设备详情里"——AI 给的两种都合理，最终是我看着 wireframe 拍的板。
- **chrome-devtools 频繁切 tab / 弹出意外 page**：MCP 工具的副作用我得自己监控，AI 不知道"这个 click 误打开了别的页"。

总体感受：AI 是非常好的"高强度对线伙伴"，不是"自动产线"。**让它高效的关键是给具体路径、文件位置、明确的判断标准；问"你看着办"它会给四平八稳但不出彩的输出**。
