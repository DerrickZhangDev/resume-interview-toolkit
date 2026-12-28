---
id: tech-ops-k8s
type: question
dimension: tech
difficulty: 3
source: "Kubernetes 官方文档（Workload / Probe / Resources）"
level: [junior, mid, senior]
version: v1.0.0
---
# Pod 一直 CrashLoopBackOff，你怎么排查？
## 面试官想听什么

运维岗的实操题。答"重启试试"和按证据链排查的人，一眼就能分开。

## 回答框架

看事件 → 看日志 → 看配置（探针/资源/依赖）→ 看镜像本地是否能起

## 速查关键词

探针配置 / 资源限额 / 日志三板斧

## 正面示范

先看 kubectl describe pod 的 Events，通常能直接看到原因：镜像拉取失败、OOMKilled、还是 liveness 探针失败。日志要用 kubectl logs <pod> --previous 拿上一次崩溃的输出，这是关键一步。配置上重点查三个：liveness 探针的 initialDelaySeconds 是否小于应用启动时间（最常见的原因）、resources.limits 内存是否给小了、依赖的数据库/配置中心地址在容器网络里是否可达。还会在本地 docker run 同一镜像验证，排除是代码问题还是编排配置问题。

## 反面示范

先删掉 Pod 让它重新拉起，如果不行就看看日志，实在不行就扩容或者重启节点。

## 避坑提醒

- 不看 describe 的 Events，直接瞎猜
- 不知道 --previous 参数，拿不到崩溃瞬间的日志
- 没提探针初始延迟这个高频根因

## 追问链

- **问**：readiness 和 liveness 探针有什么区别？配错了会怎样？
  - **怎么接**：前者影响流量接入，后者会影响重启，别把慢依赖塞进 liveness
- **问**：OOMKilled 和 OOM 有什么区别？
  - **怎么接**：OOMKilled 是容器超 limits 被 cgroup 杀，OOM 是宿主机内存不足触发内核 OOM killer
