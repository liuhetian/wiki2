---
weight: 70
---

# 开发工具

- [Teable](https://github.com/teableio/teable) —— 不是又一个在线表格，是套了表格外壳的 Postgres：程序管结构和联动计算，模型只填 AI 字段。更像 Airtable，计算字段在应用层算，不靠触发器
- [Coolify](https://github.com/coollabsio/coolify) —— 和 Podman 不在一层：不是容器引擎，是坐在 Docker 之上的自托管 Heroku，SSH 进目标机构建镜像再拉起
- [Pyodide](https://github.com/pyodide/pyodide) —— 不是把 Python 翻译成 JS，是把 CPython 解释器编译成 WebAssembly。import 是同步的、下载只能异步，所以包要先装进内存文件系统
- [Frappe Gantt](https://github.com/frappe/gantt) —— 给网页用的甘特图组件：只画图、改内存里的任务，不存也不排期，存回后端要用的人自己接
- [Hairline](https://github.com/lucasmarkes/hairline) —— 33 张会回应指针的等距线稿交互插图，给网页用；仓库里另带一个让 AI 在同一引擎上画新图形的 skill
- [exe-reverse](https://codeberg.org/reverse-skill-lab/exe-reverse) —— 逆向 Windows 本地软件的 agent skill：先按三条轴给目标分类，过了门禁才动手打补丁，约 40 篇技术参考和 17 个脚本
