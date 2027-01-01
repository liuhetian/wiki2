---
title: 图像生成
weight: 10
description: "一个 prompt 用 gpt image 出中式仙侠仙女半身照；gpt image 味道重，和实拍原图并排能看出皮肤、头发上的颗粒，用 nano banana 一句话重绘成三维 CG 质感"
---

# 图像生成（image generation）

gpt image 出的图味道太重，和实拍并排一眼能看出来；交给 nano banana 用一句话重绘，质感就换了。在[领域地图](../../index.md#maps)里属于内容生成，重绘（image-to-image）是它的后处理。

## 出图：一个 prompt { #basic }

```{.text .wrap}
生成一张精致的三维 CG 质感的中式仙侠风仙女半身照

柔和的暖金色日光从侧后方斜照进来，掠过女子的脸颊、金丝发冠和薄纱，在青灰色的宫殿背景上留下虚化的竖向光斑。
```

<figure markdown>
![gpt image 出的中式仙侠仙女半身照](assets/fairy-gpt-image.webp){ width="420" }
<figcaption>gpt image</figcaption>
</figure>

## 重绘：gpt image 味道过重 { #redraw }

左边是 gpt image 照着实拍姿势出的 [SEOA](https://wiki.liuhetian.work/gallery/personas/seoa.md) 9 张，右边是对应的实拍原图，位置一一对应：

<figure markdown>
![左 gpt image 出的 SEOA 9 张，右对应的实拍原图，姿势一一对应](assets/seoa-vs-reference.webp)
<figcaption>左：gpt image；右：实拍原图</figcaption>
</figure>

把通用功能那张仙女图交给 nano banana：

```{.text .wrap}
重构这张图为精致的三维 CG 质感
```

<figure markdown>
![nano banana 重绘后的仙女半身照](assets/fairy-nano-banana.webp){ width="420" }
<figcaption>nano banana 重绘</figcaption>
</figure>

<figure markdown>
![脸部同一位置对比：左 gpt image，右 nano banana](assets/fairy-face-compare.webp)
<figcaption>脸部同一位置：左 gpt image，右 nano banana</figcaption>
</figure>
