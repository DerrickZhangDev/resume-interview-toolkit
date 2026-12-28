---
id: tech-fe-cache-http
type: question
dimension: tech
difficulty: 2
source: "HTTP RFC 9111（缓存控制）+ MDN HTTP Caching"
level: [campus, junior]
version: v1.1.0
---
# 浏览器缓存策略讲一讲：强缓存和协商缓存怎么配合？
## 面试官想听什么

工程部署的常识题。配过 CI/CD 的人会把它和文件指纹、发布策略串起来讲，一眼就能看出有没有实战。

## 回答框架

命中顺序 → 头部字段 → 与构建产物结合的实践

## 速查关键词

Cache-Control / ETag / hash 指纹

## 正面示范

浏览器先看强缓存：Cache-Control 的 max-age 没过期就直接用本地副本，不发请求（配合 immutable 更激进）。过期后走协商缓存：带 If-None-Match（ETag）或 If-Modified-Since 问服务器，资源没变返回 304 继续用本地，变了返回 200 和新内容。工程实践是分层：带内容 hash 的 JS/CSS 设一年强缓存，index.html 设 no-cache 保证每次协商，这样既能长期缓存又能秒级发布新版本。

## 反面示范

缓存就是浏览器把页面存下来，下次打开快一点，可以用 Ctrl+F5 强制刷新清掉。

## 避坑提醒

- 只背字段名，说不出协商缓存"省流量不省请求"的本质
- 不知道 ETag 和 Last-Modified 同时存在时 ETag 优先
- 没结合文件指纹讲发布场景，停留在背题层面

## 追问链

- **问**：no-cache 和 no-store 区别？
  - **怎么接**：前者可缓存但需协商验证，后者完全不存
- **问**：发了新版本用户还在跑旧代码怎么办？
  - **怎么接**：HTML 不强缓存 + 接口灰度兼容旧版本资源
