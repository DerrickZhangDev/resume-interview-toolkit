#!/usr/bin/env node
/**
 * 离线检索面试内容库。
 * 用法：
 *   node scripts/search.mjs STAR
 *   node scripts/search.mjs 高并发 --dimension tech --level campus --limit 5
 *   node scripts/search.mjs 字节 --json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/all.json'), 'utf8'));

const argv = process.argv.slice(2);
const args = {};
const positional = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) {
    const key = argv[i].slice(2);
    args[key] = argv[++i] ?? 'true';
  } else positional.push(argv[i]);
}
const q = positional.join(' ').trim().toLowerCase();
const dim = args.dimension ? args.dimension.split(',') : null;
const level = args.level ? args.level.split(',') : null;
const company = args.company ? args.company.split(',') : null;
const industry = args.industry ? args.industry.split(',') : null;
const limit = Number(args.limit || 10);
const asJson = args.json === 'true';

function haystack(c) {
  const b = c.body || {};
  return [
    c.id, b.title, b.whyAsked, b.framework, b.caseType,
    ...(b.keywords || []), ...(b.steps || []), ...(b.pitfalls || []),
    b.goodExample, b.badExample, b.references?.join(' '),
    b.followUp?.map((f) => f.question + ' ' + f.hint).join(' '),
    c.taxonomy?.source,
  ].filter(Boolean).join(' ').toLowerCase();
}

let hits = all.filter((c) => {
  const t = c.taxonomy || {};
  if (dim && !dim.includes(t.dimension)) return false;
  if (level && !(t.level || []).some((x) => level.includes(x))) return false;
  if (company && !(t.companyTag || []).some((x) => company.includes(x))) return false;
  if (industry && !(t.industry || []).some((x) => industry.includes(x))) return false;
  if (q && !haystack(c).includes(q)) return false;
  return true;
});

if (q) hits.sort((a, b) => (haystack(a).split(q).length - 1) - (haystack(b).split(q).length - 1));
hits = hits.slice(0, limit);

if (asJson) {
  console.log(JSON.stringify(hits, null, 2));
} else {
  console.log(`命中 ${hits.length} 条（库内共 ${all.length} 条）\n`);
  for (const c of hits) {
    const t = c.taxonomy;
    console.log(`[${t.dimension}/${c.type}] ${c.body.title}`);
    console.log(`  id: ${c.id}  难度: ${c.difficulty}  来源: ${t.source}`);
    console.log(`  文件: content/${t.dimension}/${c.id}.md`);
    if (c.body.whyAsked) console.log(`  考察点: ${c.body.whyAsked.slice(0, 90)}`);
    console.log('');
  }
}
