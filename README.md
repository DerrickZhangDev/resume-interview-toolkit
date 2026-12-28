# resume-interview-toolkit

求职场景的**确定性工具与结构化内容集**：不调 AI、不上传简历、不依赖后端。三个模块可独立使用，也可组合成完整的求职工具链。

## 三个模块

| 目录 | 技术栈 | 内容 | 适合谁 |
|---|---|---|---|
| [`resume-audit-ts/`](./resume-audit-ts) | TypeScript · 零依赖 | **29 条规则、4 维度 100 分制**简历体检引擎；22 项回归测试；每条问题可指回简历原文，不编造、不联网 | 做简历编辑器 / 招聘工具 / 求职产品的开发者 |
| [`interview-question-bank/`](./interview-question-bank) | JSON + Markdown · 零依赖 | **232 条**带出处与追问链的面试内容 + **340 道**岗位测试题 + 24 套模板元数据；附离线全文检索脚本 | 求职者、内容创作者、做面试类产品的人 |
| [`resume-docx-generator/`](./resume-docx-generator) | Python · `python-docx` | **11 套岗位 × 2 版式 × 2 形态 = 44 份**可投递简历 docx + 1 份自检清单，参数化批量生成 | 求职者、需要批量产出简历模板的人 |

## 快速开始

```bash
# 1. 简历体检规则引擎（Node >= 18）
cd resume-audit-ts
npm install && npm test && npm run build

# 2. 面试内容库（离线检索，无需安装依赖）
cd ../interview-question-bank
node scripts/search.mjs "STAR" --dimension behavioral --limit 3

# 3. 简历 docx 生成（Python >= 3.9）
cd ../resume-docx-generator
pip install -r requirements.txt
python build_all.py          # 输出 45 份 docx 到 ./output
```

每个模块都有独立的 `README.md`、示例与许可证说明，可以单独复制出去使用。

## 设计取舍

- **确定性优先于「智能」**：`resume-audit-ts` 刻意不接大模型。AI 改写更灵活，但会编造用户原文、同一份简历两次结果不同、且要求上传敏感文件；规则引擎把「可复现、可溯源、完全本地」放在第一位。
- **内容与代码分离**：`interview-question-bank` 只存纯数据（JSON / Markdown），正反向示范与追问链齐全，232 条出处标注无缺失，方便二次加工和导入。
- **成品优先于建议**：`resume-docx-generator` 直接产出能打印、能过 HR 系统解析的 docx，而不是给一段要自己搬回 Word 的文本。

## 隐私

三个模块全部本地运行，不含网络请求、埋点或账号体系，也不包含任何真实个人信息或云端资源标识。

## 许可证

仓库顶层及三个子目录均采用 [MIT License](./LICENSE)。内容库中的面试条目可自由使用、修改与再分发，请保留出处标注。
