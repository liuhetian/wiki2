---
weight: 30
---

# Agent 与评测

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) —— agent harness：每次请求都从会话日志现算出来，插件、压缩、工具与沙箱、多 agent 都围着这份日志
- [Trellis](https://github.com/mindfold-ai/Trellis) —— AI 编码工作流框架：比裸用 Claude Code 加一份 CLAUDE.md 多的是 hook 按任务状态现拼提示，状态只由脚本改
- [OpenAI Evals](https://github.com/openai/evals) —— 大模型评测框架：一个 eval 等于一份数据加 YAML 里选一个模板类
- [Prompt Optimizer](https://github.com/linshenkx/prompt-optimizer) —— 不是提示词库，是提示词工作台：把原 prompt 当材料交给模型改写，再让模型打分、两两比较、回炉
- [DeepSeek 视频问答](https://github.com/liangdabiao/deepseek-v4-flash-vision-video-rag) —— 模型不收视频，就把录像拆成带时间标签的帧，逐帧做卡片、拼成 30 秒一段；提问时先粗筛再让模型挑段深读，答案带时刻
