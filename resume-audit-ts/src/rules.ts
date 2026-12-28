/**
 * 简历体检 · 规则层
 *
 * 29 条规则，分四个维度：结构 / 硬度 / 表达 / 匹配。
 * 每条规则只回答一个问题，且必须能报出确切数字——这是「规则引擎」相对大模型的
 * 优势：同一份简历永远同一个分数、能指出第几条、能在手机上离线算、简历不出本机。
 *
 * 严重度三档：fatal（HR 会因此筛掉）/ major（明显减分）/ minor（打磨项）。
 *
 * 铁律：issue.before 必须是用户原文的切片（只从 stats 的 *Lines 字段取），
 * 没有原文可引用的规则就不给 before。写死示例会被用户当成「系统在编我的简历」。
 */
import { RE_TARGET_ROLE } from './lexicon';
import { hasSegment, segmentText } from './segment';
import { clip } from './text';
import type { AuditDimension, AuditIssue, IssueSeverity, ResumeStats, SegmentResult } from './types';

export interface AuditContext {
  raw: string;
  seg: SegmentResult;
  stats: ResumeStats;
}

export interface AuditRule {
  id: string;
  dimension: AuditDimension;
  severity: IssueSeverity;
  weight: number;
  /** 不适用的规则不计入分母（例如没贴 JD 就不算匹配项） */
  applicable?: (ctx: AuditContext) => boolean;
  check: (ctx: AuditContext) => AuditIssue | null;
  /** 通过时展示的正面表述，让用户知道哪里做对了 */
  pass: string;
}

const STRUCTURE: AuditRule[] = [
  {
    id: 'no-education',
    dimension: 'structure',
    severity: 'fatal',
    weight: 7,
    check: ({ seg }) =>
      hasSegment(seg, 'education')
        ? null
        : {
            id: 'no-education',
            dimension: 'structure',
            severity: 'fatal',
            title: '没有识别到「教育背景」这一栏',
            detail: '校招简历里 HR 第一眼找的就是学校、专业、学历、毕业时间，缺了这一段会被直接跳过。',
            fix: '单独起一行「教育背景」，按「学校 · 专业 · 学历 · 起止时间」写，成绩好可补排名或 GPA。',
            after: '教育背景\nXX大学 · 专业 · 本科 · 2020.09–2024.06\n· 排名/绩点（如：专业前 10%，GPA 3.7/4.0）',
          },
    pass: '有清晰的教育背景栏',
  },
  {
    id: 'no-experience',
    dimension: 'structure',
    severity: 'fatal',
    weight: 8,
    check: ({ seg }) =>
      hasSegment(seg, 'experience') || hasSegment(seg, 'project')
        ? null
        : {
            id: 'no-experience',
            dimension: 'structure',
            severity: 'fatal',
            title: '整份简历没有「经历」这一栏',
            detail: '教育、技能之外，HR 最想看的是你实际做过什么。没有经历段，等于让面试官只能靠自我评价判断你。',
            fix: '起一栏「实习经历」或「项目经历」，每段写清：谁（公司/项目）+ 什么时候 + 你做了什么 + 拿到了什么结果。',
            after: '实习经历\nXX公司 · 岗位（2024.03–2024.06）\n· 做了什么 + 怎么做的 + 数字结果（如：把 X 从 A 降到 B）',
          },
    pass: '有可查证的实习/项目经历',
  },
  {
    id: 'no-skill',
    dimension: 'structure',
    severity: 'major',
    weight: 3,
    check: ({ seg }) =>
      hasSegment(seg, 'skill')
        ? null
        : {
            id: 'no-skill',
            dimension: 'structure',
            severity: 'major',
            title: '没有技能/证书栏',
            detail: '技能是简历里唯一能被快速比对的硬指标，缺了它 HR 无法在几秒内判断你是否匹配。',
            fix: '加一栏「技能证书」，按「熟练 / 掌握 / 了解」分级列出工具、语言、证书，与 JD 关键词对齐。',
            after: '技能：XX（熟练）、XX（掌握）、XX（了解）\n证书：XX（如：英语六级、职业资格）',
          },
    pass: '列出了具体技能与证书',
  },
  {
    id: 'too-short',
    dimension: 'structure',
    severity: 'major',
    weight: 6,
    check: ({ stats }) =>
      stats.chars >= 400
        ? null
        : {
            id: 'too-short',
            dimension: 'structure',
            severity: 'major',
            title: `内容偏少，全文仅 ${stats.chars} 字`,
            detail: '低于 400 字时，通常只写了框架没写内容，HR 会判断「没东西可写」。一页简历的合理区间是 600-1200 字。',
            fix: '优先补经历段：每段经历补到 3 条要点，每条写清动作 + 方法 + 结果。',
          },
    pass: '内容量足够撑起一页',
  },
  {
    id: 'too-long',
    dimension: 'structure',
    severity: 'minor',
    weight: 3,
    check: ({ stats }) =>
      stats.chars <= 1800
        ? null
        : {
            id: 'too-long',
            dimension: 'structure',
            severity: 'minor',
            title: `篇幅偏长，全文 ${stats.chars} 字`,
            detail: '超过 1800 字通常意味着写了两页以上。HR 初筛平均只给 6-10 秒，超出部分基本不会被读到。',
            fix: '压到一页：删掉自我评价里的形容词、合并同类要点、把最久远或最不相关的经历缩成一行。',
          },
    pass: '篇幅控制在一页范围内',
  },
  {
    id: 'selfeval-bloat',
    dimension: 'structure',
    severity: 'minor',
    weight: 2,
    check: ({ seg, stats }) => {
      const selfChars = segmentText(seg, 'selfEval').length;
      if (!selfChars || stats.chars === 0) return null;
      const ratio = selfChars / stats.chars;
      if (ratio <= 0.3) return null;
      return {
        id: 'selfeval-bloat',
        dimension: 'structure',
        severity: 'minor',
        title: `自我评价占了全文 ${Math.round(ratio * 100)}%`,
        detail: '自我评价是最容易被 HR 跳过的部分，篇幅占比过高会挤占经历的位置。',
        fix: '压到 2-3 行，只留「几年什么经验 + 最硬的一件事 + 求职方向」，其余删掉。',
      };
    },
    pass: '自我评价篇幅克制',
  },
  {
    id: 'no-bullet',
    dimension: 'structure',
    severity: 'major',
    weight: 4,
    check: ({ stats }) =>
      stats.bulletCount > 0
        ? null
        : {
            id: 'no-bullet',
            dimension: 'structure',
            severity: 'major',
            title: '全文没有一条分点，全是成段叙述',
            detail: '没有任何 • / - / 1. 分点符号。成段文字在 6 秒扫读里几乎不会被读到第二句。',
            fix: '每段经历拆成 2-4 条分点，一条只讲一件事，每条控制在 40 字以内。',
            before: stats.longestParagraph ? clip(stats.longestParagraph.text, 90) : undefined,
            after: '· 动作 + 方法 + 数字结果\n· 动作 + 方法 + 数字结果',
          },
    pass: '经历用了分点结构，便于扫读',
  },
  {
    id: 'no-target-role',
    dimension: 'structure',
    severity: 'minor',
    weight: 2,
    check: ({ raw }) =>
      RE_TARGET_ROLE.test(raw)
        ? null
        : {
            id: 'no-target-role',
            dimension: 'structure',
            severity: 'minor',
            title: '没写求职意向',
            detail: '顶层没有「求职意向 / 应聘岗位」。HR 拿到简历第一件事是确认你投的是哪个岗。',
            fix: '在姓名下方加一行：求职意向 · 岗位名称 · 城市 · 到岗时间。',
          },
    pass: '写明了求职意向',
  },
];

const SUBSTANCE: AuditRule[] = [
  {
    id: 'metric-none',
    dimension: 'substance',
    severity: 'fatal',
    weight: 12,
    check: ({ stats }) =>
      stats.quantifierCount >= 2
        ? null
        : {
            id: 'metric-none',
            dimension: 'substance',
            severity: 'fatal',
            title: `全文只有 ${stats.quantifierCount} 处数字`,
            detail: '没有数字就没有可信度。HR 判断「这件事你做到什么程度」唯一能抓的就是数量、比例、金额、时长。',
            fix: '每段经历至少补 1 个数字：多少人 / 多少次 / 多少天 / 提升了百分之几。没有精确数据就写规模与频次。',
            before: stats.sampleNoMetricLine ? clip(stats.sampleNoMetricLine, 90) : undefined,
            after: '同一句补成：动作 + 对象 + 数字结果（多少人 / 多少次 / 从 A 到 B）',
          },
    pass: '有具体数字支撑成果',
  },
  {
    id: 'metric-thin',
    dimension: 'substance',
    severity: 'major',
    weight: 5,
    applicable: ({ stats }) => stats.quantifierCount >= 2,
    check: ({ stats }) => {
      if (stats.quantifierPer100 >= 0.4) return null;
      return {
        id: 'metric-thin',
        dimension: 'substance',
        severity: 'major',
        title: `数字偏少：每 100 字只有 ${stats.quantifierPer100} 个`,
        detail: `全文 ${stats.chars} 字里有 ${stats.quantifierCount} 处数字。健康的密度是每 100 字 0.6 个以上。`,
        fix: '优先给「结果句」补数字，动作句可以不加。一条要点里有一个数字就够。',
      };
    },
    pass: '数字密度达标',
  },
  {
    id: 'first-line-no-metric',
    dimension: 'substance',
    severity: 'major',
    weight: 4,
    applicable: ({ stats }) => stats.experienceBlocks > 0,
    check: ({ stats }) => {
      if (stats.noMetricExperienceBlocks <= 0) return null;
      return {
        id: 'first-line-no-metric',
        dimension: 'substance',
        severity: 'major',
        title: `${stats.experienceBlocks} 段经历里有 ${stats.noMetricExperienceBlocks} 段第一条要点没有数字`,
        detail: 'HR 扫读时只看每段开头那一条。开头没数字，这段基本等于没写。',
        fix: '把最硬的成果提到每段第一条要点，写成「一句话战果」，细节放后面的分点。',
        before: stats.noMetricBlockLines.length > 0 ? clip(stats.noMetricBlockLines[0], 90) : undefined,
        after: '· 动作 + 方法 + 数字结果（把这段最硬的一条挪到最前面）',
      };
    },
    pass: '每段开头都有战果数字',
  },
  {
    id: 'weak-verb-heavy',
    dimension: 'substance',
    severity: 'major',
    weight: 10,
    check: ({ stats }) => {
      if (stats.weakVerbCount < 5) return null;
      const top = stats.weakVerbDetail
        .slice(0, 3)
        .map((x) => `「${x.word}」${x.count} 次`)
        .join('、');
      return {
        id: 'weak-verb-heavy',
        dimension: 'substance',
        severity: 'major',
        title: `弱动词共出现 ${stats.weakVerbCount} 次（${top}）`,
        detail: '「负责 / 参与 / 协助」只说明你出现过，不说明你做出了什么，是简历里最典型的「写了等于没写」。',
        fix: '换成能体现动作强度的词：主导 / 搭建 / 推动 / 优化 / 落地 / 交付。若确实只是配合，就写清你负责的那一小块。',
        before: stats.weakVerbLines.length > 0 ? clip(stats.weakVerbLines[0], 90) : undefined,
        after: '把「负责」换成「主导 / 搭建 / 推动 / 优化」，后面再补一句结果数字',
      };
    },
    pass: '动词有力度，不只是「负责」',
  },
  {
    id: 'strong-verb-none',
    dimension: 'substance',
    severity: 'major',
    weight: 4,
    check: ({ stats }) =>
      stats.strongVerbCount > 0
        ? null
        : {
            id: 'strong-verb-none',
            dimension: 'substance',
            severity: 'major',
            title: '全文没有一个强动词',
            detail: '没有出现「主导 / 搭建 / 推动 / 优化 / 落地 / 交付」这类词，读起来像岗位说明书而不是你的战绩。',
            fix: '挑 2-3 条最重要的要点，把开头动词换成强动词，并补上你独立决策的那部分。',
          },
    pass: '用了强动词体现主导性',
  },
  {
    id: 'verb-monotone',
    dimension: 'substance',
    severity: 'minor',
    weight: 3,
    applicable: ({ stats }) => stats.topVerb !== null,
    check: ({ stats }) => {
      const top = stats.topVerb;
      if (!top || top.count < 4) return null;
      return {
        id: 'verb-monotone',
        dimension: 'substance',
        severity: 'minor',
        title: `「${top.word}」重复了 ${top.count} 次`,
        detail: '同一个动词刷屏，会让整份简历读起来节奏单一，也说明动作描述缺少层次。',
        fix: '换成具体动作：策划 / 搭建 / 分析 / 谈判 / 排期 / 复盘，按你实际做的事替换。',
      };
    },
    pass: '动词有变化，不单调',
  },
  {
    id: 'we-heavy',
    dimension: 'substance',
    severity: 'major',
    weight: 5,
    check: ({ stats }) => {
      if (stats.weCount < 3) return null;
      if (stats.weCount <= stats.iCount + 2) return null;
      return {
        id: 'we-heavy',
        dimension: 'substance',
        severity: 'major',
        title: `「我们」出现 ${stats.weCount} 次，「我」只有 ${stats.iCount} 次`,
        detail: '满篇「我们」，面试官无法判断哪些是你做的。这是群面/团队项目简历最常被追问的点。',
        fix: '团队成果保留，但每段补一句你在其中的角色：「我负责其中 X 环节，独立完成了 Y」。',
        before: stats.weLines.length > 0 ? clip(stats.weLines[0], 90) : undefined,
        after: '保留团队成果，补一句：我负责其中 X 环节，独立完成了 Y',
      };
    },
    pass: '个人贡献表述清楚',
  },
  {
    id: 'metric-degree-only',
    dimension: 'substance',
    severity: 'minor',
    weight: 3,
    check: ({ stats }) => {
      if (stats.degreeWords.length === 0 || stats.quantifierCount >= 3) return null;
      return {
        id: 'metric-degree-only',
        dimension: 'substance',
        severity: 'minor',
        title: `用了「${stats.degreeWords.slice(0, 3).join('、')}」，但没有数字`,
        detail: '程度词没有参照系，读者不知道「大幅」是 5% 还是 50%。',
        fix: '把程度词换成数字对比：从 A 到 B、提升了多少、周期多长。',
        before: stats.degreeLines.length > 0 ? clip(stats.degreeLines[0], 90) : undefined,
        after: '把程度词换成对比：从 A 到 B、提升了多少、周期多长',
      };
    },
    pass: '成果用数字而非形容词',
  },
];

const CLARITY: AuditRule[] = [
  {
    id: 'filler-heavy',
    dimension: 'clarity',
    severity: 'major',
    weight: 10,
    check: ({ stats }) => {
      if (stats.fillerWords.length < 4) return null;
      return {
        id: 'filler-heavy',
        dimension: 'clarity',
        severity: 'major',
        title: `命中 ${stats.fillerWords.length} 个空话词`,
        detail: `出现：${stats.fillerWords.slice(0, 6).join('、')}。这类词每个人都会写，等于没有信息量，还会稀释真正的内容。`,
        fix: '整段删掉，用一件具体的事替代。判断标准：这句话换成别人也成立，就该删。',
        before: stats.fillerLines.length > 0 ? clip(stats.fillerLines[0], 90) : undefined,
        after: '（整句删掉，换成一件事）动作 + 对象 + 数字结果',
      };
    },
    pass: '表达具体，没有堆形容词',
  },
  {
    id: 'filler-some',
    dimension: 'clarity',
    severity: 'minor',
    weight: 3,
    applicable: ({ stats }) => stats.fillerWords.length < 4,
    check: ({ stats }) => {
      if (stats.fillerWords.length === 0) return null;
      return {
        id: 'filler-some',
        dimension: 'clarity',
        severity: 'minor',
        title: `有 ${stats.fillerWords.length} 个空话词：${stats.fillerWords.join('、')}`,
        detail: '数量不多，但每一个都在占用本可以写事实的位置。',
        fix: '逐个替换成事实：把「学习能力强」换成「2 个月自学 SQL 并独立完成 3 份分析报告」。',
      };
    },
    pass: '几乎没有空话词',
  },
  {
    id: 'master-inflation',
    dimension: 'clarity',
    severity: 'minor',
    weight: 3,
    check: ({ stats }) => {
      if (stats.masterCount < 3) return null;
      return {
        id: 'master-inflation',
        dimension: 'clarity',
        severity: 'minor',
        title: `「精通」用了 ${stats.masterCount} 次`,
        detail: '「精通」是面试官最爱验证的词，写 3 个以上基本会被当场抽查，答不上来反而扣分。',
        fix: '分级表述：能独立交付写「熟练」，能用但需查文档写「掌握」，只了解概念写「了解」。',
      };
    },
    pass: '技能分级表述克制',
  },
  {
    id: 'bullet-too-long',
    dimension: 'clarity',
    severity: 'major',
    weight: 4,
    applicable: ({ stats }) => stats.longestBullet !== null,
    check: ({ stats }) => {
      const b = stats.longestBullet;
      if (!b || b.chars <= 70) return null;
      return {
        id: 'bullet-too-long',
        dimension: 'clarity',
        severity: 'major',
        title: `最长的一条分点有 ${b.chars} 字`,
        detail: '超过 70 字的要点在手机屏上会折成 3 行以上，扫读时容易被跳过。',
        fix: '一条只讲一件事，超过 70 字就拆成两条，或把背景信息挪到上一行。',
        before: clip(b.text, 90),
        after: '· 前半句写做法（≤35 字）\n· 后半句写结果数字（≤35 字）',
      };
    },
    pass: '分点长度适中，手机上好读',
  },
  {
    id: 'bullet-too-many',
    dimension: 'clarity',
    severity: 'minor',
    weight: 2,
    check: ({ stats }) =>
      stats.maxBulletsInSegment <= 7
        ? null
        : {
            id: 'bullet-too-many',
            dimension: 'clarity',
            severity: 'minor',
            title: `有一段经历写了 ${stats.maxBulletsInSegment} 条要点`,
            detail: '单段超过 7 条时，重点会被淹没，HR 通常只读前 3 条。',
            fix: '留最强的 3-4 条，其余压成一句概况或直接删。',
          },
    pass: '每段要点数量克制',
  },
  {
    id: 'wall-of-text',
    dimension: 'clarity',
    severity: 'major',
    weight: 4,
    applicable: ({ stats }) => stats.longestParagraph !== null,
    check: ({ stats }) => {
      const p = stats.longestParagraph;
      if (!p || p.chars <= 160) return null;
      return {
        id: 'wall-of-text',
        dimension: 'clarity',
        severity: 'major',
        title: `有一段连续 ${p.chars} 字没有换行`,
        detail: '整块文字（业内叫「文字墙」）在手机上是阅读灾难，HR 会直接跳过。',
        fix: '每 2-3 行断一次，用分点或空行切开。',
        before: clip(p.text, 90),
        after: '背景一句话\n· 动作 1\n· 动作 2\n结果：数字',
      };
    },
    pass: '段落有呼吸感，不是文字墙',
  },
  {
    id: 'sentence-too-long',
    dimension: 'clarity',
    severity: 'minor',
    weight: 2,
    check: ({ stats }) =>
      stats.avgSentenceChars <= 55 || stats.chars < 200
        ? null
        : {
            id: 'sentence-too-long',
            dimension: 'clarity',
            severity: 'minor',
            title: `句子平均 ${stats.avgSentenceChars} 字，偏长`,
            detail: '长句需要读者在脑内断句，扫读时会拖慢速度。',
            fix: '一个句子只说一件事，超过 30 字就拆开；把「通过…从而…并且…」这类连接词删掉。',
          },
    pass: '句子短，读起来快',
  },
];

const FIT: AuditRule[] = [
  {
    id: 'no-phone',
    dimension: 'fit',
    severity: 'fatal',
    weight: 6,
    check: ({ stats }) =>
      stats.phone
        ? null
        : {
            id: 'no-phone',
            dimension: 'fit',
            severity: 'fatal',
            title: '没识别到手机号',
            detail: 'HR 想约你面试时找不到联系方式，是简历里最不该犯的错。',
            fix: '在姓名下方第一行写：手机号 · 邮箱 · 城市。手机号用 3-4-4 分段更好读。',
          },
    pass: '联系方式完整',
  },
  {
    id: 'no-email',
    dimension: 'fit',
    severity: 'major',
    weight: 4,
    check: ({ stats }) =>
      stats.email
        ? null
        : {
            id: 'no-email',
            dimension: 'fit',
            severity: 'major',
            title: '没识别到邮箱',
            detail: '不少公司会通过邮件发笔试链接和面试通知，缺邮箱可能直接错过流程。',
            fix: '补一个常用邮箱，与手机号写在同一行。',
          },
    pass: '留了邮箱',
  },
  {
    id: 'email-casual',
    dimension: 'fit',
    severity: 'minor',
    weight: 2,
    applicable: ({ stats }) => stats.emailKind !== 'none',
    check: ({ stats }) =>
      stats.emailKind === 'casual'
        ? {
            id: 'email-casual',
            dimension: 'fit',
            severity: 'minor',
            title: `邮箱是纯数字的（${stats.email}）`,
            detail: '纯数字邮箱通常是 QQ 号，部分 HR 会视为不够正式（外企和金融更明显）。',
            fix: '换成「姓名拼音@qq.com」或「姓名拼音@gmail.com」，成本很低但印象分不同。',
          }
        : null,
    pass: '邮箱命名规范',
  },
  {
    id: 'date-format-mixed',
    dimension: 'fit',
    severity: 'minor',
    weight: 3,
    applicable: ({ stats }) => stats.dateStyleCount >= 1,
    check: ({ stats }) => {
      if (stats.dateStyleCount < 2) return null;
      return {
        id: 'date-format-mixed',
        dimension: 'fit',
        severity: 'minor',
        title: `日期出现了 ${stats.dateStyleCount} 种写法`,
        detail: '同时存在 2024.03 / 2024-3 / 2024年3月 等写法，说明是拼接而成，观感不专业。',
        fix: '全篇统一成一种，推荐 2024.03 或 2024-03，月份补零。',
      };
    },
    pass: '日期写法统一',
  },
  {
    id: 'date-no-month',
    dimension: 'fit',
    severity: 'minor',
    weight: 2,
    check: ({ stats }) =>
      stats.hasMonth
        ? null
        : {
            id: 'date-no-month',
            dimension: 'fit',
            severity: 'minor',
            title: '经历日期只写到年，没有月份',
            detail: '只写「2023-2024」时，HR 无法判断实习了 1 个月还是 1 年，容易按最短算。',
            fix: '补到月：2024.03–2024.06；仍在职写「2024.03-至今」。',
          },
    pass: '时间精确到月',
  },
  {
    id: 'jd-coverage-low',
    dimension: 'fit',
    severity: 'major',
    weight: 10,
    applicable: ({ stats }) => stats.hasJd,
    check: ({ stats }) => {
      if (stats.jdCoverage >= 0.5) return null;
      const pct = Math.round(stats.jdCoverage * 100);
      const missing = stats.jdMissing.slice(0, 5).map((t) => `「${t}」`).join('');
      return {
        id: 'jd-coverage-low',
        dimension: 'fit',
        severity: 'major',
        title: `JD 关键词只覆盖了 ${pct}%`,
        detail: `JD 要求里有 ${stats.jdMissing.length} 个硬技能在简历中一次都没出现：${missing}。`,
        fix: '把确实会的补进技能栏和经历里，用 JD 的原词（不要换同义词），ATS 只认字面匹配。',
      };
    },
    pass: '与目标岗位的关键词对得上',
  },
];

export const AUDIT_RULES: AuditRule[] = [...STRUCTURE, ...SUBSTANCE, ...CLARITY, ...FIT];

export const DIMENSIONS: Array<{ key: AuditDimension; label: string; max: number }> = [
  { key: 'structure', label: '结构完整', max: 20 },
  { key: 'substance', label: '内容硬度', max: 40 },
  { key: 'clarity', label: '表达清晰', max: 20 },
  { key: 'fit', label: '岗位匹配', max: 20 },
];

/** 每条规则的扣分系数 */
export const SEVERITY_FACTOR: Record<IssueSeverity, number> = {
  fatal: 1,
  major: 0.85,
  minor: 0.5,
};

/**
 * 关键项：命中 2 条以上说明「这份简历还不能投」，直接给总分封顶。
 * 只封顶不额外扣分，避免同一问题被惩罚两次。
 */
export const CRITICAL_RULES = [
  'no-experience',
  'no-education',
  'metric-none',
  'filler-heavy',
  'weak-verb-heavy',
  'no-phone',
];
