#!/bin/sh
# 把私密内容加密成 .age 文件：sh scripts/seal.sh <输出文件.age>，内容从标准输入读（粘贴后 Ctrl-D，或用管道）。
# 用公钥加密，不需要口令。正文里链到这个文件，网页上点开输口令解锁；命令行用 age -d -i <私钥文件> 解。
# 私钥在 ~/.config/age/wiki.key，不进仓库；用口令锁住的副本内嵌在 docs/vendor/age-init.js。换钥匙对时两处一起改。
set -eu
[ $# -eq 1 ] || { echo "用法：sh scripts/seal.sh <输出文件.age>" >&2; exit 1; }
age -r age1clt8yf9p6yp6umdg6lyqzt7vgs0ht37c3zky4rtf43ygsyy8e55q55ucr6 -a -o "$1"
