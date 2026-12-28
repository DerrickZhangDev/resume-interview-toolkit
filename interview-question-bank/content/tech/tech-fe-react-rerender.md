---
id: tech-fe-react-rerender
type: question
dimension: tech
difficulty: 3
source: "React 官方文档（Thinking in React / useMemo）"
level: [junior, mid]
version: v1.1.0
---
# React 组件为什么会在你没改数据时也重新渲染？怎么治理？
## 面试官想听什么

区分"会用 React"和"理解 React"。能讲清渲染机制的人，写列表页和复杂表单时 bug 明显更少。

## 回答框架

什么时候会渲染 → 为什么多余 → 三层治理手段

## 速查关键词

父组件渲染传导 / 引用相等性 / memo 与依赖收集

## 正面示范

组件渲染的触发只有两类：自身 state 变化、或父组件渲染（不管传给它的 props 变没变）。所以"没改数据也渲染"通常是父组件因别的原因渲染、整棵子树跟着重跑。治理分三层：结构上，把高频变化的部分拆成独立组件缩小渲染范围；数据上，避免在渲染函数里每次新建对象/数组/函数，props 里的内联函数和字面量会让 memo 失效，可用 useCallback/useMemo 稳定引用；最后用 React.memo / shouldComponentUpdate 按需跳过，配合 Profiler 验证收益，而不是无脑全包。

## 反面示范

React 性能不好，动不动就重渲染，所以要多用 useMemo 和 useCallback 包起来。

## 避坑提醒

- 不知道"父渲染 → 子全渲染"这个默认行为，把锅甩给框架
- 以为 memo 能隔断一切，实际上 props 引用不稳时它形同虚设
- 优化不度量，说不出用 Profiler 看过火焰图

## 追问链

- **问**：key 的作用？用数组下标会怎样？
  - **怎么接**：key 是复用与 diff 的身份标识，下标在插入删除时会错位复用状态
- **问**：状态该放哪：全局 store 还是局部 state？
  - **怎么接**：默认局部，出现跨树共享或服务端同步再上提
