---
title: 三维生成
weight: 30
description: "三维生成（3D generation）：给一段描述或一张参考图，出一个三维模型；按需求列出八个细分方向和英文名，附本站代码拼五个例子的成本、做法和选型"
---

# 三维生成（3D generation）

给一段描述或一张参考图，出一个能放进场景、转着看的三维模型。在[领域地图](../../index.md)的「内容生成」一组，处理对象是三维模型；模型做好以后怎么动，归[三维角色动画](../../transformation/3d-character-animation/index.md)。

- **本站只实测了代码拼**：建模软件手工建、AI 生成都没测
- **资产近乎为零，时间花在「看图再改」**：小橘猫约 10 分钟，整片牧场约 30 分钟，修路小镇约 45 分钟，见[成本](#cost)
- **坐标写错不报错，只会长歪**：每改一次都要截图看，猫初版后又改了两轮，羊改了一轮
- **大面积色块交给涂色函数，细线交给几何**：条纹和三角面差不多宽时，边缘碎成菱形格
- **基本体拼出来天然是圆润卡通**：写实的肌肉、褶皱走这条路成本陡增，不如手工建
- **代码拼的关节只能刚性地转**：部件互相穿插，弯不出连续的皮肤

实测子页：

- [角色建模实测 · Three.js 与 Blender](character-modeling.md) —— 同一角色用 Three.js 和 Blender 各建一次。对照正侧脸、半身和全身，看单个角度的相似度和转到背面后的整体协调性。
- [走进一幅画 · 《阿尔的卧室》实测](walk-into-painting.md) —— 把一幅画变成能走进去的房间：反推画家视角、描轮廓搭几何、把原画投影回去、补上看不见的面，附能玩的 demo；对比热点、视差、流场、分层几种让画交互的做法各适合什么。

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜。术语按 glTF 规范的叫法[^gltf]。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 给一张图或一句话，直接出网格 | AI 生成 | image-to-3D、text-to-3D |
| 拿几张多视角照片还原实物 | 多视角重建 | multi-view reconstruction、photogrammetry |
| 没有美术，照一张图用代码拼出形状 | [基本体与变形](#procedural-modeling) | procedural modeling、primitives、deformation |
| 要花纹又不画贴图 | [顶点色与笔触](#pattern) | vertex color、flat shading |
| 要一群各不相同 | [参数与种子](#variants) | parametric modeling、seed |
| 要让模型能动 | [绑定与蒙皮](#rigging) | rigging、skinning |
| 代码拼的模型也要连续的皮肤 | [SDF 融合加自动绑定](#rigging) | signed distance field、smooth union、auto-rigging |
| 把一幅画变成能走进去的房间 | [投影贴图](walk-into-painting.md) | projective texture mapping |

## 相邻任务 { #neighbors }

常和三维生成放在一起，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| [三维角色动画](../../transformation/3d-character-animation/index.md) | 3D character animation | 管模型做好以后关节怎么动、脚怎么踩实地面，属内容变换 |
| [角色绑定](../character-rigging/index.md) | 2D character rigging | 出的是能动的二维素材；那张的矢量代码和这里的代码拼是同一个思路 |

## 三条路线 { #routes }

差别在谁来决定每个顶点在哪。

| 路线 | 谁定顶点 | 成本落在哪 |
|---|---|---|
| 建模软件手工建（DCC） | 人推顶点、展 UV、画贴图 | 美术工时，每个角色做一遍 |
| 代码拼（procedural modeling） | 代码按参数算：基本体加变换加变形函数 | 每个细节都写成数，靠截图迭代 |
| AI 生成（image-to-3D、text-to-3D） | 模型从图或文字里猜 | 本站没实测 |

代码拼的例子，照一张像素画拼出来的小橘猫：

<iframe src="https://wiki.liuhetian.work/gallery/models/assets/orange-cat/index.html"
        style="width:100%;height:560px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="小橘猫：程序化建模的三维模型"></iframe>

[单独打开小橘猫演示](https://wiki.liuhetian.work/gallery/models/assets/orange-cat/index.html){ target="_blank" rel="noopener" }

拖动旋转，滚轮或双指缩放。演示、prompt 和完整源码收在 Gallery 的[小橘猫](https://wiki.liuhetian.work/gallery/models/orange-cat.md)。

## 怎么选 { #choose }

| 需求 | 优先考虑 |
|---|---|
| 造型精细、动作多，有美术或现成资产 | 建模软件手工建 |
| 卡通低多边形、没有美术、要大量变体 | 代码拼，本站的猫、羊、树 |
| 要连续皮肤和毛发、物种多 | 代码拼加 SDF 融合和自动绑定，在 threejs-procedural-animals[^pa] 这类引擎上改 |
| 视角固定，有一张立绘就够 | [角色绑定](../character-rigging/index.md) |

## 代码拼的成本 { #cost }

五个例子都不依赖外部模型文件和贴图，形状由基本体变形拼成，颜色写进顶点。

| | 怎么拼 | 代码 | 网格 / 三角面 | AI 用时 |
|---|---|---|---|---|
| [小橘猫](https://wiki.liuhetian.work/gallery/models/orange-cat.md)（照像素画） | 变形椭球拼全身，大块花纹按面的朝向涂色，细条纹另贴扁椭球笔触 | `cat.js` 442 行，含挥手、眨眼、摇尾 | 21 / 8276 | 约 10 分钟 |
| [一只绵羊](https://wiki.liuhetian.work/gallery/models/sheep.md) | 34 个小毛团铺在椭球上合成羊毛；脖子、头、耳朵、尾巴和四条两节腿各是一块，挂在关节上 | 建模约 270 行；`sheep.js` 另外约 430 行是四种动画、腿部 IK 和行走 | 15 / 4530 | 算在整片牧场里 |
| [一棵树](https://wiki.liuhetian.work/gallery/models/tree.md) | 一根七棱圆台当树干，4–5 团顶点随机鼓包的二十面体当树冠 | 约 45 行 | 5–6 / 348–428 | 算在整片牧场里 |
| [整片牧场](https://wiki.liuhetian.work/gallery/games/lowpoly-ranch.md) | 一个高度函数出草地、河道和小路，再摆 13 棵树、20 块石头、近 9000 片草叶和 11 只羊 | 4 个脚本约 2000 行，含相机、交互和面板 | 267 / 约 10.7 万 | 约 30 分钟 |
| [修路小镇](https://wiki.liuhetian.work/gallery/games/duck-road.md)（照小红书视频） | 方块、圆柱、球和三棱柱拼房子、云朵树、压路机和小鸭，波点、格纹、毛线纹在着色器里画；店名和信号灯图标是 canvas 现画的；街按 64 单位一块往前生成、身后销毁 | 18 个模块 2831 行，含无限延伸、鸭群剧情、后处理和音效 | 跟随视角每帧 187 次 draw call / 约 26 万 | 约 45 分钟 |

生成快：一只猫约 5–8 ms，一只羊约 1.2 ms，软件渲染下量的，只看量级

测法见三维角色动画的[实测](../../transformation/3d-character-animation/index.md#tests)。

## 形状：一块积木拼全身 { #procedural-modeling }

只用一种基本体：细分过的二十面体单位球。每个部件给位置、三轴缩放、旋转和一个可选的变形函数。

<figure markdown>
![参考图：举爪挥手的像素画小橘猫](https://wiki.liuhetian.work/gallery/models/assets/orange-cat/cat-reference.png){ width="300" }
<figcaption>小橘猫的参考图（用户提供的像素画）</figcaption>
</figure>

| 部件 | 怎么拼 |
|---|---|
| 头 | 头顶压平、腮帮略鼓的椭球 |
| 嘴 | 两团奶白小椭球挤出「ω」形上唇，深色椭球当张开的嘴，粉色小椭球当舌头 |
| 身体 | 坐成平底的下宽上窄椭球 |
| 耳朵 | 压扁的三棱锥 |
| 尾巴 | 沿曲线排的 12 节胶囊 |

核心是 `Builder.ellipsoid`：遍历单位球的每个三角面，先变形、再缩放和摆放，颜色由涂色函数按这个面的朝向定。

```js title="cat.js:78-98"
--8<-- "posts/domains/assets/src/cat.js:78:98"
```

- **块面感是平面着色给的**：部件合进少数几个 `BufferGeometry`，共用一个「顶点色 + 平面着色」材质
- **`shade` 给每个面加一点随机明度**：块面更明显
- **尾巴用胶囊，不用椭球**：初版是首尾相接的椭球，接缝处变细像一串珠子；同半径的胶囊在关节处是同一个球面，连成一根光滑的管子

## 花纹：大块按朝向涂，细线贴笔触 { #pattern }

涂色函数拿到的是三角面中心在单位球上的方向 `d`：`d.z` 大是朝前，`d.y` 大是朝上。胸口的奶白倒三角和身上斜走的条纹，一个函数画完：

```js title="cat.js:171-178"
--8<-- "posts/domains/assets/src/cat.js:171:178"
```

细条纹不能这么画：颜色以三角面为单位，初版额头的竖纹是一片菱形块，头部细分从 3 级提到 4 级（5120 个面）也没救回来。改成贴在表面的扁椭球笔触：算出头部椭球表面某点的位置和法线，按走向摆一个扁椭球，稍微嵌进去。

```js title="cat.js:217-225"
--8<-- "posts/domains/assets/src/cat.js:217:225"
```

## 变体：改参数、换种子 { #variants }

- **参数在文件顶部**：颜色、比例、腿长、步幅改完刷新就生效
- **羊**：毛团分布由各自的 `seed` 定，11 只各不相同；复制一只就是拿同一个 `seed` 再生成一次
- **树**：树冠团数、位置和配色由随机数定，粉紫色那棵只换了一组配色

## 绑定与蒙皮：后处理 { #rigging }

glTF 里「能弯」有两种做法[^gltf]。

| 做法 | 英文名 | 关节处 | 本站 |
|---|---|---|---|
| 关节动画 | articulated animation | 刚性部件挂在节点层级上，互相穿插，弯不出连续的皮肤 | 猫和羊：拼的时候就把部件挂到 `Group` 上，建模和绑定是同一步 |
| 蒙皮动画 | skinned animation | 一张连续网格，顶点按权重跟着骨骼走，皮肤会拉伸、弯折 | 没做；和 Spine 的加权网格是一回事 |

代码拼也能做连续皮肤。threejs-procedural-animals[^pa] 同样用椭球等基本体拼身体，但把它们当有符号距离场（SDF）平滑融合，再重新生成网格、自动算权重、做双四元数蒙皮。小橘猫相当于融合半径 `k = 0` 且不重新网格化：省掉网格化和自动权重，代价是关节只能刚性地转。它的文档只读过，没有运行。

## 来源 { #sources }

??? abstract "一手资料短句摘录、出处与读取日期（与三维角色动画共用）"

    ```text
    --8<-- "posts/domains/transformation/3d-character-animation/assets/sources-excerpts.txt"
    ```

[^gltf]: Khronos，[glTF 2.0 Specification](https://github.com/KhronosGroup/glTF/blob/9d23a5a5b1d10f22d1554e847f2a1a3f24222392/specification/2.0/Specification.adoc) 的 Skins 与 Animations 两节，钉在 commit `9d23a5a`，读取于 2026-11-05；短句摘录见文末。
[^pa]: majidmanzarpour/threejs-procedural-animals，MIT，钉在 commit `c95ae49`（2026-10-02）：[README](https://github.com/majidmanzarpour/threejs-procedural-animals/blob/c95ae49346aa8e140a924376cec6cf0073d99512/README.md)、[AUTHORING](https://github.com/majidmanzarpour/threejs-procedural-animals/blob/c95ae49346aa8e140a924376cec6cf0073d99512/docs/AUTHORING.md)，读取于 2026-11-05；只读文档，没有运行。
