---
id: tech-be-mvcc
type: question
dimension: tech
difficulty: 3
source: "MySQL InnoDB 官方文档（锁与事务章节）"
level: [junior, mid]
version: v1.1.0
---
# MySQL 的事务隔离级别有哪些？InnoDB 怎么实现的？
## 面试官想听什么

数据库面试的地基题。能讲到 ReadView 和 undo log 的人，排查死锁和数据不一致时才有工具。

## 回答框架

并发问题谱系 → 隔离级别 → MVCC 与锁的实现分工

## 速查关键词

MVCC / ReadView / 间隙锁

## 正面示范

并发读会带来脏读、不可重复读、幻读，隔离级别从读未提交到串行化逐级解决。InnoDB 默认可重复读，靠 MVCC 实现：每行带隐藏的事务 id 和回滚指针，读时依据 ReadView 判断该版本对自己是否可见，从而做到不加锁的一致性读。但 RR 并不能完全消除幻读——当前读（for update、update）要靠临键锁（行锁 + 间隙锁）锁住范围。实践中要理解：快照读走 MVCC，当前读走锁，混用时要小心死锁，InnoDB 会自动检测并回滚代价小的事务。

## 反面示范

有四种隔离级别，MySQL 默认是可重复读，能防止脏读，InnoDB 性能好所以大家都用它。

## 避坑提醒

- 说不出 MVCC 的实现要点：版本链 + ReadView 可见性判断
- 以为可重复读完全解决幻读，不知道当前读要靠间隙锁
- 没提 undo log 支撑回滚和一致性读

## 追问链

- **问**：update 语句是快照读还是当前读？
  - **怎么接**：当前读，读到最新已提交版本并加锁
- **问**：线上死锁怎么排查？
  - **怎么接**：show engine innodb status 看 LATEST DETECTED DEADLOCK
