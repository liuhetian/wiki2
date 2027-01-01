#!/usr/bin/env bash
# 把这个 clone 接上 COS 后端的 git-lfs。每台机器、每个 clone 跑一次：bash scripts/setup-lfs.sh
# 之后 git push 自动把图片等大文件传进 LFS 桶，git pull 自动取回。
# 先要有：git-lfs；uv sync 装出来的 .venv；仓库根的 .env（字段见 scripts/lfs-cos-agent.py 开头）。
# 只写文字、不碰图片的机器不用跑：克隆时带 GIT_LFS_SKIP_SMUDGE=1，图片在本地是几行字的指针，照常写、照常提交。
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
[ -x "$ROOT/.venv/bin/python" ] || { echo "缺 .venv，先 uv sync" >&2; exit 1; }
[ -f "$ROOT/.env" ] || { echo "缺 .env" >&2; exit 1; }

git lfs install --local
git config lfs.customtransfer.cos.path "$ROOT/.venv/bin/python"
git config lfs.customtransfer.cos.args "$ROOT/scripts/lfs-cos-agent.py"
git config lfs.standalonetransferagent cos
echo "已接入：大文件存到 .env 里 LFS_BUCKET 的 LFS_PREFIX/ 下"
