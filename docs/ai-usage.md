# 交付物 5 · AI 工具使用记录

**形式**：使用总结（题目允许的三种之一）。
**主力工具**：Claude Code（CLI），配合 Browser MCP（chrome-devtools）可以真打开 localhost:5173 看截图、点按钮、读控制台。

这份记录按**实际执行的流程**走一遍，把人 (我) 和 AI 各自做了什么、在哪些环节交接说清楚，方便面试官看出协作方式而不仅仅是"用了 AI"。

---

## 1. 读需求

我把题目包路径 `~/Downloads/interview-dev-package` 甩给 AI，让它把 question.md / attachments/api-spec.md / wireframes.md / buggy-component.tsx **一次性并行读完**。AI 输出了一张「已 100% 确定的事实」清单（4 个模块、5 项交付物、API 列表、3 个 bug 的初步定位），并列出真正需要我决策的方向性问题。

> 这一步如果我自己读，要 30+ 分钟才能形成结构化理解。AI 并行 read 几秒就出梗概，我只需 review。

## 2. 设计 plan

AI 在读完所有附件的基础上，给出：
- 技术栈推荐（Vite + React18 + TS + Antd6 + TanStack Query + Zustand），每个选择附理由
- 6 个 Phase 的依赖顺序（Phase 0 脚手架 → Phase 1 骨架 → Phase 2 设备 → Phase 3 工单 → Phase 4 AI 助手 → Phase 5 Bug → Phase 6 测试+交付）
- 单测落点（statusFlow 纯函数 / useToolLoop 复杂 hook / DeviceAlertPanel 回归）

我同步评估，发现「目录结构」「状态管理」这些 AI 默认值跟我习惯一致，无需 override。

## 3. 讨论方案

针对真正影响实施的方向性问题，AI 一次只抛一个，让我专心拍板：

1. **完成度策略**——4 模块全做 vs 3 模块做精？我选「4 全做但 C 做精」
2. **项目目录**——放哪？我选 `~/Downloads/interview-dev-package/frontend`
3. （后来出现的）**CreateWorkOrderModal 放全局还是 props 注入**——AI 给两种方案 + tradeoff，我拍板挂全局

每个决策都是 AI 给选项 + 推荐 + 理由，我选定方向，AI 落地。**架构决策始终是我**，AI 不越权。

## 4. 确定方案 → 落任务

AI 把方案拆成 7 个 TaskCreate 任务（一个 Phase 一个），每个任务跑起来时 in_progress、完成立刻 completed，我随时能看进度。

## 5. AI 编码

每个 Phase 都是一个完整闭环：

1. AI 写代码（一次 Write 多个文件，并行）
2. 跑 `npm run build` 确认 TS 通过
3. 用 Browser MCP 实际打开页面截图验证
4. 检查 console 有没有 warning/error
5. 修掉发现的小问题（比如 Antd 6 把 `Drawer.width` 换成 `size`）
6. `git commit` 一个有意义的 message，包含 verification 证据

我在 review 间隙不需要打断它，commit log 就是它给我的同步通道。

## 6. AI 第一轮测试

这是这次最有特色的环节。Browser MCP 让 AI 可以**真用浏览器自测**：

- `mcp__chrome-devtools__new_page` 打开页面
- `take_snapshot` 拿 a11y 树定位元素
- `click` 触发交互
- `take_screenshot` 看视觉结果
- `list_console_messages` 检查报错

举几个真实发生的例子：
- Phase 2：点设备行 → drawer 弹出 → 截图确认 device 信息和告警历史都显示
- Phase 3：点工单 → 截图看状态机 Steps → 点「推进」按钮 → curl mock-server 确认 PATCH 真的落库
- Phase 4：发"B3 故障设备"消息 → 截图确认 tool call card + 结果列表都对

每一步都附在 commit message 里：「Verified in browser: ...」。

## 7. 我 review 代码

我从两个口子 review：
- **GitHub commit diff** — 每个 commit 都小、聚焦，message 写清 why；可以一眼扫
- **浏览器实际效果** — 自己打开 localhost:5173 把所有路径走一遍

## 8. 我手测 → 报回归

我在工单页发现「左边还是有楼栋导航，跟工单列表毫无关系」的 UX bug。截图给 AI。AI **5 分钟内**：
- 改 Layout 加 `showBuildingSider = !pathname.startsWith('/work-orders')` 条件渲染
- build 验证
- 浏览器截图对比 before/after（截图都存在 `.tmp-screenshots/`）
- commit + push

这种"我发现一个问题 → AI 立刻闭环修复"的节奏，比传统开发流程快了一个量级。

## 9. 终测 + 对比需求

收尾时 AI 跑：
- `npm run build` 通过
- `npm test` → 12/12 cases 全过（3 个 statusFlow + 3 个 useToolLoop + 4 个 DeviceAlertPanel 回归 + 2 个其他）
- 按 question.md 第 8 节「附件清单」+ 第 5 节「交付物五项」逐条核对：仓库 ✓ / bug-fixes.md ✓ / 单测 ✓ / design.md ✓ / ai-usage.md（这份） ✓

最后 `git push` 推到 `github.com/jamesWangIt/smart-space`。

---

## 我的总体感受

- **AI 是高强度对线伙伴，不是自动产线**。让它高效的关键是给具体路径、文件位置、明确判断标准；问「你看着办」会得到四平八稳但不出彩的输出。
- **架构决策必须我拍板**，但**写代码、跑测试、修类型错误、对接新版本 API**这种重复性强、有标准答案的活全可以放手。
- **Browser MCP 把"AI 写完得自己验"的门槛拉到极低**。第一轮自测 AI 自己做，我只在终验时再走一遍——节省了大量在终端和浏览器之间切换的精力。
- **不可信的地方**：AI 对新版本（React Query v5 / AntD 6 / Vite 8）经常用旧签名，但 `tsc -b` 一跑就暴露，迭代两次即可；不构成阻塞。
- **AI 帮不上忙的边界**：mock server 的意图识别质量、真实"产品判断"（线框图模糊时的取舍）、MCP 工具的副作用监控——这些都得我自己上。
