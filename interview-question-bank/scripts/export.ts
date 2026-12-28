/**
 * 从结构化内容类型导出 JSON + Markdown。
 * 运行：npx tsx scripts/export.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { ALL_CONTENTS } from '../../../xiaochengxu/mianshizhushou/src/content/index';
import { QUIZ_MODULES, countQuizQuestions } from '../../../xiaochengxu/mianshizhushou/src/content/quiz/index';
import { TEMPLATES } from '../../../xiaochengxu/mianshizhushou/src/content/templates/index';
import type { InterviewContent } from '../../../xiaochengxu/mianshizhushou/src/content/types';

const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const CONTENT = path.join(ROOT, 'content');

function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

function mdList(items?: string[]): string {
  if (!items || !items.length) return '';
  return items.map((x) => `- ${x}`).join('\n');
}

function toMarkdown(c: InterviewContent): string {
  const { taxonomy: t, body: b } = c;
  const fm = [
    '---',
    `id: ${c.id}`,
    `type: ${c.type}`,
    `dimension: ${t.dimension}`,
    `difficulty: ${c.difficulty}`,
    `source: ${JSON.stringify(t.source)}`,
    t.level?.length ? `level: [${t.level.join(', ')}]` : '',
    t.industry?.length ? `industry: [${t.industry.join(', ')}]` : '',
    t.companyTag?.length ? `companyTag: [${t.companyTag.join(', ')}]` : '',
    `version: ${c.version}`,
    '---',
    '',
    `# ${b.title}`,
    '',
  ].filter((x, i) => i < 5 || x !== '').join('\n');

  const parts = [fm];
  const sec = (title: string, text?: string) => {
    if (text && text.trim()) parts.push(`## ${title}\n\n${text.trim()}\n`);
  };
  sec('面试官想听什么', b.whyAsked);
  sec('回答框架', b.framework);
  sec('展开步骤', b.steps?.map((s, i) => `${i + 1}. ${s}`).join('\n'));
  sec('题型', b.caseType);
  sec('速查关键词', b.keywords?.join(' / '));
  sec('正面示范', b.goodExample);
  sec('反面示范', b.badExample);
  sec('避坑提醒', mdList(b.pitfalls));
  if (b.followUp?.length) {
    sec('追问链', b.followUp.map((f) => `- **问**：${f.question}\n  - **怎么接**：${f.hint}`).join('\n'));
  }
  if (b.scenarioAnswers?.length) {
    sec('不同处境下的答法', b.scenarioAnswers.map((s) => `### ${s.scenario}\n\n${s.example}`).join('\n\n'));
  }
  sec('出处', mdList(b.references));
  return parts.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

// 1. 全量与按维度
writeJson(path.join(DATA, 'all.json'), ALL_CONTENTS);
const byDim: Record<string, InterviewContent[]> = {};
for (const c of ALL_CONTENTS) {
  const d = c.taxonomy.dimension;
  (byDim[d] ||= []).push(c);
  const dir = path.join(CONTENT, d);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${c.id}.md`), toMarkdown(c), 'utf8');
}
for (const [d, arr] of Object.entries(byDim)) writeJson(path.join(DATA, `by-dimension/${d}.json`), arr);

// 2. 岗位匹配测试题库
writeJson(path.join(DATA, 'quiz.json'), {
  count: countQuizQuestions(),
  modules: QUIZ_MODULES,
});

// 3. 模板元数据（脱敏云存储环境 ID，只保留文件名）
function sanitize(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(/cloud:\/\/[^"']+\/resume\//g, '').replace(/cloud:\/\/[^\s"']+/g, '');
  }
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = sanitize(v);
    return out;
  }
  return value;
}
writeJson(path.join(DATA, 'templates.json'), sanitize(TEMPLATES));

console.log('contents:', ALL_CONTENTS.length);
console.log('by dimension:', Object.fromEntries(Object.entries(byDim).map(([k, v]) => [k, v.length])));
console.log('quiz:', countQuizQuestions(), 'templates:', TEMPLATES.length);
