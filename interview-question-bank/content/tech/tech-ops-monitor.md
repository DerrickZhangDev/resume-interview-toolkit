---
id: tech-ops-monitor
type: question
dimension: tech
difficulty: 3
source: "可观测性公开实践（Metrics / Logging / Tracing 三支柱）"
level: [junior, mid]
version: v1.1.0
---
# 讲讲监控体系怎么搭：指标、日志、链路追踪各解决什么问题？
## 面试官想听什么

运维的体系化能力题。能不能把三者串成"发现 → 定位 → 归因"的闭环，区分工具使用者和体系设计者。

## 回答框架

三支柱分工 → 分层指标体系 → 告警治理

## 速查关键词

三支柱 / USE/RED 方法 / 告警分级

## 正面示范

指标（Metrics）负责发现：CPU、QPS、错误率、延迟，用 RED 方法（Rate/Error/Duration）覆盖每个服务，系统资源用 USE 方法（Utilization/Saturation/Errors）；便宜、可长期存储，适合画大盘和告警。日志（Logging）负责细节：错误发生后的上下文、参数、堆栈，要统一格式和字段（traceId 贯穿），集中采集到 ELK/Loki。链路追踪（Tracing）负责跨服务归因：一次请求经过哪些服务、每段耗时多少，瓶颈一眼可见。告警要治理：分级（P0 电话、P1 群通知）、有 runbook、宁缺毋滥——狼来了式告警会让团队麻木，告警风暴比故障更伤。

## 反面示范

监控就是装个 Prometheus 加 Grafana 画图，CPU 高了就报警，日志用 ELK 收一下，出问题去查日志。

## 避坑提醒

- 三者割裂，说不出 traceId 把日志和链路串起来的价值
- 告警没有分级和治理，或者告警直接发给值班不管阈值
- 不知道 RED/USE 这类指标方法论

## 追问链

- **问**：告警太多怎么治理？
  - **怎么接**：聚合抑制、阈值调优、按影响面分级，砍掉无行动告警
- **问**：SLO 和告警什么关系？
  - **怎么接**：基于错误预算告警，而不是裸阈值
