---
weight: 110
title: 泡泡纸
---

# 泡泡纸 · 拆快递

点破一颗，或按住划破一串。鼓起的塑料膜慢慢贴平，露出三个包裹里藏的东西。

<iframe src="/gallery/games/assets/bubble/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="泡泡纸 · 拆快递"></iframe>

[单独打开](assets/bubble/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/bubble/source.tar.gz)

点一下捏破一个泡，按住沿一排划过去就能连着捏。碰到瘪下去又弹回来的，等它鼓起来再按一次。左上角显示还剩几个泡；清完一张，包装膜会被揭走；三件东西都摆在桌上后，还可以逐件点一点。

## 提示词 { #prompt }

> 点一下，破一个泡。按住划过去，一路破一串。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/bubble/prompt.txt"
    ```

## 做法 { #source }

有些泡要按两次：每张膜铺好时随机挑出约一成的泡，第一次按到只压瘪再回弹；回弹头 0.16 秒内的触碰不算第二次，手指划过时就不会顺便把它们也捏破。

要改就[下载工程](assets/bubble/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，打开 `http://localhost:5227`，`npx vite build` 出成品。
