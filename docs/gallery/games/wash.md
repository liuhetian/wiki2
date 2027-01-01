---
weight: 90
title: 高压水枪
---

# 高压水枪 · 地中海院子

用扇形水柱扫掉青苔，换点射冲开泥层，洗出一院蓝白花砖。

<iframe src="/gallery/games/assets/wash/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="高压水枪 · 地中海院子"></iframe>

[单独打开](assets/wash/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/wash/source.tar.gz)

按住画面喷水，拖动改变落点。先用「扇形」扫一大片，再用「点射」对准仍然发灰的砖缝，停一会儿再移开。依次清洗地面、喷泉、台阶和矮墙，每区洗到 97% 就会自动收尾；洗完后点一下画面，可以转着看整个院子。

## 提示词 { #prompt }

> 按住，水枪朝指针落点喷水。水柱打到哪，哪里的脏东西被冲掉。扫一遍只掉一层，停着冲或来回扫才彻底干净。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/wash/prompt.txt"
    ```

## 做法 { #source }

同一张纹理的四个通道分别记青苔、泥、湿度和流下来的泥水。青苔掉了，底下还能留着泥，所以冲过一遍花砖还是灰的。算干净程度时，青苔占三成，泥占七成，刚冲湿的地面也能算干净。

要改就[下载工程](assets/wash/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，`npx vite build` 出成品。
