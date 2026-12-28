/**
 * 简历体检 · 统计层
 *
 * 只做「数数」，不做判断。规则层拿这些数字去下结论，
 * 好处是每个结论都能报出确切数字（"负责出现 7 次"），用户才会信。
 */
import {
  DEGREE_WORDS,
  FILLER_WORDS,
  RE_BULLET,
  RE_DATE,
  RE_DATE_LINE,
  RE_DATE_STYLE,
  RE_DATE_WITH_MONTH,
  RE_EMAIL,
  RE_EMAIL_DIGITS,
  RE_PHONE,
  RE_QUANT,
  RE_QUANT_CN,
  SKILL_TERMS,
  STRONG_VERBS,
  WEAK_VERBS,
} from './lexicon';
import { segmentText } from './segment';
import { countChars, splitSentences } from './text';
import type { Audience, ResumeStats, SegmentResult } from './types';

/** 统计某词出现次数（不用正则，避免特殊字符转义问题） */
export function countOccurrences(text: string, word: string): number {
  if (!text || !word) return 0;
  return text.split(word).length - 1;
}

/** 量化表达总数（先剔除日期，否则「2024 年」会被当成业绩数字） */
export function countQuantifiers(text: string): number {
  if (!text) return 0;
  const stripped = text.replace(RE_DATE, ' ');
  const digits = stripped.match(RE_QUANT);
  const chinese = stripped.match(RE_QUANT_CN);
  return (digits ? digits.length : 0) + (chinese ? chinese.length : 0);
}

/** 逐个取出正则捕获组，兼容不支持 matchAll 的引擎 */
function collectGroups(re: RegExp, text: string): string[] {
  const out: string[] = [];
  re.lastIndex = 0;
  let m = re.exec(text);
  while (m) {
    out.push(m[1] || m[0]);
    if (m.index === re.lastIndex) re.lastIndex += 1;
    m = re.exec(text);
  }
  re.lastIndex = 0;
  return out;
}

/** 纯 ASCII 技能词要卡词边界，否则 go 会命中 django、pr 会命中 program */
export function containsSkill(haystackLower: string, term: string): boolean {
  if (!term) return false;
  if (/^[a-z0-9+#.\s-]+$/.test(term)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(haystackLower);
  }
  return haystackLower.includes(term);
}

/** 列出 JD 里提到、但简历里没写的硬技能 */
export function diffSkills(jd: string, resume: string): { jdSkills: string[]; missing: string[] } {
  if (!jd) return { jdSkills: [], missing: [] };
  const jdLower = jd.toLowerCase();
  const resLower = resume.toLowerCase();
  const jdSkills = SKILL_TERMS.filter((t) => containsSkill(jdLower, t.toLowerCase()));
  // 长词优先，去掉被更长词包含的短词（数据分析 vs 数据）
  const picked: string[] = [];
  for (const t of jdSkills) {
    if (!picked.some((p) => p.toLowerCase().includes(t.toLowerCase()) && p.length > t.length)) {
      picked.push(t);
    }
  }
  const missing = picked.filter((t) => !containsSkill(resLower, t.toLowerCase()));
  return { jdSkills: picked, missing };
}

function maskPhone(phone: string): string {
  if (!phone) return '';
  return `${phone.slice(0, 3)}****${phone.slice(7)}`;
}

export function buildStats(seg: SegmentResult, jd: string, audience: Audience): ResumeStats {
  const text = seg.text || '';
  const lines = text.split('\n');
  const chars = countChars(text);

  // --- 量化 ---
  const quantifierCount = countQuantifiers(text);
  const quantifierPer100 = chars > 0 ? Math.round((quantifierCount / chars) * 100 * 10) / 10 : 0;

  // --- 动词 ---
  const weakDetail = WEAK_VERBS.map((w) => ({ word: w, count: countOccurrences(text, w) }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
  const weakVerbCount = weakDetail.reduce((s, x) => s + x.count, 0);
  let strongVerbCount = 0;
  for (const w of STRONG_VERBS) strongVerbCount += countOccurrences(text, w);

  const allVerbs = [
    ...weakDetail,
    ...STRONG_VERBS.map((w) => ({ word: w, count: countOccurrences(text, w) })).filter((x) => x.count > 0),
  ].sort((a, b) => b.count - a.count);
  const topVerb = allVerbs.length > 0 && allVerbs[0].count >= 3 ? allVerbs[0] : null;

  // --- 人称 ---
  const weCount = countOccurrences(text, '我们');
  const iCount = countOccurrences(text.replace(/我们/g, '__'), '我');

  // --- 空话词（长词优先，避免「良好的」重复计在「具备良好的」上） ---
  const fillerSorted = [...FILLER_WORDS].sort((a, b) => b.length - a.length);
  const fillerWords: string[] = [];
  for (const w of fillerSorted) {
    if (text.includes(w) && !fillerWords.some((h) => h.includes(w))) fillerWords.push(w);
  }
  const fillerHitCount = fillerWords.reduce((s, w) => s + countOccurrences(text, w), 0);

  // --- 日期 ---
  const dateStyles = Array.from(new Set(collectGroups(RE_DATE_STYLE, text)));
  const hasMonth = RE_DATE_WITH_MONTH.test(text);

  // --- 联系方式 ---
  const phoneMatch = text.match(RE_PHONE);
  const phone = maskPhone(phoneMatch ? phoneMatch[0] : '');
  const emailMatch = text.match(RE_EMAIL);
  const email = emailMatch ? emailMatch[0] : '';
  let emailKind: ResumeStats['emailKind'] = 'none';
  if (email) {
    const prefix = email.split('@')[0];
    const digitRun = (prefix.match(/\d/g) || []).length;
    emailKind = RE_EMAIL_DIGITS.test(prefix) || digitRun >= 8 ? 'casual' : 'professional';
  }

  // --- 经历块 ---
  // 每段以「带日期的行」起算。判断「第一行有没有数字」时看该段的第一条要点，
  // 而不是公司/职位行——后者按标准排版本来就只有公司名与时间，永远不会有业绩数字。
  const expText = segmentText(seg, 'experience');
  const expLines = expText.split('\n');
  const blocks: Array<{ head: string; body: string[] }> = [];
  for (const line of expLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (RE_DATE_LINE.test(trimmed) && trimmed.length < 80) {
      blocks.push({ head: trimmed, body: [] });
    } else if (blocks.length > 0) {
      blocks[blocks.length - 1].body.push(trimmed);
    }
  }
  const experienceBlocks = blocks.length;
  let noMetricExperienceBlocks = 0;
  const noMetricBlockLines: string[] = [];
  for (const b of blocks) {
    const firstBullet = b.body.find(
      (l) => !/^\s*(?:19|20)\d{2}/.test(l) && RE_BULLET.test(l) && l.length > 2,
    );
    const probe = firstBullet || b.head;
    // 这里只问「有没有数字」，不要求数字带单位：45min→6min、8200 QPS 都算成果，
    // 但 RE_QUANT 只认中文单位和 % ，用它会误判成「没数字」。
    if (probe.replace(RE_DATE, ' ').match(/\d/)) continue;
    noMetricExperienceBlocks += 1;
    if (noMetricBlockLines.length < 3) noMetricBlockLines.push(probe);
  }

  // --- 分点与段落 ---
  let bulletCount = 0;
  let maxBulletsInSegment = 0;
  let longestBullet: ResumeStats['longestBullet'] = null;
  for (const s of seg.segments) {
    let segBullets = 0;
    for (const line of s.lines) {
      // 日期行（2019.09-2023.06）会被 \d+[.] 误判成编号分点，先排除
      const startsWithYear = /^\s*(?:19|20)\d{2}/.test(line);
      if (!startsWithYear && RE_BULLET.test(line) && line.trim().length > 2) {
        segBullets += 1;
        bulletCount += 1;
        const len = countChars(line);
        if (!longestBullet || len > longestBullet.chars) {
          longestBullet = { text: line.trim(), chars: len };
        }
      }
    }
    if (segBullets > maxBulletsInSegment) maxBulletsInSegment = segBullets;
  }

  let longestParagraph: ResumeStats['longestParagraph'] = null;
  for (const block of text.split(/\n\s*\n/)) {
    const t = block.trim();
    if (!t) continue;
    // 分点组成的块不算「文字墙」：它本来就是一目了然的列表
    const rows = t.split('\n').map((r) => r.trim()).filter((r) => r.length > 0);
    const bulletRows = rows.filter((r) => RE_BULLET.test(r)).length;
    if (rows.length > 1 && bulletRows / rows.length >= 0.5) continue;
    const len = countChars(t);
    if (!longestParagraph || len > longestParagraph.chars) longestParagraph = { text: t, chars: len };
  }

  // --- 句长 ---
  const sentences = splitSentences(text);
  const avgSentenceChars =
    sentences.length > 0
      ? Math.round(sentences.reduce((s, x) => s + countChars(x), 0) / sentences.length)
      : 0;

  // --- 程度词 ---
  const degreeWords = DEGREE_WORDS.filter((w) => text.includes(w));

  // --- 可引用的原文行 ---
  // 规则的「你的原文」只能从这里取。写死示例会让用户以为系统在编他的简历。
  const allLines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 8);

  const rankBy = (hits: (l: string) => number, limit: number): string[] =>
    allLines
      .map((l) => ({ l, n: hits(l) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, limit)
      .map((x) => x.l);

  const weakVerbLines = rankBy(
    (l) => WEAK_VERBS.reduce((n, w) => n + countOccurrences(l, w), 0),
    2,
  );
  const weLines = rankBy((l) => countOccurrences(l, '我们'), 2);
  const fillerLines = rankBy(
    (l) => fillerWords.reduce((n, w) => n + countOccurrences(l, w), 0),
    2,
  );
  const degreeLines = rankBy(
    (l) => DEGREE_WORDS.reduce((n, w) => n + countOccurrences(l, w), 0),
    2,
  );
  const sampleNoMetricLine =
    allLines.filter((l) => l.length >= 12 && countQuantifiers(l) === 0)[0] || '';

  // --- JD ---
  const { jdSkills, missing } = diffSkills(jd, text);
  const hasJd = jd.trim().length > 0 && jdSkills.length > 0;
  const jdCoverage = hasJd ? (jdSkills.length - missing.length) / jdSkills.length : -1;

  return {
    chars,
    lineCount: lines.length,
    bulletCount,
    quantifierCount,
    quantifierPer100,
    weakVerbCount,
    strongVerbCount,
    weakVerbDetail: weakDetail,
    topVerb,
    weCount,
    iCount,
    fillerWords,
    fillerHitCount,
    masterCount: countOccurrences(text, '精通'),
    dateStyleCount: dateStyles.length,
    hasMonth,
    phone,
    email,
    emailKind,
    audience,
    experienceBlocks,
    noMetricExperienceBlocks,
    noMetricBlockLines,
    weakVerbLines,
    weLines,
    fillerLines,
    degreeLines,
    sampleNoMetricLine,
    longestBullet,
    maxBulletsInSegment,
    longestParagraph,
    avgSentenceChars,
    degreeWords,
    jdCoverage,
    jdMissing: missing,
    hasJd,
  };
}
