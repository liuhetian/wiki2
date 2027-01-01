# CLAUDE.md

个人 wiki：同一份 markdown，人看网页，AI 读转换出来的 Markdown 副本。用 Zensical 构建，配置在 `zensical.toml`。

**写或改任何页面，先读 `docs/skills/base/wiki-guide/index.md`**，规矩只写在那一页，这里不重复。

## 命令

```bash
uv run zensical serve -a 0.0.0.0:8137   # 预览，改内容自动刷新；--8<-- 的路径写错它会直接退出，改对后重新启动
uv run zensical build                   # 构建到 site/，输出要是 No issues found
sh scripts/pack.sh <skill 目录名>        # 改了带 bundle 的 skill 就重打；--check 列出过期的
sh scripts/seal.sh <文件>.age            # 把私密内容加密成文件，内容从标准输入读
bash scripts/deploy.sh                          # 构建当前工作区，传到站点桶，清 CDN 缓存
bash scripts/setup-lfs.sh               # 新 clone 跑一次：把 git-lfs 接到 COS 的 LFS 桶，之后 push、pull 自动传图
```

## 要知道的

- **提交、部署都等用户说**。部署是在仓库根跑 `bash scripts/deploy.sh`：它发的是当前工作区的样子，没提交的改动也会上线，跑之前提醒用户
- **渲染效果由用户自己看**，AI 不截图、不开浏览器
- **给 AI 的副本是网页转回来的**，转换前经过 `scripts/pre.py`。它和 `docs/vendor/fill.js` 里填空、分支的标记写法要一致，改一边就改另一边
- **升级 Zensical 之后**，在一个带填空的页面上点一次复制：`fill.js` 靠复制按钮上的 `data-md-copy-url` 认出它，这个属性改了名填空会悄悄失效
- **私密内容只在 HTTPS 或 localhost 下能解锁**
- **图片等大文件走 git-lfs**，规则在 `.gitattributes`，真身在 `.env` 里 `LFS_BUCKET` 的 `LFS_PREFIX/` 下；这个桶所有项目共用，一个项目一个前缀
- 自己写的前端在 `docs/vendor/`，按需引入的规则在 `overrides/main.html`，每个文件开头有说明
