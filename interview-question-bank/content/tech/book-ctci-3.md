---
id: book-ctci-3
type: book
dimension: tech
difficulty: 3
source: "《Cracking the Coding Interview》（Gayle Laakmann McDowell）"
level: [junior, mid, senior]
version: v1.0.0
---
# 系统设计题：先画方框，再说细节
## 面试官想听什么

系统设计考的是取舍意识。一上来就选 Kafka 还是 Redis 的人，会被认为没见过真实系统。

## 回答框架

澄清需求与量级 → 画顶层架构 → 逐层加 Scale → 找瓶颈和单点

## 速查关键词

系统设计 / 估算量级 / 瓶颈

## 正面示范

"先确认：日活 100 万还是 1 亿？读写比例？是否要求强一致？确认完我画：客户端 → LB → 应用服务 → 缓存 → 数据库 → 对象存储。然后根据 QPS 加缓存分层、读写分离、分库分表，最后指出单点在哪、如何做降级。"

## 反面示范

"我会用微服务加 Redis 加消息队列，再用 Kubernetes 部署，数据库的话用 MySQL 分库分表。"

## 避坑提醒

- 不先确认量级，直接堆技术栈
- 只讲正常路径，不说故障和降级
- 没有一致性/idempotency 的意识

## 追问链

- **问**：如果数据库挂了怎么办？
  - **怎么接**：主备切换 + 缓存扛读 + 限流降级
