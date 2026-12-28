---
id: tech-fe-cross
type: question
dimension: tech
difficulty: 2
source: "MDN CORS 文档 + Fetch 规范（预检请求）"
level: [campus, junior]
version: v1.1.0
---
# 跨域的根因是什么？CORS 简单请求和预检请求的区别？
## 面试官想听什么

高频基础题。能不能讲清"跨域是浏览器行为、响应到了但 JS 拿不到"，直接区分背题与理解。

## 回答框架

同源策略本质 → 简单 vs 预检 → 带凭据的坑

## 速查关键词

同源策略 / 预检 OPTIONS / 凭据凭证

## 正面示范

同源策略是浏览器的安全机制：不同源（协议、域名、端口任一不同）的响应默认不让页面 JS 读取——注意请求其实发出去了，是结果被拦。CORS 是服务端用响应头（Access-Control-Allow-Origin 等）声明允许哪些源访问。简单请求（GET/POST + 少数安全头）直接发送；否则浏览器先发 OPTIONS 预检，服务端应答允许的方法、头和有效期（Access-Control-Max-Age），通过才发正式请求。带 Cookie 时必须 credentials: include，且 Allow-Origin 不能是 *，要回显具体源——这是实践中最常见的坑。

## 反面示范

跨域是请求被浏览器拦截了发不出去，后端设置 Access-Control-Allow-Origin: * 就解决了。

## 避坑提醒

- 说"请求发不出去"，没理解拦截发生在读取响应环节
- 不知道带凭据时通配符 * 无效，必须精确回显源
- 没提预检请求的缓存与 OPTIONS 方法学问

## 追问链

- **问**：为什么 img/script 标签不受同源限制？
  - **怎么接**：历史遗留的豁免资源，JSONP 就钻的这个空子
- **问**：开发环境怎么绕过跨域？
  - **怎么接**：devServer 代理，生产用网关统一转发
