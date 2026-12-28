/**
 * 简历体检 · 编排与打分
 *
 * 打分四条硬规则（都为「同一份简历永远同一个分数」服务）：
 * 1) 每个维度按「命中权重 / 该维度总权重」折算，与简历长短无关；
 * 2) 同一个问题只扣一次；
 * 3) 关键项（无经历、零量化、满篇空话、弱动词刷屏、缺联系方式）命中 2 条以上
 *    直接封顶总分——这类问题不是「减几分」，而是「还不能投」；
 * 4) 全程纯函数，不联网、不调用模型，简历文本不出手机。
 */
import { AUDIT_RULES, CRITICAL_RULES, DIMENSIONS, SEVERITY_FACTOR } from './rules';
import type { AuditContext, AuditRule } from './rules';
import { segmentResume } from './segment';
import { buildStats } from './stats';
import { countChars, normalizeResume } from './text';
import type {
  AuditIssue,
  AuditResult,
  Audience,
  DimensionScore,
  IssueSeverity,
  TemplateHint,
} from './types';

const SEVERITY_RANK: Record<IssueSeverity, number> = { fatal: 0, major: 1, minor: 2 };

/** 正面反馈的优先展示顺序：先讲「内容底子好」，再讲格式 */
const PASS_PRIORITY = [
  'metric-thin',
  'first-line-no-metric',
  'weak-verb-heavy',
  'strong-verb-none',
  'filler-heavy',
  'filler-some',
  'no-experience',
  'no-education',
  'no-skill',
  'no-phone',
  'jd-coverage-low',
];

const TECH_WORDS = [
  'python', 'java', 'javascript', 'golang', 'c++', '前端', '后端', '算法', '测试',
  '运维', '数据开发', '全栈', '客户端', 'android', 'ios', 'react', 'vue', '研发',
  '开发工程师', '机器学习', '深度学习', '大模型', '数据分析',
];
const PRODUCT_WORDS = ['产品', '运营', '增长', '用户', '内容', '活动', '市场', '品牌', '电商', '新媒体', '私域'];
const FMCG_WORDS = ['快消', '管培', '供应链', '渠道', '销售', '采购', '门店', '零售'];
const SOE_WORDS = ['国企', '央企', '银行', '事业单位', '公务员', '体制内', '国有'];
const SWITCH_WORDS = ['转行', '跨专业', '自学', '零基础', '转型', '非科班'];

function hitWords(text: string, words: string[]): number {
  const lower = text.toLowerCase();
  return words.reduce((n, w) => (lower.includes(w) ? n + 1 : n), 0);
}

/** 按内容特征挑一套模板，作为「发现问题后」的下一步动作 */
export function pickTemplate(raw: string, audience: Audience): TemplateHint {
  const lower = raw.toLowerCase();
  const letters = (raw.match(/[A-Za-z]/g) || []).length;
  const total = countChars(raw) || 1;
  const englishRatio = letters / total;
  const isCampus = audience !== 'social';

  if (englishRatio > 0.5) {
    return { id: 'res-global', title: '外企英文简历', reason: '内容以英文为主，直接用英文版式更合适' };
  }
  if (hitWords(lower, SWITCH_WORDS) >= 2) {
    return { id: 'res-switch', title: '转行简历', reason: '有转行/自学信号，这套版式专门处理可迁移能力' };
  }
  if (hitWords(lower, SOE_WORDS) >= 1) {
    return { id: 'res-soe-bank', title: '国企银行版', reason: '目标偏体制内，这套版式补了政治面貌、籍贯等必备字段' };
  }
  if (hitWords(lower, TECH_WORDS) >= 2) {
    return isCampus
      ? { id: 'res-tech-campus', title: '技术研发（校招）', reason: '技术岗校招，按「技能栈 + 项目 + 开源」组织' }
      : { id: 'res-tech-social', title: '技术社招', reason: '技术岗社招，突出技术深度与业务结果' };
  }
  if (hitWords(lower, PRODUCT_WORDS) >= 2) {
    return isCampus
      ? { id: 'res-product-ops', title: '互联网产品运营（校招）', reason: '产品/运营方向，把数据结果放到每段最前面' }
      : { id: 'res-po-social', title: '产品运营社招', reason: '产品/运营社招，强调项目体量与复用价值' };
  }
  if (hitWords(lower, FMCG_WORDS) >= 2) {
    return { id: 'res-fmcg', title: '快消管培', reason: '快消/管培方向，突出校园领导力与商业敏感度' };
  }
  return isCampus
    ? { id: 'res-campus', title: '校招通用', reason: '通用校招版式，结构最稳，适合大多数行业' }
    : { id: 'res-social-general', title: '社招通用', reason: '通用社招版式，按「公司-职责-战绩」组织' };
}

function buildDimensionScores(issues: AuditIssue[], applied: AuditRule[]): DimensionScore[] {
  return DIMENSIONS.map((dim) => {
    const dimRules = applied.filter((r) => r.dimension === dim.key);
    const dimIssues = issues.filter((i) => i.dimension === dim.key);
    const weightTotal = dimRules.reduce((s, r) => s + r.weight, 0) || 1;

    let lost = 0;
    const counted = new Set<string>();
    for (const issue of dimIssues) {
      if (counted.has(issue.id)) continue;
      counted.add(issue.id);
      const rule = dimRules.find((r) => r.id === issue.id);
      if (!rule) continue;
      lost += rule.weight * SEVERITY_FACTOR[issue.severity];
    }

    const ratio = Math.min(1, lost / weightTotal);
    const score = Math.max(0, Math.round(dim.max * (1 - ratio)));
    const passed = Math.max(0, dimRules.length - counted.size);

    let note = '这一项没问题';
    if (dimIssues.some((i) => i.severity === 'fatal')) note = '有硬伤，优先处理';
    else if (dimIssues.length >= 3) note = '问题比较集中';
    else if (dimIssues.length > 0) note = '还有提升空间';

    return { key: dim.key, label: dim.label, score, max: dim.max, passed, total: dimRules.length, note };
  });
}

function buildHeadline(
  grade: AuditResult['grade'],
  fatalCount: number,
  criticalHits: number,
  top: AuditIssue | undefined,
): string {
  if (!top) return '四项检查都过了，可以放心投递。';
  if (criticalHits >= 2) {
    return `先别投：有 ${criticalHits} 处硬伤会直接筛掉你，最要紧的是「${top.title}」。`;
  }
  if (fatalCount > 0) return `还有 ${fatalCount} 处硬伤要先补：${top.title}。`;
  if (grade === 'A') return '四项检查基本过关，剩下的都是打磨项，可以放心投了。';
  if (grade === 'B') return `再改两三条就能到「可直接投」：${top.title}。`;
  if (grade === 'C') return `有 ${fatalCount} 处硬伤，HR 初筛最可能卡在：${top.title}。`;
  return `建议重写：${top.title}，这一条决定 HR 会不会往下看。`;
}

/** 体检主入口 */
export function auditResume(raw: string, jd = '', audience: Audience = 'fresh'): AuditResult {
  const text = normalizeResume(raw);
  const seg = segmentResume(text);
  const stats = buildStats(seg, jd, audience);
  const ctx: AuditContext = { raw: text, seg, stats };

  const applied: AuditRule[] = [];
  const issues: AuditIssue[] = [];

  for (const rule of AUDIT_RULES) {
    if (rule.applicable && !rule.applicable(ctx)) continue;
    applied.push(rule);
    const hit = rule.check(ctx);
    if (hit) issues.push(hit);
  }

  const dimensions = buildDimensionScores(issues, applied);
  let score = dimensions.reduce((s, d) => s + d.score, 0);

  // 关键项封顶：命中 2 条以上，说明「还不能投」
  const criticalHits = issues.filter((i) => CRITICAL_RULES.indexOf(i.id) >= 0).length;
  // 贴了 JD 却没对上关键词：补词就能解决，但不能再给 A
  if (issues.some((i) => i.id === 'jd-coverage-low')) score = Math.min(score, 84);
  if (criticalHits >= 2) score = Math.min(score, 64);
  if (criticalHits >= 3) score = Math.min(score, 50);
  if (criticalHits >= 4) score = Math.min(score, 42);
  score = Math.max(0, Math.min(100, Math.round(score)));

  const fatalCount = issues.filter((i) => i.severity === 'fatal').length;

  let grade: AuditResult['grade'] = 'D';
  let gradeLabel = 'D · 建议重写';
  if (score >= 88) {
    grade = 'A';
    gradeLabel = fatalCount > 0 ? 'A · 补掉硬伤就能投' : 'A · 可以直接投';
  } else if (score >= 72) {
    grade = 'B';
    gradeLabel = 'B · 小改就能投';
  } else if (score >= 50) {
    grade = 'C';
    gradeLabel = 'C · 会被筛掉';
  }

  const weightOf = (id: string) => applied.find((r) => r.id === id)?.weight || 0;
  const sorted = [...issues].sort((a, b) => {
    const ra = SEVERITY_RANK[a.severity];
    const rb = SEVERITY_RANK[b.severity];
    if (ra !== rb) return ra - rb;
    return weightOf(b.id) - weightOf(a.id);
  });

  const hitIds = new Set(issues.map((i) => i.id));
  const passById = new Map(applied.map((r) => [r.id, r]));
  const passes: string[] = [];
  for (const id of PASS_PRIORITY) {
    const rule = passById.get(id);
    if (rule && !hitIds.has(id) && passes.length < 4) passes.push(rule.pass);
  }

  // 内容太短时不吹「做对了什么」——那只是没内容可错
  if (stats.chars < 100) passes.length = 0;

  return {
    score,
    grade,
    gradeLabel,
    headline: buildHeadline(grade, fatalCount, criticalHits, sorted[0]),
    dimensions,
    issues: sorted,
    topIssues: sorted.slice(0, 3),
    passes,
    checkedCount: applied.length,
    stats,
    segments: seg.segments,
    templateHint: pickTemplate(text, audience),
  };
}
