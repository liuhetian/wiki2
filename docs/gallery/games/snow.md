---
weight: 50
title: 铲雪车
---

# 铲雪车 · 雪夜山路

沿山路推开积雪，点亮沿途的窗灯。顶开大雪堆，救出来的伙伴会跟在车后。

<iframe src="/gallery/games/assets/snow/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="铲雪车 · 雪夜山路"></iframe>

[单独打开](assets/snow/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/snow/source.tar.gz)

按住空格、↑ 或 W 开车，松手就停。也可以在画面上按住，往路的前方拖得越远，车就开得越快。手机上按住右下角的「开车」。碰到拦路的雪堆时继续按住；救出第六位伙伴后，切到「俯瞰」看队伍最前面那一位挥手回家。

## 提示词 { #prompt }

> 按住往前开。铲刀前面的雪越积越高，积满了向两侧甩出去，落成路边的雪墙。身后留下一条干净的深色路面。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/snow/prompt.txt"
    ```

## 做法 { #source }

铲刀前的雪是一整张会变形的网格：积雪量决定它鼓多高，停车时塌下去，甩雪时两端先翻出铲刀；网格上的褶皱不断往前走，看起来像新雪不断卷上来。

要改就[下载工程](assets/snow/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，`npx vite build` 出成品。
