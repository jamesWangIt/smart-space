# 智慧空间设备监控与 AI 工单助手 — 前端

Take-home 实战题前端实现：React 18 + TypeScript + Vite + Ant Design + TanStack Query + Zustand。

## 启动

### 准备 mock server（题目附件，不在本仓库内）

Mock server 来自原题附件包 `interview-dev-package/attachments/mock-server/`（题目 §3 + §8 提供，明确"不需要修改"），未一并放入本仓库以避免混入面试方提供的代码。两种获取方式：

- **如果你手里已有原题包**：直接进入 `<原题包>/attachments/mock-server/` 启动
- **如果你只 clone 了本仓库**：从面试方提供的 `interview-dev-package.zip` 解压 `attachments/mock-server/` 目录到任意位置

启动命令：

```bash
cd <mock-server 所在目录>
npm install
node server.js
# → http://localhost:3001
```

### 启动前端

```bash
npm install
npm run dev
# → http://localhost:5173
```

Vite 已配置 `/api` proxy 转发到 `http://localhost:3001`，无需 CORS。如果 mock server 在其他端口，改 `vite.config.ts` 里的 `proxy.target`。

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
