/**
 * 简历体检 · 文本基础工具
 */
import { RE_JUNK } from './lexicon';

/** 统一换行、清掉从 Word/网页复制带进来的零宽字符与不换行空格 */
export function normalizeResume(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(RE_JUNK, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 去空白后的字符数（中英文都按 1 个字符计） */
export function countChars(text: string): number {
  if (!text) return 0;
  return text.replace(/\s/g, '').length;
}

export function isBlank(text: string): boolean {
  return !text || text.trim().length === 0;
}

/** 按句号/问号/叹号/换行切句，过滤空串 */
export function splitSentences(text: string): string[] {
  if (!text) return [];
  return text
    .split(/[。！？!?；;\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** 截断到指定长度，超出补省略号 */
export function clip(text: string, max: number): string {
  const t = (text || '').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}
