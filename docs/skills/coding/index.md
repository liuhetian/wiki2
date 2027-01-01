---
weight: 40
---

# 写代码

- [新建项目](new-project/index.md) —— 用户要新建一个项目、还没开始写代码时用：先让用户写好只有标题、背景、决策的 README（可选用范围铁闸、架构先知协助定边界与选型），再照 README 推荐常驻 prompt、harness 和 skill，用户定了才写进 `AGENTS.md`；做完之前不写代码；编码守则、范围铁闸、架构先知是它的子 skill（编码守则吸纳自 multica-ai/andrej-karpathy-skills，MIT，中译）
- [文档开发法](subwiki/index.md) —— 自己开发的项目要长期维护时用：文档写在项目的 `docs/` 里，六个固定板块讲背景与现状、需求、运维、开发、时间线和待办，由 AI 跟着代码维护；AI 也要来用这个项目时，再由项目的服务把它挂成站点，人读 HTML、AI 读 .md；要在文档里嵌接口的实时数据、要把它收进本 wiki 的项目板块，各有一页可选
- [骨架开发法](skeleton-dev/index.md) —— 后端结构复杂、怕 AI 一次生成一大堆代码读不过来时用：先出一份结构是真的、函数体留空的骨架给人读和批准，再复制成副本写实码；之后改设计都先改骨架，用对齐检查脚本防两边漂移
- [FastAPI 后端](fastapi/index.md) —— 依赖注入、SQLModel 分层建模、按需参考的一整套后端约定
- [Dashboard 后台](dashboard/index.md) —— 形状目录 + 每形状一个可玩的活 demo
- [Lieflat Charts](lieflat-charts/index.md) —— 模板驱动的单色编辑型数据可视化：从数据形状选图，48 张图一图一页，配可运行的模板
- [Hairline 等距线稿图](hairline/index.md) —— 要给网页画一张会回应指针的等距线稿插图时用（产品页主图、空状态、文档配图；给一个想法，或一个现成的 SVG 图标、标志）：在 @lucasmarkes/hairline 的固定引擎上只写一个图形文件，守十条规则，构建、校验、拍八张图看样直到合格，交一个零依赖、双击就能打开的单文件 HTML（吸纳自 lucasmarkes/hairline，MIT）
- [网站部署](site-deploy/index.md) —— 要把一个网站发到线上时用：按纯静态、口令站、有服务三种挑路线，带视频等大文件的公开站走私有 COS 桶加 CDN 加用量封顶，其余走 EdgeOne Makers；每条路线几页步骤，配脚本；另有子账号按前缀授权、限时分享地址两页
