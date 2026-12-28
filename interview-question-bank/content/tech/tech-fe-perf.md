---
id: tech-fe-perf
type: question
dimension: tech
difficulty: 3
source: "Google Web Vitals / Core Web Vitals 官方指标"
level: [junior, mid]
version: v1.0.0
---
# 页面加载很慢，你怎么定位和解决？
## 面试官想听什么

面试官想知道你是"猜"还是"量"。开口就答加缓存的人是初级，先答看指标、看火焰图、分层治理的人是中级以上。

## 回答框架

先量化 → 再分层（网络 / 资源 / 渲染 / JS 执行）→ 逐个击破

## 速查关键词

LCP / CLS / 关键渲染路径

## 正面示范

先用 Lighthouse 和线上 Web Vitals 数据定位短板：如果 LCP 差，通常是首屏图片或阻塞渲染的 CSS；这时把 hero 图改 preload + WebP，CSS 做内联首屏样式。如果 CLS 差，是图片/广告没占好位，补 width/height 或 aspect-ratio。JS 体积大就做路由级 code split 和 tree shaking，并把长任务拆小块。上线后要用 RUM 持续监控，而不是只看本地一次跑分。

## 反面示范

慢的话可以加 CDN，把静态资源压缩一下，图片用懒加载，还有就是尽量少写代码。

## 避坑提醒

- 不分指标就给方案，"加 CDN"解决不了 JS 长任务
- 只讲手段不讲度量方式
- 优化完没有回归验证，说不出怎么证明有效

## 追问链

- **问**：LCP 和 FCP 的区别？
  - **怎么接**：一个是最大内容、一个是首次内容，关注的用户感知不同
- **问**：长任务怎么拆？
  - **怎么接**：yield to main thread，await scheduler.yield() 或 MessageChannel
