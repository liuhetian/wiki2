---
weight: 20
title: 语音识别
description: "语音识别（ASR）：给一段录音，出里面说的话；按需求列出十个细分方向和英文名，照名字去搜就有现成的工具"
---

# 语音识别（ASR）

给一段录音，出里面说的话。在[领域地图](../index.md)的「信息提取与结构化」一组，处理对象是语音，和[文字识别](ocr.md)对称：一个从声音里取字，一个从图里取字。本站 Agent 怎么转录，见[转录音频](../../../skills/base/agent-io/reference/transcribe.md)。

- **只管说了什么**：什么时候说的、谁说的，要换下面的方向
- **先转成 16 kHz 单声道再传**：体积小很多，结果不变。一段 14 秒的录音从 2.7 MB 压到 57 KB，转出来的字一模一样
- **静音的音轨先测音量再送**：转回来是空的，按时长计费的照样收钱
- **长录音可以自己切块**：本站读视频时每 10 分钟切一块分别转
- **字级时间戳很准**：实测第一个字从 2.32 秒开始，音量正好在 2.25 到 2.5 秒之间跳起来
- **不开说话人分离，句子起止也可能不准**：有的服务会把整段只算一句，从 0 秒到结尾

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜[^baidu]。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 边说边出字：输入法、实时字幕、语音助手 | 实时识别 | streaming ASR |
| 几十分钟到几小时的会议、课程、播客 | 长音频转写 | long-form transcription |
| 要每句、每个字的起止时间，做字幕、按文字剪辑 | 时间戳 | word-level timestamps、forced alignment |
| 要知道每句是谁说的 | 说话人分离 | speaker diarization |
| 方言、外语、中英夹杂 | 多语种识别 | multilingual ASR、code-switching |
| 人名、产品名、术语被写成同音字 | 热词与定制模型 | hotwords、contextual biasing |
| 背景吵、几个人同时说、离麦克风远 | 远场识别 | far-field ASR |
| 电话录音，音质只有 8 kHz | 窄带识别 | narrowband ASR、8 kHz telephony ASR |
| 去掉「嗯」「那个」，数字和日期写成阿拉伯数字 | 顺滑与规整 | disfluency removal、inverse text normalization、ITN |
| 只认固定几个词，在设备上本地跑 | 唤醒词与命令词 | keyword spotting、KWS、wake word |
| 识别前先把录音洗干净 | 前处理：降噪 | speech enhancement |

## 相邻任务 { #neighbors }

常和语音识别放在一起，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| 情绪、声音事件、语音质检 | speech emotion recognition、audio event detection | 一般先转完文字再分析，属于识别与分类 |
| 语音翻译、语音大模型 | speech translation、speech LLM | 信息提取加内容生成跨了两组，语音识别只是其中一项能力 |

[^baidu]: 分类参考百度智能云[《语音识别 简介》](https://ai.baidu.com/ai-doc/SPEECH/qlcirqhz0)。
