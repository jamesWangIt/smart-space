# 交付物 2 · Bug 修复说明

修复后的组件位于 `src/features/alerts/DeviceAlertPanel.tsx`，集成在「设备看板 · 告警面板」Tab 内。原始 buggy 版本可对照 `attachments/buggy-component.tsx`。

---

## Bug #1 — `fetchAlerts` 的 `useCallback` 依赖数组为空

### 问题现象
切换 `buildingId` 后，告警列表仍然显示上一个楼栋的数据，新的 `/api/alerts?buildingId=...` 请求**根本没有发出**。

### 根因分析
原始代码：

```ts
const fetchAlerts = useCallback(async () => {
  ...
  const res = await fetch(`/api/alerts?buildingId=${buildingId}`)
  ...
}, []) // ← 缺 buildingId

useEffect(() => {
  fetchAlerts()
}, [fetchAlerts])
```

- `useCallback([])` 把 `fetchAlerts` 永久绑定到首次渲染时的 `buildingId` 闭包，之后无论 prop 怎么变，闭包里读到的都是初始值。
- 下游 `useEffect([fetchAlerts])` 因为 `fetchAlerts` 引用永不变，**也不会**因 `buildingId` 变化而触发。
- 双重 bug 叠加：URL 锁死 + effect 不再触发，看起来像是「切换没反应」。

### 修复方法
把 `buildingId` 加进 `useCallback` 的 deps：

```ts
const fetchAlerts = useCallback(async () => {
  ...
  const res = await fetch(`/api/alerts?buildingId=${buildingId}`)
  ...
}, [buildingId])
```

这样 `buildingId` 变化时 `fetchAlerts` 引用更新 → `useEffect` 触发 → 发新请求。

---

## Bug #2 — 自动刷新 `useEffect` 缺 cleanup 且依赖不完整

### 问题现象
- 关闭「自动刷新」勾选后请求仍然每 5 秒发一次（timer 没清理）。
- 切换楼栋多次后，timer 累积叠加，性能逐步劣化、Network 面板被刷屏。
- 组件卸载后 timer 还在跑，控制台可能报 "setState on unmounted component"（React 18 严格模式）。

### 根因分析
原始代码：

```ts
useEffect(() => {
  if (autoRefresh) {
    const timer = setInterval(fetchAlerts, 5000)
  }
}, [autoRefresh])
```

两个问题叠加：
1. **没有 cleanup**：effect 没有 return 清理函数，`timer` 句柄丢失，`clearInterval` 永远不会被调用。即使 `autoRefresh` 从 `true` 变 `false`，旧 timer 也不会停。
2. **依赖不完整**：缺 `fetchAlerts`。修了 Bug #1 后 `fetchAlerts` 引用会随 `buildingId` 变化，这里如果不加 dep，新建的 timer 仍调用旧楼栋的 `fetchAlerts`。

### 修复方法

```ts
useEffect(() => {
  if (!autoRefresh) return
  const timer = setInterval(fetchAlerts, 5000)
  return () => clearInterval(timer)
}, [autoRefresh, fetchAlerts])
```

- `return () => clearInterval(timer)`：autoRefresh 切换、楼栋切换、组件卸载时都正确清理。
- `fetchAlerts` 进 deps：与 Bug #1 修复联动，保证 timer 始终调用当前楼栋的 fetch。

---

## Bug #3 — `handleAcknowledge` 直接 mutate 数组元素并 setState 同引用

### 问题现象
点「确认」按钮，网络请求成功（200 + `{acknowledged: true}`），但**列表 UI 完全没变**：告警项还是亮的、按钮还在。

### 根因分析
原始代码：

```ts
const alert = alerts.find((a) => a.id === alertId)
if (alert) {
  alert.acknowledged = true     // ① 原地 mutate
  setAlerts(alerts)             // ② 把同一个数组引用塞回去
}
```

- React 用 `Object.is` 比较新旧 state，`alerts === alerts` 恒为 `true`，所以 **bail out 不重新渲染**。
- 即便侥幸触发重渲，下游 `filteredAlerts.map((alert) => …)` 也认为 alert 对象「没变」，可能命中 memo / key 复用，仍不刷新单元格样式。
- 而服务器端已经更新成功 → 「数据对、UI 不动」这种最难排查的状态。

### 修复方法
用 functional updater + map 产生全新数组、全新元素：

```ts
setAlerts((prev) =>
  prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
)
```

- `prev.map(...)` 返回新数组 → 引用变更 → 触发重渲。
- `{ ...a, acknowledged: true }` 返回新对象 → 受影响的那一条 alert 也是新引用 → 子组件 / memo 都会正确更新。
- 不再依赖外部 `alerts` 变量，杜绝陈旧闭包问题。

---

## 三个 bug 的共同教训
都是 **React 数据流的不变性 / 闭包陷阱**：
- Hook 的 deps 数组直接决定闭包看到的"快照"，遗漏 dep 就是埋雷。
- effect 副作用必须配 cleanup，否则资源泄漏。
- state 更新只看引用是否变了，原地 mutate 等于啥都没说。

这三个点在 React 工程里出现频率极高，单元测试里通过「切换 prop → 验证请求 URL」「卸载 → 验证 clearInterval 调用」「点确认 → 验证列表渲染变化」可以很容易地兜住。
