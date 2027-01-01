---
weight: 10
title: 文字识别
description: "文字识别（OCR）：给一张有字的图，出能复制、能搜的文本；按需求列出十个细分方向和英文名，照名字去搜就有现成的工具"
---

# 文字识别（OCR）

给一张有字的图，出能复制、能搜的文本。在[领域地图](../index.md)的「信息提取与结构化」一组，处理对象是文档图像，和[语音识别](asr.md)对称：一个从图里取字，一个从声音里取字。

- **只认字，不管排版**：表格会被拆成一行行，双栏文章的行序会乱，要结构得换下面的方向
- **文字版 PDF 不用 OCR**：里面本来存着文字，直接抽取更准；扫描版才逐页识别
- **通用模型认不了手绘体**：本站一张手绘信息图，标题里的「Skills」被认成「Sks」，这类字要换场景文字模型

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜[^baidu]。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 要知道字在哪，好框出、打码、按位置拼字段 | 文字定位 | text detection、bounding box |
| 艺术字、街景门头、商品包装、复杂背景 | 场景文字 | scene text recognition |
| 手写的作文、笔记、表单 | 手写识别 | handwriting recognition |
| 外文、小语种、繁体、竖排、古籍 | 多语种和特殊文字 | multilingual OCR、vertical text |
| 只要号码，或者仪表上的读数 | 数字、读数 | digit recognition、meter reading |
| 要还原行列和合并单元格 | 表格识别 | table structure recognition |
| 要标题、正文、图表按阅读顺序排好，出 Markdown | 版面分析与文档解析 | layout analysis、document parsing、PDF to Markdown |
| 数学公式转成 LaTeX | 公式识别 | formula recognition、LaTeX OCR |
| 章盖了没有、盖的是哪家 | 印章识别 | seal recognition、stamp recognition |
| 只要证件、票据上的几个字段 | 关键信息抽取 | key information extraction、KIE |
| 图拍歪了、有摩尔纹、有底纹，识别前先修 | 前处理 | document dewarping、image enhancement、moiré removal |

## 相邻任务 { #neighbors }

常和 OCR 放在一起，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| 条码、二维码 | barcode、QR code | 是解码，不是认字 |
| 试卷切题、作业批改、拍照解题 | question segmentation、auto grading | 认完还要判对错、给解析，是 AI 辅导的活 |
| 核验与鉴伪 | document forgery detection、tampering detection | 是拿认出来的字段去核对，归取证和风控 |
| 视频里的字 | video OCR、subtitle extraction | 先抽帧再识别、前后帧去重，归视频理解 |

[^baidu]: 分类参考百度智能云[《文字识别 OCR 简介》](https://cloud.baidu.com/doc/OCR/s/Ek3h7xypm)的接口目录。
