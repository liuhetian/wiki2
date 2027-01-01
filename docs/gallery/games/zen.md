---
weight: 100
title: 枯山水
---

# 枯山水 · 耙沙

用木耙绕石头拖出一圈圈沙纹。耙满一庭，镜头升到正上方，画上落一枚红印。

<iframe src="/gallery/games/assets/zen/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="枯山水 · 耙沙"></iframe>

[单独打开](assets/zen/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/zen/source.tar.gz)

按住沙面慢慢画一条弧线，再横穿过去，新纹路会盖住旧纹路。默认七齿，选「细耙」换五齿，「宽耙」换九齿，再点一次回到七齿。「石纹」绕着石头画出成圈的纹路，「抹平」让木板推平整片沙面，「重来」换一个庭院布局。

## 提示词 { #prompt }

> 按住拖动，木耙跟着指针走，耙过的沙面留下 7 道平行的沟。笔画怎么弯，沟纹就怎么弯。新的一笔盖掉旧的。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/zen/prompt.txt"
    ```

## 做法 { #source }

转弯时沟和沙脊能一起留下来，靠的是一张高度图：先把一个耙齿压出的沟底和两边隆起的沙脊存成一条曲线，木耙移动时沿每一齿的轨迹把这条曲线写进高度图；另一项数值记这里有没有耙过，反复经过同一处也只算一处。

要改就[下载工程](assets/zen/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，打开 `http://localhost:5226`，`npx vite build` 出成品。
