---
title: 角色绑定
weight: 20
description: "角色绑定（2D character rigging）：给一段描述或一张参考图，出一套能动的二维角色素材；列出三个细分方向和英文名，拆件绑定、矢量代码、逐帧画三条路线各附本站做过的例子"
---

# 角色绑定（2D character rigging）

给一段描述或一张参考图，出一套运行库能直接驱动的二维角色素材：部件、部件之间的关联、能调的参数。和[图像生成](../image-generation/index.md)的差别不在画的是不是角色，在出来的东西能不能动：那边出一张静态的图，这边出的素材能被运行库驱动。在[领域地图](../../index.md)的「内容生成」一组；素材做好以后怎么动，归[二维角色动画](../../transformation/2d-character-animation/index.md)。

- **Spine 的骨骼数据 AI 能直接写**：骨骼、权重、关键帧都是 JSON 里的数。橘猫的 8 根骨骼、2 个加权网格、三段动画全是代码生成的
- **生图拆出来的部件要逐个检查**：橘猫的身体层里重复画了一条前腿，重画后才能用
- **没有美术就走矢量代码**：鹈鹕骑自行车是一句话 prompt 写出来的，没有一张图片
- **逐帧画用代码画，绕开前后不一致**：本站的像素图集是 8 个方向乘 5 个动作，没让生图模型逐帧出
- **Live2D 这条本站只核对了成品，没重做**：大肥鱼读出 32 个参数、35 个绘制部件，11 个动作和 4 个表情逐帧求值通过
- **导出成功不等于形变正确**：绑定后要逐个参数拖一遍，再组合着拖

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 只有一张整图，要切成部件、补全被挡住的地方 | [拆层与补画](#layers) | layer separation、layer decomposition、inpainting |
| 部件要能动，拖一个控制点哪些像素跟着走 | [绑定](#rigging) | rigging、mesh weights、deformer |
| 要一群各不相同的角色 | 参数与变体 | parametric character、character variants |

## 三条路线 { #routes }

差别在从哪一步开始：先有一张画再切开，直接用代码写出形状，还是每一帧都画全。

| 路线 | 产出 | 成本落在哪 | 出变体 | 什么时候选 |
|---|---|---|---|---|
| 拆件绑定（Spine） | 图集加骨骼数据 | 拆图补画和绑定 | 换部件图，骨骼和绑定沿用 | 已有好立绘要保住画质；身体动作多、要换附件 |
| 拆件绑定（Live2D） | 分层 PSD 加 `.moc3` 和参数 | 同上 | 同上 | 以正面立绘为中心，连续调脸部参数 |
| 矢量代码（SVG） | 一个 SVG 或 HTML 文件 | 每个形状都是坐标，靠看图迭代；只有平涂和渐变 | 改数就是另一个角色 | 没有美术，要 AI 一句话做出能动的角色 |
| 逐帧画（sprite sheet） | 精灵图集 | 帧数乘方向乘动作 | 每个变体一套新图 | 像素风、动作固定，或者要放进 3D 场景 |

要大角度自由视角，三条都不合适，换[三维生成](../3d-generation/index.md)。

## 相邻任务 { #neighbors }

常和角色绑定放在一起，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| [二维角色动画](../../transformation/2d-character-animation/index.md) | 2D character animation | 管素材做好以后怎么动、怎么切换动作、怎么对嘴型 |
| [图像生成](../image-generation/index.md) | image generation | 管整张立绘从哪来、画得好不好 |
| [三维生成](../3d-generation/index.md) | 3D generation | 出的是三维模型；那边的代码拼和这里的矢量代码是同一个思路 |

## 拆层与补画 { #layers }

橘猫：AI 用生图模型把参考图逐个拆成透明部件并补画，再用代码生成骨骼数据，交给 Spine 运行库播放。

<video src="/posts/domains/generation/character-rigging/assets/cat-spine.mp4"
       poster="/posts/domains/generation/character-rigging/assets/cat-spine-poster.png"
       autoplay loop muted playsinline controls preload="metadata"
       style="display:block;width:100%;max-width:600px;margin:auto;border-radius:12px"></video>

[切换动作、暂停或查看骨骼](assets/cat.html){ target="_blank" rel="noopener" }

- **重复的部件**：身体层里多画了一条前腿。重画成只有一只落地的前爪，抬起的那只单独成层
- **现成工具只管到拆层**：See-through 出分层 PSD，绑定不在它的范围内[^see-through]

!!! warning "拆图要给变形留余量"

    眼白、瞳孔、睫毛分别成层；嘴巴画出张开时的口腔；被头发或手臂遮住的部分补完整。少画一层，绑定时就没有东西可动。[^psd2live]

## 绑定 { #rigging }

| 做法 | 能做到 | 本站的例子 |
|---|---|---|
| 关节：部件整块跟着分组或骨骼转 | 刚性的转和移 | 鹈鹕的 `<g>` |
| 网格权重：顶点按权重跟几根骨骼 | 拉伸、弯折，小幅转脸 | 橘猫的 2 个加权网格 |
| 变形器加关键形：一个参数的每个取值存一个网格形态 | 连续的脸部角度、眼睛开合、嘴型 | 大肥鱼的 32 个参数 |

**Spine：代码直接写。** 橘猫的素材来源和转换见[来源记录](../../transformation/2d-character-animation/assets/sources.json)。

**Live2D：照大肥鱼的教程核对，没有从原图重做。**[^dafeiyu-tutorial] 流程是 See-through 拆层补画出分层 PSD，PSD2Live 沿透明轮廓建网格、建变形器、绑参数、加动作和物理，导出 `.cmo3` 工程和 `.moc3`、`.model3.json`、贴图、动作文件。[^psd2live]

- **核对了什么**：作者的 SHA-256 清单和模型包；用官方 Cubism Core 读出 32 个参数、35 个绘制部件，逐帧求值 11 个动作和 4 个表情[^dafeiyu]
- **记录在哪**：[文件核对记录](assets/dafeiyu-evidence.json)、[运行库验证结果](../../transformation/2d-character-animation/assets/live2d-validation.json)
- **能拖参数的演示**：在[二维角色动画](../../transformation/2d-character-animation/index.md#routes)，模型和播放器也放在那边

!!! warning "导出成功不等于形变正确"

    逐项检查：闭眼有没有残留瞳孔，张嘴有没有露底，转头时五官和头发有没有错位，再组合多个参数检查。[^psd2live]

??? abstract "作者提供的制作阶段姿态对照"

    <figure markdown>

    ![大肥鱼参数姿态对照：手臂、耳朵与尾巴的变化](assets/dafeiyu-motion-poses.png){ loading=lazy }

    <figcaption>作者提供的制作阶段姿态对照：手臂关节、耳朵和尾巴的参数变化；不是本站运行截图。</figcaption>
    </figure>

## 矢量代码 { #vector }

鹈鹕：形状、关节、动画都是一段文本，AI 一口气写出来。演示、prompt 和完整源码在 Gallery 的[鹈鹕骑自行车](https://wiki.liuhetian.work/gallery/animation/pelican-bicycle.md)。

<iframe src="https://wiki.liuhetian.work/gallery/animation/assets/pelican-bicycle.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="鹈鹕骑自行车：纯 SVG 绘制、脚本驱动的二维动画"></iframe>

树只画一次，用 `<use>` 摆满，整层再平铺两份做视差：

```html title="pelican-bicycle.html:195-206"
--8<-- "posts/domains/assets/src/pelican-bicycle.html:195:206"
```

腿是几条线段，端点留空，脚本每帧算：

```html title="pelican-bicycle.html:354-364"
--8<-- "posts/domains/assets/src/pelican-bicycle.html:354:364"
```

节点一多或用上滤镜，浏览器就卡。

## 逐帧画 { #sprites }

本站的例子在 Gallery 的 [3D 像素幸存者](https://wiki.liuhetian.work/gallery/games/terrace-survivors.md#faq-sprites)：8 个方向乘 5 个动作的像素图集，用代码画出来。

## 来源存档 { #sources }

??? abstract "大肥鱼成品文件与资源引用核对记录"

    ```json
    --8<-- "posts/domains/generation/character-rigging/assets/dafeiyu-evidence.json"
    ```

??? abstract "一手文档短句摘录、出处与读取日期"

    ```text
    --8<-- "posts/domains/generation/character-rigging/assets/sources-excerpts.txt"
    ```

[^dafeiyu-tutorial]: JackCui 小R，[我把大肥鱼做成了Live2D皮套人？可以在线聊天，还能摸耳朵！【附教程】](https://mp.weixin.qq.com/s/1Vf2KdxoBBGvLe_i7mBpsw)，发布并读取于 2026-11-05；读取正文与 29 张原图，未获取文章中的视频。
[^see-through]: shitagaki-lab，[See-through](https://github.com/shitagaki-lab/see-through)，读取于 2026-11-05；Usage 与 Discussion 说明其输出分层 PSD，绑定不在该项目范围，短句摘录见文末来源存档。
[^psd2live]: tsunehimatoi/psd2live，固定于 commit `b496b1b13736ae49e7f806a2a39e89755c3eea21`：[实现概览](https://github.com/tsunehimatoi/psd2live/blob/b496b1b13736ae49e7f806a2a39e89755c3eea21/docs/zh/spec/IMPLEMENTATION_COMPARISON.md)、[PSD 素材与命名](https://github.com/tsunehimatoi/psd2live/blob/b496b1b13736ae49e7f806a2a39e89755c3eea21/docs/zh/spec/PSD_LAYER_SPEC.md)、[模型生成及导出实现](https://github.com/tsunehimatoi/psd2live/blob/b496b1b13736ae49e7f806a2a39e89755c3eea21/src/main/kotlin/io/github/psd2live/core/PSD2LivePipeline.kt)，读取于 2026-11-05；本次读文档与代码，未运行该工具。
[^dafeiyu]: Jack-Cherish/dsi，固定于 commit `84f518088c2fc727af628d65ffe85ec01a91254e`：[模型包](https://github.com/Jack-Cherish/dsi/blob/84f518088c2fc727af628d65ffe85ec01a91254e/dafeiyu/assets/character.airi.zip)、[PSD 与 Cubism 工程](https://github.com/Jack-Cherish/dsi/tree/84f518088c2fc727af628d65ffe85ec01a91254e/dafeiyu/assets/source)、[作者校验清单](https://github.com/Jack-Cherish/dsi/blob/84f518088c2fc727af628d65ffe85ec01a91254e/dafeiyu/SHA256SUMS)，读取于 2026-11-05；只提取模型制作产物，姿态图来自该版本的 `dafeiyu/docs/images/motion-poses.png`。
