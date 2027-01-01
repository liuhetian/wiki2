---
description: "Agent 生成音乐：OpenRouter 上 Google 的 Lyria 4，google/lyria-4 出 45 秒到 5 分钟的歌或纯音乐、每次 0.10 美元，能唱中文歌词、能拿一段纯器乐当参考；30 秒以内的短配乐用 google/lyria-3-clip-preview、每段 0.04 美元；走海外中转 https://openrouter.reverse-pro.xyz，MY_API_KEY 写成 Authorization: Bearer；音频是 SSE 里的 base64"
---

# 生成音乐

用 OpenRouter 上 Google 的 Lyria，走中转的海外机。**默认 Lyria 4**，只要 30 秒以内的短配乐，或要照着图片配乐，才用 clip 版：

| 模型 | 生成什么 | 输入 | 价格 |
|---|---|---|---|
| `google/lyria-4` | 约 45 秒到 5 分钟，48 kHz MP3 | 文字、一段纯器乐音频 | 每次 0.10 美元，长短一个价 |
| `google/lyria-3-clip-preview` | 30 秒的片段，44.1 kHz MP3 | 文字、图片 | 每段 0.04 美元 |

照 OpenRouter 文档调，只改两处：

- **base URL**：`https://openrouter.ai` 换成 `https://openrouter.reverse-pro.xyz`
- **API key**：用 `.env` 里的 `MY_API_KEY`，写成 `Authorization: Bearer $MY_API_KEY`，别打印出来

```bash
curl -sSN --max-time 300 https://openrouter.reverse-pro.xyz/api/v1/chat/completions \
  -H "Authorization: Bearer $MY_API_KEY" -H "Content-Type: application/json" \
  -d '{"model": "google/lyria-4",
       "messages": [{"role": "user", "content": "<风格、乐器、情绪、速度、时长；要唱的词写在 Lyrics: 后面>"}],
       "modalities": ["text", "audio"], "stream": true}'
```

- **取结果**：只走流式。逐行读 `data: ` 开头的 SSE，`choices[0].delta.audio.data` 是 base64 的 MP3，**每块单独解码再拼**，先拼字符串再解码会坏。约 33 秒返回，最后一块的 `usage.cost` 是实际扣费
- **文字部分**：`delta.content` 是歌名、曲风说明、分段和歌词
- **时长**：没有参数，写进 prompt，比如「约 60 秒」，出来会差几秒；要卡准就用 ffmpeg 剪
- **歌词**：写在 `Lyrics:` 后面，用 `[Verse]`、`[Chorus]` 分段，中文能写；不给词它自己写。要纯音乐就写明「纯音乐、不要人声」
- **参考音频**：只有 Lyria 4 收，`content` 改成数组，加一项 `{"type": "input_audio", "input_audio": {"data": "<base64>", "format": "mp3"}}`。必须是没有人声的纯器乐，MP3 或 WAV，3 秒到 5 分钟
    - 只学它的感觉：写「照这段的律动和速度，写一首新的」
    - 就在它上面改：写「在这段上加鼓、换乐器、续写」
- **改已经生成的歌**：Google 官方接口能一轮轮改段落、改歌词，靠的是 `previous_interaction_id`；经 OpenRouter 没有对应写法，要改就调 prompt 重新生成
