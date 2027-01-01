---
weight: 10
---

# AI 助手

一个常驻的 Agent 和它周围的通道：收邮件、调各家 AI 接口、一台配好的开发机。只给自己用。

地址：中转一家厂商一个子域名。国内机是 `deepseek-proxy`、`autodl-proxy`、`xiazaitool-proxy`、`tikhub-proxy`、`baidu-proxy`，都在 `liuhetian.work` 下；海外机是 `codeproxy.reverse-pro.xyz`、`openrouter.reverse-pro.xyz`。收件域名是 `liuhetian.work` 和 `email.liuhetian.work`。

怎么用：

- **调接口**：照厂商官方 SDK 写，base URL 换成中转域名，key 换成 `.env` 里的 `MY_API_KEY`。
- **收邮件**：让数据源往收件别名发信，信落在 `/var/lib/mail-intake/raw/<别名>/<日期>/`，一封一个 `.eml`。

## 需求

AI助手经常迁移服务器，折腾来折腾去，所以目标是根据这个文档，能够快速重新搭建出来一个：

- 每日整理邮件，关注数字人、tts、llm、流行的skill、新模型
- 每个月检查使用的仓库的更新，例如 fastapi zensical langfuse 等等
- 每周检查 github 趋势
- 整理AI意见领袖
- 论文分析
- Agent 只拿一个网关 token，不存厂商 key
- 新 Ubuntu 机器从零配到能写代码

## 方案

### 解决方案

- **收邮件**：不装邮件服务。一个 `aiosmtpd` 进程在 25 端口接住投递，原样存成 `.eml`。
- **收件地址**：只收白名单里的别名，其余回 `550`。25 端口对全网开放，别名是唯一的门槛，当口令保密。
- **落盘**：先写 `.part` 再 rename。文件名是时间戳加内容 sha256 前 12 位，落盘前按哈希找一遍，重投只留一份。不用 `Message-ID` 去重，发送方可能根本不写。
- **本地出错回 4xx**：发送方会自己重投；回 5xx 是永久退信。
- **喂 AI**：`.eml` 不改，JSON 每次从它解析；正文截断，每条带 `source` 指回原件。读没读过另存一层，`read/` 下一封一个同名文件，先吐 JSON 再打标记。
- **邮件正文是不可信输入**：进 prompt 时标成数据段；助手要发信、改文件、调 API 的动作走人工确认。
- **中转**：Caddy 验网关 token，换成真实的 `Authorization`，其余原样转发。一家厂商一个子域名、一个 `.caddy` 文件，国内厂商放国内机，海外厂商放海外机。
- **配置全放 `/etc/caddy`**：key 在 `gateway.env`，root 所有、0600。各家用同一个网关 token，由用户自己定。
- **日志**：只留时间和状态码。
- **要签名或令牌会过期的厂商**：Caddy 做不了，改用这家带 Bearer key 的 OpenAI 兼容接口。百度文字识别用 IAM API Key[^baidu]，长期有效。
- **开发环境**：按 zsh、uv、Node.js 的顺序装。装完 zsh 先 `export SHELL="$(command -v zsh)" && exec zsh`，再装 nvm。

踩过的坑：

- 地址用子域，MX 就要配在子域上，父域的管不到。收件端的域名列表漏一个，那个域的信全被 `550`。
- `Controller(hostname=)` 是监听地址，`server_hostname=` 才是 `220` 里报出去的主机名；写混了不报错。
- 从外网探 25 端口，`Connection refused` 说明包到了、只是没进程在听；`timeout` 才可能是被拦。
- Caddy 要 2.11 以上，Ubuntu 自带源里的只有 2.6.2。
- 官方 unit 的 `--environ` 会把 key 打进 journal，用 drop-in 去掉。`autosave.json` 里是展开后的明文 key，导出的配置别往外贴。
- 校验配置用 caddy 用户跑。用 root 跑会建出 root 属主的日志文件，Caddy 就写不进去了。
- 被 `import` 的文件多吃一层转义，`request_body` 正文开头要写 `\\{`。只写 `\{` 时正文被替换成空，上游只回一句「500 网络不稳定」。
- Caddy 和直连结果不一样时，把上游临时指到本机 `nc -l`，看实际发出的报文再猜。
- 中转只认 `Authorization: Bearer`。Anthropic SDK 默认把 key 放进 `x-api-key`，会 401，改用 `auth_token=`。
- AutoDL 的真实令牌前面不带 `Bearer`。
- 百度「应用列表」里那对 API Key、Secret Key 填进来不能用，回 `error_code 23`。百度出错也回 HTTP 200，按状态码统计会把失败算成成功。
- 不改 `$SHELL` 就装 nvm，它只写 `~/.bashrc`[^nvm]，zsh 里找不到 `node`。`chsh` 和单独 `exec zsh` 都不更新 `$SHELL`。补救是带 `PROFILE="$HOME/.zshrc"` 重跑安装命令。

取舍：

- 不能发信，人不能用邮件客户端收信。
- 明文收信，没有 STARTTLS；不校验 SPF、DKIM，发件人可伪造。
- `.eml` 只增不减。
- 只有一个调用方，日志分不出请求来自谁；统计只有次数和状态码，不是用量和账单。
- 改了网关 token，每个 Agent 的 `.env` 都要跟着改。

### 其他方案

| 方案 | 没选的原因 |
|---|---|
| Postfix 加 Dovecot | 排队、分发、IMAP、外发都用不上，多一套配置和攻击面。要发信或给人留信箱时才上 |
| catch-all，按收件地址分目录 | 知道域名的人就能往任意地址投信占磁盘 |
| 只存解析后的 JSON | 解析逻辑改了，历史邮件没法重跑 |
| nginx | SSE、WebSocket、长连接、证书都要手配 |
| new-api | 可以，但没必要 |
| 在 Caddy 旁边加一个服务改写请求 | 下载狗的 token 在 JSON 正文里，Caddy 的 `request_body` 就能改写 |
| 百度 access_token、AK/SK | 前者 30 天过期，后者每次要现算签名 |
| Caddy 放进 docker | 要占宿主机的 80、443，放进容器也得用 host 网络 |

[^baidu]: [百度智能云《API Key 鉴权机制》](https://cloud.baidu.com/doc/AI_REFERENCE/s/Hm5us339w)
[^nvm]: [nvm 安装脚本的 `nvm_detect_profile`](https://github.com/nvm-sh/nvm/blob/v0.40.3/install.sh#L278-L317)
