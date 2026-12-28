---
id: tech-fe-eventloop
type: question
dimension: tech
difficulty: 3
source: "HTML 规范 Event Loops 章节 + MDN 并发模型"
level: [junior, mid]
version: v1.0.0
---
# 解释事件循环：宏任务、微任务和渲染的先后顺序
## 面试官想听什么

考察你对异步执行模型的真实理解。能画清楚"一次 tick 里做了什么"的人，排查线上卡顿问题时思路完全不同。

## 回答框架

一次 tick：宏任务 → 清空微任务队列 → 判断是否渲染 → 下一个宏任务

## 速查关键词

microtask / 渲染时机 / 任务饥饿

## 正面示范

一次事件循环取一个宏任务执行，执行完立即清空整个微任务队列（Promise.then、queueMicrotask 都在这里），然后浏览器判断是否需要渲染（requestAnimationFrame 在渲染前触发），再取下一个宏任务（setTimeout、事件回调、I/O）。所以 Promise 永远早于 setTimeout。还要注意微任务里继续产生微任务会把队列撑爆，导致页面一直不渲染，这在递归 Promise 里是真实踩过的坑。

## 反面示范

异步任务会放到队列里，等同步代码执行完之后再执行，Promise 比 setTimeout 快。

## 避坑提醒

- 只记"Promise 比 setTimeout 快"，说不出为什么
- 不知道每执行一个宏任务就会清空一次微任务队列
- 遗漏 requestAnimationFrame 在渲染前的时机

## 追问链

- **问**：怎么让一段耗时计算不卡住页面？
  - **怎么接**：切分任务 + requestIdleCallback / scheduler.postTask
- **问**：Node 的事件循环和浏览器有什么不同？
  - **怎么接**：Node 有 phases（timers/poll/check），微任务时机也不同
