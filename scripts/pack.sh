#!/bin/sh
# 打整包：sh scripts/pack.sh [skill 目录名...]，不写就把已有整包的全部重打；--check 只查哪些过期。要 GNU tar。
# 包里没有 index.md，它变成 SKILL.md：frontmatter 只留 name 和 description，开头加版本检查。
# 版本号是打包时间，内容变了才换：写死在 SKILL.md 里，也写在站上的 update.txt 开头（后面跟更新命令）。
# 本地 curl 下 update.txt，用 grep 去掉带自己版本号的那行：输出为空就是最新，否则就是更新命令。
# 站点地址取自 zensical.toml 的 site_url，写死在包里；换了地址要全部重打。
set -eu
cd "$(dirname "$0")/.."
check=; [ "${1:-}" != --check ] || { check=1; shift; }
site=$(sed -n 's/^site_url = "\(.*\)"/\1/p' zensical.toml)
[ $# -gt 0 ] || set -- $(find docs -name '*.tar.gz' -not -path '*/assets/*' -exec basename {} .tar.gz \;)
tmp=$(mktemp -d); trap 'rm -r "${tmp:?}"' EXIT
stale=0
for n in "$@"; do
  d=$(find docs -type d -name "$n" -not -path '*/assets/*')
  [ -f "$d/index.md" ] || { echo "$n：没找到唯一的 skill 目录" >&2; exit 1; }
  # skill 里不留填空：装到本地没人填。带填空的 prompt 放 docs/bookmarks/prompts/
  if find "$d" -name '*.md' -exec awk '/^[[:space:]]*(```|~~~)/{f=!f; next} !f{l=$0; gsub(/`[^`]*`/, "", l); if (l ~ /<(input|textarea|select)([[:space:]]+[a-z-]+=|>)/) {print FILENAME ":" FNR ": " $0; bad=1}} END{exit !bad}' {} + >&2; then echo "$n：上面这些地方有填空，skill 里不能有" >&2; exit 1; fi
  url=$site${d#docs/}
  tar -ch --exclude='.*' --exclude='__pycache__' --exclude='*.pyc' --exclude="$n/$n.tar.gz" -C "$d/.." "$n" | tar x -C "$tmp"
  s=$tmp/$n
  rm -f "$s/update.txt"
  ver=$(cut -d' ' -f1 "$d/update.txt" 2>/dev/null) || ver=
  {
    cat <<HEAD
---
name: $n
$(grep -m1 '^description:' "$d/index.md")
allowed-tools: Bash(curl -fsm 5 $url/update.txt *)
---

!\`curl -fsm 5 $url/update.txt | grep -v @VER@ || true # 有输出就先照着更新\`
HEAD
    sed -e '1,/^---$/{1!{/^---$/!d}}' "$d/index.md" | sed -e '1,2d'
  } > "$s/SKILL.md"
  rm "$s/index.md"
  # reference 里链回入口的，跟着改名
  find "$s" -mindepth 2 -maxdepth 2 -name '*.md' -exec sed -i 's|](\.\./index\.md|](../SKILL.md|g' {} +
  find "$s" -mindepth 3 -maxdepth 3 -name '*.md' -exec sed -i 's|](\.\./\.\./index\.md|](../../SKILL.md|g' {} +
  mv "$s/SKILL.md" "$tmp/$n.md"
  # $1：版本号
  pack() {
    sed "s/@VER@/$1/" "$tmp/$n.md" > "$s/SKILL.md"
    tar -c --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner -C "$tmp" "$n" | gzip -n > "$tmp/$n.tar.gz"
  }
  pack "$ver"
  if [ -n "$ver" ] && cmp -s "$tmp/$n.tar.gz" "$d/$n.tar.gz"; then [ -n "$check" ] || echo "$n 没变"; continue; fi
  if [ -n "$check" ]; then echo "整包过期，跑 sh scripts/pack.sh $n"; stale=1; continue; fi
  ver=$(date +%Y%m%d-%H%M%S)
  pack "$ver"
  cp "$tmp/$n.tar.gz" "$d/$n.tar.gz"
  echo "$ver 是新版，先在项目根目录运行 curl -fsSL $url/$n.tar.gz | tar xz -C .agents/skills ，再重新读 $n 的 SKILL.md" > "$d/update.txt"
  echo "$n 已重打，版本 $ver"
done
exit $stale
