#!/usr/bin/env bash
# 把当前工作区构建出来，发到线上：bash scripts/deploy.sh
# 发的是现在这个目录里的样子，没提交的改动也会上线。哪台机器都可以跑，后跑的覆盖先跑的。
# 要有：uv sync 装出来的 .venv；仓库根的 .env（COS_BUCKET、COS_REGION、COS_SECRET_ID、COS_SECRET_KEY、COS_DOMAIN）。
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
set -a; source .env; set +a
trap 'rm -rf "$ROOT/.deploy.toml" "$ROOT/.cos.conf"' EXIT

# 1. 构建到单独的目录，不动预览服务正在用的 site/
rm -rf site-deploy
sed 's/^\[project\]$/[project]\nsite_dir = "site-deploy"/' zensical.toml > .deploy.toml
uv run zensical build --clean --strict -f .deploy.toml

# 2. 上传。桶是私有的，访客经 CDN 读。coscmd 的配置写在仓库里的临时文件，不碰 ~/.cos.conf
COS="$ROOT/.venv/bin/coscmd -c $ROOT/.cos.conf"
$COS config -a "$COS_SECRET_ID" -s "$COS_SECRET_KEY" -b "$COS_BUCKET" -r "$COS_REGION" >/dev/null
cd site-deploy
# 文本类的先带着类型和编码传：COS 按后缀猜类型，.md 会猜成二进制、不带编码，浏览器里是乱码，AI 的抓取工具会拒收。
# 每条都带 -s（内容没变就跳过）；最后的全量同步见内容一致也会跳过，不会把类型盖回去
$COS upload -rs --include '*.md' -H 'Content-Type: text/markdown; charset=utf-8' ./ /
$COS upload -rs --include '*.txt,*.age,*.py,*.sh,*.mjs,*.cjs,*.ts,*.tsx,*.jsx,*.csv,*.toml,*.conf' -H 'Content-Type: text/plain; charset=utf-8' ./ /
$COS upload -rs --include '*.tar.gz' -H 'Content-Type: application/gzip' ./ /
# 全量同步，并删掉桶里多出来的旧文件。上面构建失败的话走不到这里，不会拿空目录清空桶
$COS upload -rs --delete -y ./ /
cd "$ROOT"

# 3. 清 CDN 缓存
.venv/bin/python scripts/cdn.py purge
echo "部署完成：https://${COS_DOMAIN}/（用时 $((SECONDS / 60)) 分 $((SECONDS % 60)) 秒）"
