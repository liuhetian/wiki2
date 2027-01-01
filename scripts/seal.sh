#!/bin/sh
# 把私密内容加密，两种用法。都用公钥加密，不需要口令。
#   sh scripts/seal.sh               输一行（不回显），打印 age:… 一整串，贴进正文的反引号里，用于句子里的短内容
#   sh scripts/seal.sh <文件.age>    内容从标准输入读（粘贴后 Ctrl-D，或用管道），存成文件，正文里链到它，用于多行内容
# 网页上点开输口令解锁；命令行用 age -d -i <私钥文件> 解。
# 私钥在 ~/.config/age/wiki.key，不进仓库；用口令锁住的副本内嵌在 docs/vendor/age-init.js。换钥匙对时两处一起改。
set -eu
PUB=age1clt8yf9p6yp6umdg6lyqzt7vgs0ht37c3zky4rtf43ygsyy8e55q55ucr6
if [ $# -eq 1 ]; then
  age -r "$PUB" -a -o "$1"
elif [ $# -eq 0 ]; then
  printf '要加密的一行：' >&2; stty -echo 2>/dev/null || true; IFS= read -r plain; stty echo 2>/dev/null || true; echo >&2
  [ -n "$plain" ] || { echo "空的，没加密" >&2; exit 1; }
  printf 'age:%s\n' "$(printf '%s' "$plain" | age -r "$PUB" | base64 -w0)"
else
  echo "用法见本文件开头" >&2; exit 1
fi
