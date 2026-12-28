---
id: tech-fe-security
type: question
dimension: tech
difficulty: 2
source: "OWASP Web 安全测试指南（XSS/CSRF 章节）"
level: [campus, junior]
version: v1.1.0
---
# XSS 和 CSRF 的攻击原理与防御分别是什么？
## 面试官想听什么

安全是底线题。面试官想确认你分得清"XSS 偷数据、CSRF 借身份"，以及防御手段各自针对哪个环节。

## 回答框架

攻击目标 → 注入路径 → 对应防御 → 纵深组合

## 速查关键词

注入脚本 / 伪造请求 / Cookie SameSite

## 正面示范

XSS 是把恶意脚本注入页面：存储型把脚本写进数据库（如评论区），反射型藏在 URL 参数里，所有人都执行攻击者的代码。防御核心是不让数据当代码执行：输出按 HTML/属性/JS 上下文转义，富文本走白名单过滤，再用 CSP 兜底。CSRF 是借用户的登录态伪造请求：用户在 A 站登录着，访问恶意 B 站时 B 偷偷向 A 发请求，Cookie 会自动带上。防御是让"第三方站点发不出有效请求"：SameSite Cookie、CSRF Token 校验、校验 Origin/Referer。两者经常组合防护，不能只做其一。

## 反面示范

XSS 是跨站脚本攻击，CSRF 是跨站请求伪造，都要做好安全防护，比如过滤输入和验证 token。

## 避坑提醒

- 只会背全称，说不清两者攻击对象不同：一个是注入执行，一个是借身份
- 以为前端过滤就够，不知道存储型 XSS 的源头在服务端入库
- 不知道 SameSite 属性，只背 CSRF Token

## 追问链

- **问**：HttpOnly 防 XSS 吗？
  - **怎么接**：只防 Cookie 被 JS 读走，防不了脚本执行本身
- **问**：token 放 localStorage 放 Cookie 哪个好？
  - **怎么接**：localStorage 有 XSS 读取风险，Cookie 配 HttpOnly+SameSite 是主流
