---
id: tech-auto-autosar
type: question
dimension: tech
difficulty: 3
source: "AUTOSAR 官方分层规范（Classic Platform）"
level: [campus, junior, mid]
industry: [汽车]
version: v1.0.0
---
# AUTOSAR 的分层架构：SWC、RTE、BSW 各负责什么？
## 面试官想听什么

车企和 Tier1 的软件都长在 AUTOSAR 上。面试官想确认你理解这套架构的动机——软硬件解耦和复用，而不是只会背三层名字。

## 回答框架

为什么要有 AUTOSAR → 三层职责 → 接口怎么连 → Classic 与 Adaptive 差异

## 速查关键词

SWC / RTE / BSW / MCAL / 软硬件解耦

## 正面示范

动机是解耦：车厂的平台上有几十个 ECU、多个供应商，如果每家都从寄存器写起没法管理。分三层：最上层是 SWC（软件组件），只写业务逻辑，通过端口（Sender/Receiver、Client/Server）声明通信；中间是 RTE（运行时环境），把 SWC 的端口映射到具体的总线信号或函数调用，是"生成的中间件"；底层 BSW 提供系统服务（COM、诊断 DCM、NvM 存储、OS），最底下的 MCAL 抽象芯片外设。换一颗 MCU 理论上只重移植 MCAL，SWC 不动——这就是复用的代价与收益：配置繁琐（用工具链生成数万行配置代码），换来跨平台一致。另外注意 Classic 面向实时控制 ECU（OSEK OS、信号通信、C 语言），Adaptive 面向智驾/座舱高算力域控（POSIX OS、服务化 SOME/IP、C++）。

## 反面示范

AUTOSAR 分为应用层、中间层和底层，应用层写业务，底层是驱动，中间层负责连接上下两层，这样代码更规范。

## 避坑提醒

- 说不出 RTE 是"生成"出来的这一关键点，把它当普通中间件库
- 不知道 MCAL 是什么，讲不清"换芯片只动哪一层"
- 没听过 Classic 与 Adaptive 的差别，答不了智驾域控怎么选型

## 追问链

- **问**：AUTOSAR 配置工作量很大，为什么车企还坚持用？
  - **怎么接**：换平台成本、供应商管理、功能安全流程复用，用开发效率换长期可维护
- **问**：一个报文从 SWC 发到总线上，经过了哪些层？
  - **怎么接**：SWC 端口 → RTE → COM → PduR → CanIf → CanDrv（MCAL）
