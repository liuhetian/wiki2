---
title: 视频合成
weight: 60
description: "视频合成（compositing）：给几层画面和遮罩，叠成一帧；按需求列出十三个细分方向和英文名，附差分抠像、平面追踪两个实测 demo"
---

# 视频合成（compositing）

给几层画面和每层的遮罩，按前后顺序叠成一帧。在[领域地图](../../index.md)的「内容变换」一组，处理对象是视频。

- **只管叠**：遮罩从哪来、层和层怎么对齐、光影对不对得上，要换下面的方向
- **知道它叫什么，比知道用哪个模型要紧**：大半方向是影视后期的老手艺，不靠 AI
- **生成的片子会把静物重画一遍**：每帧边缘挪 1–2 px，拿原图当模板要留容差，见[抠像](#matte)
- **震屏要拆层各震各的**：整个画面一起震不像，原片里前面的 UI 只抖 1–3 px，后面的卡片晃几十 px
- **质检盯一块本该不变的区域的亮度**：掉到原来的 30–70% 是压暗，连续半秒低于 30% 是背景被换，零星几帧是闪白。最可靠的还是抽帧拼图给人看，[读视频](../../../../skills/base/agent-io/reference/read-video.md)出联系图

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜[^blender]。标「前处理」「后处理」的是另一种任务，但流水线少不了。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 背景是纯色，抠出前景 | 前处理：颜色抠像 | chroma key、keying |
| 背景是已知的一张图，抠出前景 | 前处理：差分抠像 | difference matte |
| 背景不固定，抠出前景 | 前处理：AI 抠像，或逐帧手描 | matting、segmentation、rotoscoping |
| 后面的东西要反过来压住前面的层 | 遮挡与分层 | occlusion、holdout matte、depth |
| 贴上去的东西要跟着画面里一块平面动 | 前处理：平面追踪 | planar tracking、corner pin、homography |
| 跟一个点或一个物体，只要位置 | 前处理：点追踪、目标追踪 | point tracking、optical flow、object tracking |
| 把 3D 东西放进实拍 | 前处理：摄像机反求 | match moving、camera tracking、SfM |
| 画面在抖 | 前处理：稳像 | stabilization |
| 合上去的颜色、影子、颗粒和背景对不上 | 光影与颜色匹配 | color matching、shadow、relighting、grain |
| 边缘发毛、有绿边 | 边缘处理 | despill、edge blending、light wrap |
| 擦掉威亚、路人、水印 | 前处理：擦除与修补 | clean plate、inpainting、wire removal |
| 透明视频要在网页上播 | 后处理：透明通道交付 | alpha channel、stacked matte |
| 生成的片子有没有闪白、被换背景 | 后处理：质检 | QC、flash detection、scene change detection |

## 相邻任务 { #neighbors }

常和视频合成放在一起，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| 生成式合成：在遮罩里画新东西、往外扩画面、往后续视频 | inpainting、outpainting、video extension | 是内容生成，归视频生成；本站接了[生图和改图](../../../../skills/base/agent-io/reference/image.md)、[生成视频](../../../../skills/base/agent-io/reference/video/index.md) |

## 抠像：挡板是自己画的，用差分 { #matte }

做游戏 UI 遮挡视频时四种都试过，只有和模板做差能用：

| 做法 | 结果 |
|---|---|
| 颜色抠像 | 挡板上的橙色条纹也被判成遮挡 |
| 深度估计 | 贴在板上的手指和板一样深，判不出前后 |
| SAM | 要等角色整个露头才认得出，手指已经扒在挡板上十几帧了 |
| 和模板做差 | 只剩两只手 |

- **在 ±2 px 内找最像的位置再比**：模型每帧重画挡板，边缘会挪 1–2 px
- **挪得更多就先追踪再比**：手压挡板那段，整块板往下挪了 8 px，上沿露出一条机器人的身子，被判成遮挡
- **影子不算遮挡**：比颜色方向、不比亮度，同色变暗放过；比模板还亮的高光、特效线也放过

<div class="grid" markdown>

<figure markdown>
![按黄色抠：挡板上的橙色条纹也被判成遮挡](assets/matte-chroma.png)
<figcaption>按黄色抠：条纹也算成遮挡，挡板 57.6% 被判成「被压住」</figcaption>
</figure>

<figure markdown>
![和挡板模板做差：只剩两只手](assets/matte-diff.png)
<figcaption>和挡板模板做差：只剩两只手，33.9%</figcaption>
</figure>

</div>

## 遮挡：哪里被压住，字就不画在哪 { #occlusion }

<figure>
  <video src="/posts/domains/transformation/video-compositing/assets/demo-matte.mp4" autoplay loop muted playsinline width="720"></video>
  <figcaption>原片 ｜ 差分遮罩（紫）｜ 贴字：手压住的地方不画字。手碰到挡板之前，遮罩误判是 0</figcaption>
</figure>

## 平面追踪：硬板用欧氏，在梯度图上比 { #planar }

- **SAM 只给像素、不给位姿**：知道板在哪，不知道它转了多少
- **ECC 改在梯度图上比**：直接比亮度会沿着平涂的大色块滑
- **先把上一帧判出来的手从模板蒙版里去掉**：手压在板上会拉低相关系数、把位姿带偏。没去掉的第一版，手一压上来相关系数掉到 0.72，之后 63 帧全丢
- **硬板用欧氏（旋转 + 平移）就够**：单应在板出画、被挡住时透视乱飘

<figure>
  <video src="/posts/domains/transformation/video-compositing/assets/demo-track.mp4" autoplay loop muted playsinline width="560"></video>
  <figcaption>左：不追踪，字钉在原地；右：平面追踪，绿框是追到的挡板，字跟着转，手压住的地方照样不画。124 帧全部追住，最多转了 22°</figcaption>
</figure>

## 透明通道交付：遮罩拼进普通 MP4，字由网页画 { #alpha }

- **一条带透明通道的视频通吃不了浏览器**：Chrome、Firefox 认 WebM，Safari 只认 HEVC with alpha
- **交付「画面 / 透明 / 遮挡」上下拼的三通道 MP4**，网页按遮罩实时合成
- **字不进视频**：改文案、换语言都不用重出视频

<figure markdown>
![上：画面；下：遮挡遮罩](assets/stacked-matte.png){ width="160" }
<figcaption>上：画面；下：遮挡遮罩</figcaption>
</figure>

## 本页的 demo 怎么做的 { #demo }

两段原片用本站的[生图](../../../../skills/base/agent-io/reference/image.md)和[首尾帧生成视频](../../../../skills/base/agent-io/reference/video/first-last-frame.md)接口从零做。

<div class="grid" markdown>

<figure markdown>
![生成的机器人角色图](assets/character.webp){ width="200" }
<figcaption>生图：一个蓝色卡通机器人，纯色底</figcaption>
</figure>

<figure markdown>
![首帧：机器人前面加了一块黄底斜条纹的挡板](assets/first-frame.png){ width="200" }
<figcaption>首帧：裁成 480×864，代码画上挡板</figcaption>
</figure>

</div>

- **生图**：gpt-image-2.5，9:16，23 秒出图
- **首帧**：`make_first_frame.py` 裁成 480×864，画一块黄底斜条纹的挡板，同时输出挡板模板和文字层。挡板每个像素都是自己画的，判遮挡、追位姿都拿它当模板；斜条纹是故意的，让按颜色抠失灵
- **生视频**：首帧、尾帧都给这张图，480p 竖屏 5 秒，每条 93–116 秒，扣 0.2 元。原片：[手压挡板](assets/clip-occlusion.mp4)、[推歪挡板](assets/clip-tilt.mp4)
- **想要不同的片得改 prompt**：同一段 prompt 跑两次，出来几乎一模一样
- **差分**：`difference_matte.py`，124 帧 43 秒
- **追踪**：`planar_track.py`，124 帧 54 秒，跟丢 0 帧，相关系数最低 0.853
- **依赖写在各脚本开头**，`uv run` 直接跑：

```bash
uv run make_first_frame.py character.webp work/
uv run difference_matte.py clip-occlusion.mp4 work/ out/
uv run planar_track.py clip-tilt.mp4 work/ out/
```

??? note "三段 prompt"

    ```text
    生图：
    A cheerful cartoon robot character, front view, upper body only, centered horizontally. Rounded teal-blue metal body, big round head with two glowing cyan eyes and a small smile, short antenna, two arms with chunky blue mitten hands held loosely at chest height. Flat 2D vector illustration, bold dark navy outlines, flat colors, no gradients. Plain solid light lavender background filling the whole frame, no floor, no shadow, no text, no props. The head and shoulders occupy the top half of the image; the body continues down to the bottom edge.

    手压挡板：
    Fixed camera, flat 2D cartoon. The blue robot leans forward and places both blue mitten hands flat on the top half of the yellow striped sign in front of it, pressing down and covering part of the sign, holds still for a moment, then lifts its hands back up to its chest and returns to the exact starting pose. The yellow striped sign never moves: same position, same size, same stripes, same colors. Plain lavender background stays the same. No camera movement, no zoom, no new objects, no text.

    推歪挡板：
    Fixed camera, flat 2D cartoon. The blue robot pushes down on the right end of the yellow striped sign with one blue hand, so the whole sign tilts like a rigid flat board around its center, right end down about 30 degrees, holds for a moment, then swings back to level and the robot returns its hand to its chest, ending in the exact starting pose. The sign keeps its exact shape, stripes and colors while tilting; it never bends or deforms. Plain lavender background stays the same. No camera movement, no zoom, no new objects, no text.
    ```

??? abstract "`make_first_frame.py`：画首帧和挡板"

    ```python
    --8<-- "posts/domains/transformation/video-compositing/assets/make_first_frame.py"
    ```

??? abstract "`vfx_common.py`：读写视频、和模板做差判遮挡"

    ```python
    --8<-- "posts/domains/transformation/video-compositing/assets/vfx_common.py"
    ```

??? abstract "`difference_matte.py`：差分抠像 demo"

    ```python
    --8<-- "posts/domains/transformation/video-compositing/assets/difference_matte.py"
    ```

??? abstract "`planar_track.py`：平面追踪 demo"

    ```python
    --8<-- "posts/domains/transformation/video-compositing/assets/planar_track.py"
    ```

[^blender]: 分类参考 Blender 手册[《Motion Tracking》](https://docs.blender.org/manual/en/latest/movie_clip/tracking/index.html)。
