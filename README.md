# 智慧空间设备监控与 AI 工单助手 — 前端

Take-home 实战题前端实现：React 18 + TypeScript + Vite + Ant Design + TanStack Query + Zustand。

## 启动

```bash
# 1. 启动 mock server（另一个终端）
cd ../attachments/mock-server
npm install
node server.js
# → http://localhost:3001

# 2. 启动前端
npm install
npm run dev
# → http://localhost:5173
```

Vite 已配置 `/api` proxy 转发到 `http://localhost:3001`，无需 CORS。

## 脚本

| 命令 | 说明 |
|---|---|
| `npm run dev` | 开发服务器 |
| `npm run build` | 类型检查 + 生产构建 |
| `npm run test` | 跑一次单测 |
| `npm run test:watch` | 监听模式 |
| `npm run lint` | ESLint |

## 技术栈选择理由

- **Ant Design**：管理后台类 UI 组件齐备，Table/Drawer/Form/Modal 直接用
- **TanStack Query**：管理服务端状态（设备、告警、工单），自带缓存/失效/重试
- **Zustand**：管理客户端 UI 状态（当前楼栋、AI 抽屉开关、聊天消息），轻量
- **axios**：统一拦截器做错误归一化

详见 `docs/design.md`。

## 项目结构

```
src/
  app/           入口、Layout、路由
  features/
    devices/     设备看板
    work-orders/ 工单管理
    chat/        AI 助手（Tool Calling 循环）
    alerts/      告警面板（含 buggy-component 修复）
  shared/
    api/         axios client + endpoints
    types/       共享 TS 类型
    store/       zustand 全局 store
  test/          测试 setup
```

## 交付物索引

- 交付物 1：本仓库
- 交付物 2：`docs/bug-fixes.md`
- 交付物 3：`src/**/*.test.{ts,tsx}`
- 交付物 4：`docs/design.md`
- 交付物 5：`docs/ai-usage.md`
