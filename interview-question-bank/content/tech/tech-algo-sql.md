---
id: tech-algo-sql
type: question
dimension: tech
difficulty: 2
source: "SQL 标准 + 主流数仓（Hive / BigQuery）公开文档"
level: [campus, junior]
version: v1.0.0
---
# 写 SQL：取出每个分组里排名前 N 的记录
## 面试官想听什么

数据岗的必考题。能否想到窗口函数，是"会写查询"和"会做数据分析"的分界。

## 回答框架

ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...) 后在外层过滤

## 速查关键词

窗口函数 / row_number vs rank / 去重

## 正面示范

先在内层用窗口函数打序号：SELECT *, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn FROM emp，然后在外层 WHERE rn <= 3 过滤。要注意 row_number 会强行给唯一序号，如果同薪的人想并列进入前 3，应该改用 RANK()（会跳号）或 DENSE_RANK()（不跳号），这个区别要在答的时候主动讲清楚。

## 反面示范

可以用 GROUP BY 分组之后 ORDER BY salary 然后用 LIMIT 3。

## 避坑提醒

- GROUP BY + LIMIT 只能拿到全表前 3，拿不到每组前 3
- 分不清 ROW_NUMBER / RANK / DENSE_RANK 的并列与跳号差异
- 忘了窗口函数在聚合前执行，想在 WHERE 里直接引用会报错

## 追问链

- **问**：数据量上亿时这个查询怎么优化？
  - **怎么接**：分区裁剪 + 预聚合 + 合适的分布键
- **问**：窗口函数和 GROUP BY 的执行顺序？
  - **怎么接**：WHERE → GROUP BY → 窗口函数 → ORDER BY
