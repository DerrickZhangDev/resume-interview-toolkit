/**
 * 简历体检 · 类型定义
 *
 * 设计原则：体检结果必须是「可解释的」——每条问题都带具体数据（出现了几次、
 * 多少字、哪一行），这是规则引擎相对 AI 的核心优势，也是用户愿意相信分数的原因。
 */

/** 四大体检维度 */
export type AuditDimension = 'structure' | 'substance' | 'clarity' | 'fit';

/** 问题严重度：致命 = HR 会因此筛掉；重要 = 减分；建议 = 打磨项 */
export type IssueSeverity = 'fatal' | 'major' | 'minor';

/** 求职者身份：决定字数基线、模板推荐与部分规则是否适用 */
export type Audience = 'campus' | 'fresh' | 'social';

export interface AuditIssue {
  id: string;
  dimension: AuditDimension;
  severity: IssueSeverity;
  /** 一句话说清问题（页面主标题） */
  title: string;
  /** 具体数据，让用户信服（"出现 7 次""1800 字里只有 2 个数字"） */
  detail: string;
  /** 怎么改，给动作而非评价 */
  fix: string;
  /** 命中的原文片段（规则引擎能精确定位，这里直接摘出来） */
  before?: string;
  /** 改写示范 */
  after?: string;
}

/** 简历分段槽位 */
export type SegmentKey = 'basic' | 'education' | 'experience' | 'project' | 'skill' | 'selfEval' | 'other';

export interface ResumeSegment {
  key: SegmentKey;
  label: string;
  lines: string[];
  text: string;
  chars: number;
}

export interface SegmentResult {
  segments: ResumeSegment[];
  /** 是否识别到任何栏目标题；否则全文按一段处理 */
  hasHeading: boolean;
  text: string;
  chars: number;
  lines: string[];
}

export interface ResumeStats {
  /** 去空白后的字符数 */
  chars: number;
  lineCount: number;
  /** 分点（bullet）条数 */
  bulletCount: number;
  /** 量化数字个数（已排除日期） */
  quantifierCount: number;
  /** 每 100 字的量化密度 */
  quantifierPer100: number;
  weakVerbCount: number;
  strongVerbCount: number;
  weakVerbDetail: Array<{ word: string; count: number }>;
  /** 出现最多的动词（弱+强合并），用于判断「负责」刷屏 */
  topVerb: { word: string; count: number } | null;
  weCount: number;
  iCount: number;
  /** 命中的空话词（去重） */
  fillerWords: string[];
  fillerHitCount: number;
  /** 「精通」出现次数 */
  masterCount: number;
  /** 日期写法种类数（2024.03 / 2024-3 / 2024年3月） */
  dateStyleCount: number;
  hasMonth: boolean;
  /** 脱敏后的手机号，空串表示未识别到 */
  phone: string;
  email: string;
  emailKind: 'professional' | 'casual' | 'none';
  audience: Audience;
  /** 经历段被识别的经历块数（以带日期的行起算） */
  experienceBlocks: number;
  /** 首条要点没有数字的经历块数 */
  noMetricExperienceBlocks: number;
  /** 上面这些块的第一条要点原文（最多 3 条），供规则引用真实片段 */
  noMetricBlockLines: string[];
  /** 含弱动词的行（按命中数降序，最多 2 条） */
  weakVerbLines: string[];
  /** 含「我们」的行（最多 2 条） */
  weLines: string[];
  /** 含空话词最多的行（最多 2 条） */
  fillerLines: string[];
  /** 含程度词的行（最多 2 条） */
  degreeLines: string[];
  /** 全文第一条没有任何数字的长句，供「零量化」规则引用 */
  sampleNoMetricLine: string;
  longestBullet: { text: string; chars: number } | null;
  maxBulletsInSegment: number;
  longestParagraph: { text: string; chars: number } | null;
  avgSentenceChars: number;
  degreeWords: string[];
  /** JD 关键词覆盖率 0-1，未提供 JD 时为 -1 */
  jdCoverage: number;
  jdMissing: string[];
  hasJd: boolean;
}

export interface DimensionScore {
  key: AuditDimension;
  label: string;
  score: number;
  max: number;
  /** 该维度通过的检查项数 / 适用项数 */
  passed: number;
  total: number;
  /** 一句话点评 */
  note: string;
}

export interface TemplateHint {
  id: string;
  title: string;
  reason: string;
}

export interface AuditResult {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  gradeLabel: string;
  /** 顶部一句话结论 */
  headline: string;
  dimensions: DimensionScore[];
  issues: AuditIssue[];
  /** 最致命的 3 条，结果页首屏展示 */
  topIssues: AuditIssue[];
  /** 做对了什么（只批评会打击用户，必须给正反馈） */
  passes: string[];
  /** 实际跑了多少项检查 */
  checkedCount: number;
  stats: ResumeStats;
  segments: ResumeSegment[];
  templateHint: TemplateHint | null;
}
