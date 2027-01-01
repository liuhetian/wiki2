---
weight: 70
title: 多米诺
---

# 多米诺 · 积木长龙

沿着地板摆一串骨牌，点倒第一块，让最后一块撞响机关，叫醒木偶。

<iframe src="/gallery/games/assets/domino/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="多米诺 · 积木长龙"></iframe>

[单独打开](assets/domino/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/domino/source.tar.gz)

按住地板拖到机关前，骨牌会沿着手势排开。想先看连锁效果就选「帮我摆」，等提示变成「摆好了」，点第一块。中途断了，在缺口补几块，再点晃动的那块继续；机关响过，醒来的木偶把新一盒骨牌送去下一段。

## 提示词 { #prompt }

> 按住在地板上拖，骨牌沿着手指走过的线一块块落下来，自动等距、自动朝向。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/domino/prompt.txt"
    ```

## 做法 { #source }

每块骨牌都有一个跟着它转动的长方体。程序算出它倾到多大角度会碰到下一块，再检查途中有没有更早撞上的障碍；只有撞得到，倾倒的动作才会传下去。

要改就[下载工程](assets/domino/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，`npx vite build` 出成品。
