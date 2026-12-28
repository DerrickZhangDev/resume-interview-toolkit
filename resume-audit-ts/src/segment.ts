/**
 * 简历体检 · 分段器
 *
 * 目标：把一份自由文本简历切成「基本信息 / 教育 / 经历 / 项目 / 技能 / 自我评价」。
 * 判标题只用三条硬规则（短行 + 关键词整行命中 + 排除公司/学校名），
 * 宁可漏判也不误判——误判会把经历切碎，反而让后面的检测失真。
 */
import { HEADING_EXCLUDE, SEGMENT_HEADINGS } from './lexicon';
import { countChars } from './text';
import type { ResumeSegment, SegmentKey, SegmentResult } from './types';

/** 去掉序号、装饰符号与空白，得到纯标题文本 */
export function cleanHeading(line: string): string {
  let s = (line || '').trim();
  s = s.replace(/^[一二三四五六七八九十0-9]+\s*[、.．)）]\s*/, '');
  s = s.replace(/[\s\u3000]/g, '');
  s = s.replace(/[【】[\]「」<>《》|｜:：·•\-—_=★●■□◆◇→/]+/g, '');
  return s;
}

/** 判断某一行是不是栏目标题 */
export function detectHeading(line: string): { key: SegmentKey; label: string } | null {
  const raw = (line || '').trim();
  if (!raw) return null;
  if (raw.length > 14) return null;

  const clean = cleanHeading(raw);
  if (!clean || clean.length > 10) return null;
  if (HEADING_EXCLUDE.some((w) => clean.includes(w))) return null;

  const lower = clean.toLowerCase();
  for (const group of SEGMENT_HEADINGS) {
    for (const word of group.words) {
      if (clean === word || lower === word.toLowerCase() || clean.startsWith(word)) {
        return { key: group.key, label: group.label };
      }
    }
  }
  return null;
}

/** 分段主函数 */
export function segmentResume(raw: string): SegmentResult {
  const lines = (raw || '').split('\n');
  const segments: ResumeSegment[] = [];
  const preLines: string[] = [];
  let current: ResumeSegment | null = null;
  let hasHeading = false;

  const flush = () => {
    if (current && current.lines.length > 0) {
      const text = current.lines.join('\n').trim();
      if (text) segments.push({ ...current, text, chars: countChars(text) });
    }
    current = null;
  };

  for (const line of lines) {
    const heading = detectHeading(line);
    if (heading) {
      hasHeading = true;
      flush();
      current = { key: heading.key, label: heading.label, lines: [], text: '', chars: 0 };
      continue;
    }
    if (current) current.lines.push(line);
    else preLines.push(line);
  }
  flush();

  const headText = preLines.join('\n').trim();
  if (headText) {
    segments.unshift({ key: 'basic', label: '基本信息', lines: preLines, text: headText, chars: countChars(headText) });
  }

  const text = (raw || '').trim();
  return { segments, hasHeading, text, chars: countChars(text), lines };
}

/** 取某一类栏目的合并文本（可能有多个同名栏目） */
export function segmentText(seg: SegmentResult, key: SegmentKey): string {
  return seg.segments
    .filter((s) => s.key === key)
    .map((s) => s.text)
    .join('\n');
}

/** 是否存在某类栏目 */
export function hasSegment(seg: SegmentResult, key: SegmentKey): boolean {
  return seg.segments.some((s) => s.key === key && s.chars > 0);
}
