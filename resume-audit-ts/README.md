# resume-audit-ts

**本地确定性简历体检规则引擎。** 29 条规则、4 个维度、100 分制，纯 TypeScript、零运行时依赖、不联网、不调 AI——简历文本不出本机。

适合嵌入招聘工具、简历编辑器、求职类产品，或作为「AI 简历评分」之外的确定性对照方案。

## 为什么不用 AI

AI 改写更灵活，但用来做简历体检有三个绕不开的问题：会编造原文（把示例当成「你的简历」）、同一份简历两次结果不一致、需要上传敏感信息。

这个引擎走相反路线：**结果可复现、每条问题都能指回原文、7000 字文本 2ms 跑完、完全本地。** 它不替你润色，只做确定性的硬指标检查。

## 评分模型

| 维度 | 满分 | 检查内容 |
|---|---|---|
| 结构完整 | 20 | 联系方式、教育、经历、技能、分点等必备模块 |
| 内容硬度 | 40 | 量化结果、动词力度、空话密度、经历首条要点有无数字 |
| 表达清晰 | 20 | 分点长度、文字墙、第一人称混用、篇幅基线 |
| 岗位匹配 | 20 | JD 关键词覆盖率、目标岗位相关性 |

四个维度独立算分，与简历篇幅无关：

```
维度分 = 满分 × (1 - 命中权重 / 维度总权重)
```

同一问题只扣一次；严重度系数 `fatal: 1 / major: 0.85 / minor: 0.5`。

**封顶机制**（防止「格式漂亮但没内容」混进高分）：

- 6 条关键规则（无经历 / 无教育 / 零量化 / 空话密集 / 弱动词密集 / 无手机号）命中 ≥2 条 → 总分封顶 **64**
- 填了 JD 但覆盖率 <50% → 总分封顶 **84**

分级：`A ≥ 88` / `B ≥ 72` / `C ≥ 50` / `D`。

## 用法

```ts
import { auditResume, pickTemplate } from 'resume-audit-ts';

const result = auditResume(resumeText, jdText, 'fresh');
// audience: 'campus' | 'fresh' | 'social'，决定字数基线与模板推荐

console.log(result.score);       // 0-100
console.log(result.grade);       // 'A' | 'B' | 'C' | 'D'
console.log(result.dimensions);  // 四维得分
console.log(result.issues);      // 按优先级排序的问题列表
console.log(result.passes);      // 做对的项（短文本 <100 字时清空）

const template = pickTemplate(result);
```

每条 `issue` 包含 `ruleId`、`severity`、`title`、`detail`、`before`、`after`：

- **`before` 必须是用户原文的子串**（归一化后）；没有可引用原文的规则一律不提供 `before`，只给 `after` 示范骨架。
- 这是硬性回归断言，见 `test/audit.test.ts`。规则层写死示例文案会被测试直接拦下，不会重演「示例被当成用户原文」的事故。

## 测试

```bash
npm install
npm test        # 22 项回归断言
npm run build   # 编译 CommonJS 产物与 .d.ts 类型声明
```

核心断言包括：

1. 任何 `issue.before` 必须是输入简历的子串
2. 日期行（`2020.09–2024.06`、`2020.09-2024.06`）不被误判为编号分点
3. 标准排版的经历首条要点含数字时通过（`45min→6min`、`8200 QPS` 等均计入）
4. 短文本（<100 字）不输出「已做对」列表
5. 幂等性：同一输入多次运行结果一致

## 目录

```
src/
  index.ts     出口
  types.ts     类型定义
  lexicon.ts   词典与正则（STAR / 空话 / 弱动词 / 技能词 ~180 个）
  text.ts      归一化、字数统计、切片
  segment.ts   按栏位切段（教育 / 经历 / 项目 / 技能…）
  stats.ts     统计与原文行采集
  rules.ts     29 条声明式规则
  engine.ts    打分、封顶、模板推荐
test/
  audit.test.ts  22 项回归测试
```

## 已知边界

- 只处理**纯文本**简历。PDF / docx 需先由调用方解析为文本。
- 不判断事实真伪，不核验学历与履历，只做表达与结构层面的检查。
- 岗位匹配依赖 JD 文本；没有 JD 时该维度按无岗位信息处理，不臆测目标岗位。
- 换底色、发丝级抠图这类图像问题与本项目无关。

## License

[MIT](./LICENSE)
