# 交付物 4 · 设计说明

## 项目结构与组件划分

按 **feature-based** 而非 layer-based：

```
src/
  app/          入口（Providers、Layout、Router）
  features/
    devices/    设备看板（Stats / Table / DetailDrawer）
    work-orders/工单（Table / CreateModal / DetailDrawer / statusFlow）
    chat/       AI 助手（useToolLoop / tools / MessageItem / ChatInput）
    alerts/     告警面板（buggy-component 修复版）
  shared/       跨 feature 复用：types / api(axios+endpoints) / store(zustand)
```

每个 feature 内部用 page + 拆分组件 + 必要的纯函数文件（如 `statusFlow.ts`）。**避免按文件类型分目录**（avoiding `components/` `hooks/` `utils/` 大锅）— 因为修一个 feature 时所有相关文件都在一处。

### 关键边界

- `shared/api/client.ts` 拦截 axios 错误统一为 `ApiException`；下游只 catch 一种类型。
- `shared/store/uiStore.ts` **只放跨页面共享的客户端 UI 状态**：当前楼栋、AI 抽屉开关、跨页打开的"创建工单"模态。所有服务端状态（设备/告警/工单）走 TanStack Query。
- 全局 `CreateWorkOrderModal` 挂在 Layout，由 `uiStore.openCreateWorkOrder({deviceId,deviceName})` 触发，让设备详情和工单页都能复用同一个 modal 而不互相耦合。

---

## 状态管理选择

| 类别 | 方案 | 理由 |
|---|---|---|
| 服务端数据（设备/告警/工单） | **TanStack Query** | 缓存、失效、重试、loading/error 状态一站搞定；mutation onSuccess 触发 invalidate 自动刷新列表，避免手动同步 |
| 全局客户端 UI（当前楼栋 / AI 抽屉 / 创建工单跳转） | **Zustand** | 比 Context+useReducer 更轻；不污染 React 树；与 React Query 职责正交 |
| 局部组件状态（过滤器、表单值） | **useState** | 不跨组件复用就别上 store |

**没选 Redux** 是因为这个规模上 Redux 的 boilerplate / DevTools 优势抵不过它的复杂度成本。

---

## AI 助手 Tool Calling 流程

核心是 `useToolLoop` hook（`features/chat/useToolLoop.ts`）：

```
user.send(text)
  └─ append user message
  └─ runLoop():
       repeat (max 5 次):
         apiMessages = toApiMessages(currentUiMessages)
         reply = await chat(apiMessages)
         append assistant message (with reply.content + reply.tool_calls)
         if no tool_calls → return
         for each tool_call (并行):
           append tool placeholder (status: 'running')
           result = await tools[name](parseToolArgs(args))
           patch tool message → 'success' | 'error' + content
         continue loop  // 让 LLM 看到工具结果再回话
```

### 设计要点

- **UI 消息 vs API 消息分离**：`UiMessage` 比 `ChatMessage` 多了 `id` / `toolStatus` / `toolResultSummary` 等纯 UI 字段；`toApiMessages()` 在发请求时剥离它们。这样 LLM 看到的是干净的 OpenAI 兼容格式，UI 看到的是带状态的可视化卡片。
- **错误分两层**：工具失败（JSON.parse 失败、REST 4xx/5xx）被转成字符串塞进 `tool` 消息回灌给 LLM，让它"看到错误并致歉"；chat API 本身失败（网络断、500）则抛到顶层 `error` 状态并暴露 `retry()`。前者不打断对话，后者用户可重试。
- **可测试性**：`useToolLoop` 接受 `chatFn` / `toolsOverride` override，单测用纯 mock 函数即可覆盖三种典型路径（成功 / 工具失败 / 顶层失败），不需要起 mock server。
- **递归深度兜底**：`MAX_TOOL_LOOP_DEPTH = 5`，超了就 append 一条"已达最大深度"提示，避免坏掉的 LLM 把前端打爆。

---

## 主要权衡取舍

| 取舍点 | 选 A | 选 B（未选） | 理由 |
|---|---|---|---|
| 设备页过滤 | 客户端过滤（拉一次 buildingId） | 每次过滤都重新调 API | 楼栋设备数 ≤50，统计面板和表格共享一份数据更省请求、过滤瞬时响应；服务端真要大量数据时再换成服务端分页 |
| Bug 修复文件 | 保留原 `fetch` 直调 | 全部替换为 apiClient + react-query | 评分要看"修了什么 bug"，所以保留原结构、最小化变更，让 diff 一眼能看出 3 处 fix；真要集成进 codebase 风格统一可在另一个 PR 重构 |
| 工单详情的"推进"按钮 | drawer 内派生 selected（`list.find(id)`） | 状态里存完整 wo 对象 | mutation 成功 → 列表 invalidate 重拉 → drawer 自动看到新状态；存对象会有"乐观更新后忘了同步"的陈旧 bug（第一版就踩了） |
| 全局 CreateWorkOrderModal | 挂 Layout + 由 zustand 触发 | 各 feature 各自维护 modal | 两个入口（工单页 + 设备详情）+ 一份表单，全局挂避免代码重复也便于以后加 keyboard shortcut |
| AntD 6 | 直接用最新 v6 | 退回 v5 求稳 | 遇到了 `Drawer.width → size` 和 `Alert.message → title` 两个 API 变化，影响很小（一处一行）；新版样式也更干净 |
| 测试范围 | 3 个高价值落点 | 追求高覆盖率 | 题目原文写明"展示你认为值得测试的场景"，故选了纯函数（statusFlow）、复杂 hook（useToolLoop 3 条主路径）、Bug 回归（DeviceAlertPanel 3 个 bug 各一条），共 12 个用例覆盖 9 个关键行为 |
| Bundle 大小 | 不做代码分割 | 按路由 lazy import | 当前 ~400KB gzip，主要是 antd；3 工作日 take-home 优先功能完整，正式项目里会按路由 split |

---

## 已知 trade-off / 未做项

- Mock server 的意图识别比较弱（如 "创建工单" 无法从中文设备名抽 deviceId），所以 Chat 里走 `create_work_order` 路径会拿到 400。我的错误处理把这条红色显示给用户看了，体现"不静默失败"，但 LLM 这边的提示工程不在我的修改范围。
- 没做 AI 抽屉的 abort（用户关闭抽屉时 in-flight 请求继续跑）。take-home 阶段优先级低于核心循环；正式环境会用 AbortController + reactQuery signal。
- 没做移动端响应式（题目允许 1280px 最小宽度）。
