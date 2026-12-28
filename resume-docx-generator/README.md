# resume-docx-generator

**用 Python 批量生成可投递的中文简历 docx。** 11 套岗位内容 × 2 种版式 × 2 种形态 = 44 份成品，外加 1 份投递自检清单。只依赖 `python-docx`，本地生成，不联网、不调 AI。

## 版式与形态

| 版式 | 风格 | 抬头 |
|---|---|---|
| A · 极简蓝 | 流式节标 + 蓝色标题，可选头像位 | 蓝色标题 + 节标 |
| B · 黑灰商务 | 白底无实色块，适配 HR 系统解析与打印 | 姓名 `#1F2937`、信息 `#4B5563`、底部深灰粗线 |

| 形态 | 用途 |
|---|---|
| 填写版 | 方括号占位 + 灰色指引，下载后替换成自己的信息 |
| 示范版 | 虚拟人物 + 量化写法，作为改写参照 |

11 套岗位：校招通用简历、互联网产品运营简历、技术研发简历、快消管培简历、社招通用简历、技术社招简历、产品运营社招简历、转行简历、实习简历、国企银行简历、外企英文简历。

## 快速开始

```bash
pip install -r requirements.txt
python build_all.py
# 默认输出 ./output，共 45 份 docx
```

自定义输出目录：

```bash
RESUME_OUT_DIR=/path/to/out python build_all.py
```

只生成某一套：

```python
import resume_data
from resume_engine import build_set

s = resume_data.SETS[0]   # 校招通用简历
print(build_set(s))       # 返回该套 4 份 docx 的路径
```

## 结构

```
resume_engine.py   # 排版引擎：字体、颜色、抬头、节标、表格、段落、导出
resume_data.py     # 11 套内容数据（填写版 + 示范版 + 自检清单文本）
build_all.py       # 批量入口
requirements.txt   # python-docx
```

## 自定义内容

`resume_data.py` 里每套是一个 dict，核心字段：

```python
{
  "id": 1,
  "slug": "校招通用简历",
  "photo": True,          # 是否留证件照位
  "english": False,       # 外企英文版自动切字体与文案
  "name": "你的姓名",
  "intent": "求职意向：【目标岗位名，与投递 JD 保持一致】",
  "contact": "电话：【1XX-XXXX-XXXX】 ｜ 邮箱：【your@email.com】",
  "fill": { "fill_intro": "...", "sections": [...] },   # 填写版
  "sample": { ... },                                     # 示范版
}
```

`sections` 的每一项是 `(栏目标题, 灰色指引, 条目列表)`；`CHECKLIST` 是投递自检清单的数据。颜色常量集中在 `resume_engine.py` 顶部，改色只需改那一处。

## 设计约束

- **一页原则**：字号、行距、段前段后按 A4 单页调过；内容过多时优先删减而不是缩字号。
- **占位符要显眼**：填写版用 `【】` 包裹占位，避免用户直接发出去。
- **示范版用量化写法**：每条经历按「动词 + 做法 + 量化结果」组织，供对照改写。
- **打印友好**：黑灰商务版不用大面积底色块，避免彩色打印与 HR 系统解析出问题。

## 注意

- 模板里的 `【1XX-XXXX-XXXX】` 是占位符，不是真实手机号，下载后必须替换。
- 示范版的人物、公司、学校、数字均为虚构，仅作写法示意。
- 中文字体默认「微软雅黑」，Linux 上若缺字体会回退，可在 `set_font()` 里改成系统已有字体。

## License

[MIT](./LICENSE)
