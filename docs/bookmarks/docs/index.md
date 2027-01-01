---
weight: 25
---

# 文档

官方文档里回头要查的那几页：一句话说什么时候查它，附上地址。自己实测出文档没写、或者和文档不一样的，折叠附在那一条下面。

## DeepSeek

- [思考模式 · 工具调用](https://api-docs.deepseek.com/guides/thinking_mode/) —— 带思考的模型调工具时消息该怎么排；流式被打断、用户中途插话后，历史里的半截思考和没收尾的工具调用怎么留，先查这里

    ??? note "实测：消息顺序很宽松，只有三种拼法会 400"

        flash 和 pro 两个模型结论一致。

        | 会 400 的拼法 | 说明 |
        |---|---|
        | 工具调用没收尾就接 user | `assistant(tool_calls)` 后面必须先有每个 `tool_call_id` 对应的 tool 消息；user 夹在中间、并行两个只回一个，都算 |
        | `prefix: true` 没走 `/beta` | 前缀续写只在 beta 地址可用 |
        | 思考模式加 tools，当前轮的 tool_calls 不带 `reasoning_content` | 只查当前轮，历史轮不带不报错 |

        - **比文档松**：文档说所有历史轮的 `reasoning_content` 都要回传，实测只查最后一条 user 之后的那一轮
        - **都收的**：两条 user 相连、两条 assistant 相连、历史中间插 system、以 tool 结尾、assistant 的 `content` 为空串
        - **以 assistant 结尾又不开 prefix 不可靠**：半句被当成完整一轮，flash 重讲，pro 接着讲
        - **思考进不进上下文看有没有 tools**：不带 tools 完全忽略（空 assistant 加 60 字半截思考，`prompt_tokens` 都是 98）；带 tools 会拼进去（395 变 439）

    ??? note "实测：用户插话时怎么拼"

        | AI 当时在 | 拼法 | 结果 |
        |---|---|---|
        | 出正文 | 半句原样留作 assistant，后接新 user | 两个模型都先回应插话 |
        | 思考中，正文没出 | 不带 tools：整轮丢掉。带 tools：可留空 `content` 加半截思考 | 带 tools 时模型接着那段思路 |
        | 等工具结果 | 先给每个 tool_call 补 tool 再接 user：等真实结果，或把插话写进工具结果 | 都通。写「已取消」也通，但 pro 会因此编数据 |
        | 工具参数还在流式生成 | 整条 assistant 丢掉 | 模型会重新调。工具已执行、有副作用的别撤 |

        - **别靠关工具逼它说话**：历史里有 tool_calls 时去掉 `tools` 或设 `tool_choice: "none"`，模型会把内部调用标记当正文吐出来，以 `<｜｜DSML｜｜` 开头，两个模型共复现 6 次。工具列表保持不变，展示前检测这个标记

- [对话前缀续写（Beta）](https://api-docs.deepseek.com/guides/chat_prefix_completion/) —— 让模型接着一段已有的 assistant 内容往下写；想把被打断的半截回复续上时查

    ??? note "实测：插话后用它续半句"

        - **插话无关紧要时续写**：用户只说「嗯」「继续」，把半句设 `prefix: true` 走 `/beta`，接得上
        - **想定下回应的开头**：插话后再加一条 `prefix: true` 的 assistant，比如「啊？」，正常
