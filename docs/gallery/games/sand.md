---
weight: 120
title: 切沙
---

# 切沙 · 摄影棚

往下拖刀切开彩沙，看薄片倒下、崩散，切面露出彩虹和螺旋。八块沙切完还能再切一块八色砖。

<iframe src="/gallery/games/assets/sand/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="切沙 · 摄影棚"></iframe>

[单独打开](assets/sand/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/sand/source.tar.gz)

按住往下拖，把刀压到底才切下一片，左右拖能调厚薄。换到波浪刀时，留意切面上的起伏；用压板时，按住不动就会往下压。第八块沙堡可以自由换三样工具；最后八种颜色重新压成一块砖，依然能切。点「重来」换一盘配色。

## 提示词 { #prompt }

> 沙块摆在台子中央。按住往下拖，刀压进沙块；拖到底，切下一片。片倒下去，散开。松手，刀抬起来，自动挪到下一刀的位置。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/sand/prompt.txt"
    ```

## 做法 { #source }

沙片散开时颗粒正好从缺口掉出来：每颗沙粒在切片里都有一个起始位置，切片向前倒，碎裂从上缘向下推进；颗粒和切片表面用同一个随机函数判断哪里先碎，粒子飞出来的位置也就正好空出一块。

要改就[下载工程](assets/sand/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，打开 `http://localhost:5228`，`npx vite build` 出成品。
