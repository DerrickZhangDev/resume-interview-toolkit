---
id: tech-be-auth
type: question
dimension: tech
difficulty: 3
source: "OAuth 2.0 RFC 6749 + JWT RFC 7519 公开资料"
level: [junior, mid]
version: v1.1.0
---
# 登录态怎么设计？Session 和 JWT 怎么选？
## 面试官想听什么

业务系统的地基。JWT 的"无法主动失效"是新手最容易踩的坑，面试官想确认你想过注销和改密场景。

## 回答框架

两种模式本质 → 各自的死穴 → 混合实践

## 速查关键词

无状态令牌 / 续签与注销 / 多端登录

## 正面示范

Session 存服务端，Cookie 放 id：可控性强，能随时踢人，但分布式下要集中存储或粘性路由。JWT 把信息签名后放令牌里，无状态、跨服务友好，但签发后无法撤回——注销、改密、封号都拦不住旧令牌。实践中的混合方案：短效 access token（15 分钟）+ 长效 refresh token，refresh token 服务端留底可撤销；高危操作再校验一次服务端状态；黑名单只兜底极小部分场景。多端登录要做设备管理和互踢策略。所有方案都别忘了 HTTPS 和 Cookie 属性（HttpOnly/SameSite）。

## 反面示范

用 JWT 就不需要存 Session 了，很方便，把用户信息加密放进 token 里，永久有效也行。

## 避坑提醒

- "永久有效"是事故级设计，没有考虑注销和泄露
- 不知道 JWT 只是签名不是加密，payload 能被任何人解码
- 没提 refresh token 和续签机制

## 追问链

- **问**：JWT 怎么实现"强制下线"？
  - **怎么接**：服务端状态校验或黑名单，本质上回到有状态
- **问**：单点登录怎么实现？
  - **怎么接**：统一认证中心 + 授权码模式，或 CAS 协议
