# -*- coding: utf-8 -*-
"""批量生成全部简历 docx：11 套 × 2 版式 × 2 形态 = 44 份 + 1 份自检清单。

输出目录默认 ./output，可用环境变量 RESUME_OUT_DIR 覆盖。
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from resume_engine import build_set, build_checklist, OUT_DIR
import resume_data

os.makedirs(OUT_DIR, exist_ok=True)

outs = []
for s in resume_data.SETS:
    outs += build_set(s)
build_checklist(resume_data.CHECKLIST)

print("generated:", len(outs) + 1, "files ->", OUT_DIR)
