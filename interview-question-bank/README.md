# interview-question-bank

**结构化面试内容库**：232 条带出处、带追问链、带正反示范的面试内容，外加 340 道岗位匹配测试题与 24 套模板元数据。纯数据，无依赖，可直接检索、导入或二次加工。

每条内容都有 `taxonomy.source`（出处标注），**232/232 条无缺失**；每条反面示范与追问链都来自原项目的撰写规范，不是「只给题目不给答法」的题库壳子。

## 数据规模

| 维度 | 条目 | 说明 |
|---|---|---|
| `general` | 94 | 通用问答、知识、行业常识 |
| `tech` | 85 | 技术面（后端 / 前端 / 算法 / 数据库 / 中间件 / 系统设计等） |
| `behavioral` | 32 | 行为面、STAR 案例、自我认知 |
| `case` | 12 | 案例 / 咨询面试框架 |
| `campus` | 9 | 校招专题、群面、应届避坑 |
| **合计** | **232** | 另有岗位匹配测试题 340 道、模板元数据 24 套 |

## 目录

```
data/
  all.json                  # 232 条完整内容（ InterviewContent[] ）
  by-dimension/<dim>.json   # 按维度分桶
  quiz.json                 # 340 道岗位匹配测试题，按模块/行业组织
  templates.json            # 24 套模板元数据（文件名与适配岗位）
content/<dimension>/<id>.md # 232 份单条 Markdown，带 YAML frontmatter
scripts/
  search.mjs                # 离线全文检索
  export.ts                 # 从原项目重新导出的脚本（需原项目路径）
```

## 单条数据结构

```ts
interface InterviewContent {
  id: string;
  type: 'framework' | 'question' | 'scenario' | 'book' | 'checklist' | 'template' | 'guide';
  taxonomy: {
    dimension: 'behavioral' | 'case' | 'tech' | 'general' | 'campus';
    industry?: string[];
    level?: ('campus' | 'junior' | 'mid' | 'senior' | 'exec')[];
    companyTag?: string[];
    source: string;          // 必填出处
  };
  body: {
    title: string;
    whyAsked?: string;       // 面试官想听什么
    framework?: string;      // STAR / CAR / SOAR 等
    steps?: string[];        // 框架展开步骤
    keywords?: string[];
    goodExample?: string;    // 正面示范
    badExample?: string;     // 反面示范
    pitfalls?: string[];     // 避坑提醒
    followUp?: { question: string; hint: string }[];  // 追问链
    scenarioAnswers?: { scenario: string; example: string }[];
    references?: string[];
  };
  difficulty: 1 | 2 | 3;
  version: string;
}
```

## 检索

```bash
node scripts/search.mjs STAR
node scripts/search.mjs 高并发 --dimension tech --level campus --limit 5
node scripts/search.mjs 字节 --company 字节 --json
```

支持 `--dimension`、`--level`、`--company`、`--industry`、`--limit`、`--json`。关键词按命中次数排序，无需安装任何依赖。

也可以直接用 `jq` 或任意语言读 `data/all.json`：

```bash
jq '.[] | select(.taxonomy.dimension == "tech") | .body.title' data/all.json
```

## 内容规范（想贡献时遵守）

1. `source` 必填：公开资料、公开出版物或一线公开分享，不编造出处。
2. 每条题目至少配一个 `badExample`（反面示范），并写清 `whyAsked`。
3. `followUp` 是追问链，回答方向写在 `hint`，不要只堆问题。
4. 避免空泛口号，示范要能落到具体说法或数字。
5. 新增条目走 `content/<dimension>/<id>.md` 或直接在 `data/all.json` 追加，并同步分桶文件。

## License

[MIT](./LICENSE)
