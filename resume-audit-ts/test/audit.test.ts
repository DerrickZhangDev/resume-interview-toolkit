/**
 * 简历体检 · 回归测试
 * 运行: npx tsx scripts/test-audit.ts
 *
 * 最要紧的一条是「before 必须是用户原文的子串」——它拦住的是产品事故：
 * 规则里写死一段示例文案，界面标成「改前」，用户会以为系统在编造他的简历。
 */

import { auditResume } from '../src/index';
import type { AuditResult } from '../src/index';

let passed = 0;
let failed = 0;

function assert(condition: boolean, name: string, extra?: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}${extra ? ' —— ' + extra : ''}`);
  }
}

function section(name: string) {
  console.log(`\n${name}`);
}

/** 忽略空白与省略号后比较，允许 clip 截断 */
function loose(s: string): string {
  return s.replace(/[…\s]/g, '');
}

const TECH_RESUME = `张明
求职意向：后端开发工程师（校招）
电话：138-0013-8000 ｜ 邮箱：zhangming@example.com ｜ GitHub：github.com/zm
教育背景
华中科技大学  计算机科学与技术 本科 · 2022.09 – 2026.06
· GPA 3.7/4.0（专业前 12%）；核心课程：数据结构、操作系统、计算机网络
实习经历
某互联网公司·电商中台  后端开发实习生（Go） · 2025.03 – 2025.09
· 参与订单履约服务重构，把「超时未履约」扫描改成分片并发（Redis Zset + 协程池），单批耗时 45min → 6min
· 编写库存预热脚本与压测方案（JMeter），峰值 QPS 8200，推动 3 处慢 SQL 优化，P99 从 820ms 降至 95ms
项目经历
分布式短链接平台（个人项目）  独立开发 · 2024.09 – 2025.01
· Go + MySQL + Redis + Kafka；设计发号器与双层缓存，支撑压测 1.2 万 QPS，缓存命中率 99.2%
专业技能
· 语言：Go（熟练）、Java（熟练）、Python（熟悉）、SQL`;

const WEAK_RESUME = `李华
电话：139-0013-9000 ｜ 邮箱：lihua@example.com
教育背景
某某大学 工商管理 本科 · 2021.09 – 2025.06
实习经历
某某公司 运营实习生 · 2024.03 – 2024.06
· 负责日常内容发布
· 参与活动策划
· 协助团队完成数据整理
自我评价
本人认真负责、抗压能力强、学习能力强，具备良好的团队协作精神，善于沟通，吃苦耐劳。`;

const EMPTY_RESUME = `王五
电话：137-0013-7000
教育背景
某大学 本科 · 2020.09 – 2024.06`;

/** 铁律：任何 before 都必须能在原文里找到 */
function assertBeforeIsReal(r: AuditResult, raw: string, label: string) {
  const pool = loose(raw);
  const fakes = r.issues
    .filter((i) => i.before && !pool.includes(loose(i.before as string)))
    .map((i) => `${i.id}: ${i.before}`);
  assert(fakes.length === 0, `${label} · 所有「你的原文」都能在简历里找到`, fakes.join(' | '));
}

section('1. 铁律：before 不能是写死的示例');
const tech = auditResume(TECH_RESUME, '', 'campus');
const weak = auditResume(WEAK_RESUME, '', 'fresh');
const empty = auditResume(EMPTY_RESUME, '', 'campus');
assertBeforeIsReal(tech, TECH_RESUME, '技术简历');
assertBeforeIsReal(weak, WEAK_RESUME, '弱动词简历');
assertBeforeIsReal(empty, EMPTY_RESUME, '空简历');

section('2. 缺内容类规则不给「你的原文」');
const noEducation = auditResume(`张明\n电话：138-0013-8000\n技能：Go、Java`, '', 'campus');
const absent = noEducation.issues.find((i) => i.id === 'no-education');
assert(!!absent, '缺教育背景时命中 no-education');
assert(!absent?.before, '缺教育背景时不显示「改前」原文');
assert(!!absent?.after, '仍然给「示范写法」');
assertBeforeIsReal(noEducation, '张明\n电话：138-0013-8000\n技能：Go、Java', '缺栏简历');

section('3. 「每段第一行没数字」不再误报标准排版');
const firstLine = tech.issues.find((i) => i.id === 'first-line-no-metric');
assert(!firstLine, '公司/职位行带日期、首条要点有数字时判定通过', firstLine?.title);
assert(tech.passes.some((p) => p.includes('战果数字')), '正面反馈里出现「战果数字」');
assert(tech.issues.find((i) => i.id === 'first-line-no-metric') === undefined, '无该条误报');

const weakFirst = auditResume(
  `李华\n电话：139-0013-9000\n实习经历\n某公司 运营实习生 · 2024.03 – 2024.06\n· 负责日常内容发布\n· 参与活动策划`,
  '',
  'fresh',
);
const weakFirstIssue = weakFirst.issues.find((i) => i.id === 'first-line-no-metric');
assert(!!weakFirstIssue, '首条要点确实没数字时仍然命中');
assert(
  !!weakFirstIssue?.before && weakFirstIssue.before.includes('负责日常内容发布'),
  '「你的原文」摘到的是真实那一条',
  weakFirstIssue?.before,
);

section('4. 分数梯度与等级');
assert(tech.score > weak.score, `好简历分数高于弱简历（${tech.score} > ${weak.score}）`);
assert(tech.score >= 88, `技术简历达到 A 档（${tech.score}）`);
assert(weak.score < 72, `弱简历低于 B 档（${weak.score}）`);
assert(empty.score <= 64, `几乎没内容的简历被封顶（${empty.score}）`);

section('5. 有硬伤时不说「可以放心投」');
assert(
  tech.issues.some((i) => i.severity === 'fatal') ? !tech.headline.includes('可以放心投') : true,
  '存在致命项时结论文案不忽悠',
  tech.headline,
);
assert(tech.gradeLabel.includes('补掉硬伤') || !tech.issues.some((i) => i.severity === 'fatal'), '等级标签与硬伤一致', tech.gradeLabel);

section('6. 稳定与保护');
const again = auditResume(TECH_RESUME, '', 'campus');
assert(again.score === tech.score, '同一份简历两次得分相同（纯函数）');
assert(again.issues.length === tech.issues.length, '问题条数稳定');
const short = auditResume('张三\n电话：138-0013-8000', '', 'fresh');
assert(short.passes.length === 0, '不足 100 字时不吹「做对了什么」');
const jdLow = auditResume(TECH_RESUME, '岗位要求：熟悉 Python 数据分析、Tableau 看板、SQL 建模、A/B 测试、用户增长', 'campus');
assert(jdLow.score <= 84, `JD 覆盖率低时封顶 84（${jdLow.score}）`);

console.log(`\n通过 ${passed} 项，失败 ${failed} 项`);
if (failed > 0) process.exit(1);
