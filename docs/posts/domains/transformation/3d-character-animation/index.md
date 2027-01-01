---
title: 三维角色动画
weight: 50
description: "三维角色动画（3D character animation）：给绑好关节的模型、动作和时间，算出任意视角下此刻的姿态；按需求列出四个细分方向和英文名，附本站小橘猫、绵羊、微缩牧场三个演示的做法和实测"
---

# 三维角色动画（3D character animation）

给一个绑好关节的三维模型、一个动作和当前时间，算出此刻每个关节的姿态，从任意视角画出来。在[领域地图](../../index.md)的「内容变换」一组，处理对象是三维角色模型；模型从哪来、关节怎么绑，归[三维生成](../../generation/3d-generation/index.md)。视角固定就够的，回[二维角色动画](../2d-character-animation/index.md)。

- **本站只走程序化动画**：没有美术，也没有现成动作资产；关键帧片段回放没有实测例子
- **姿态写死在网格里就走不了**：小橘猫的身体和腿合成了一个网格，要走得照羊的做法重做下半身
- **动画只给「脚踩在哪」，关节角交给 IK 反算**：羊四条腿各两节，脚不打滑、膝盖不乱弯都在脚的轨迹上解决
- **20 只羊模拟连走 10 分钟**：越界 0 次、卡住 0 只；加硬分离后互相穿插从 218 次降到 0
- **还没解决三件**：原地转身脚会滑、陡坡不贴合、腾空时切动作会飘下来
- **只在无头 Chromium 软件渲染下测过**：真机帧率和手感要自己看

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜。术语按 glTF 规范和 three.js 动画系统的叫法[^gltf][^three-anim]。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 表演细腻、动作固定，有美术或动作库 | 关键帧片段回放 | keyframe animation、animation clip、skeletal animation |
| 动作随状态和参数变，没有美术 | [程序化动画](#routes) | procedural animation |
| 几个动作之间平滑过渡、叠加 | 动画混合 | animation blending、crossfade、additive blending |
| 角色要在场景里走，脚踩实地面 | [腿部 IK 与程序化步态](#locomotion) | foot IK、two-bone IK、procedural locomotion、gait |

## 相邻任务 { #neighbors }

常和三维角色动画放在一起，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| [三维生成](../../generation/3d-generation/index.md) | 3D generation、rigging、skinning | 模型从哪来、关节怎么绑，属内容生成；本页的猫、羊、树都是那张里手写代码拼的 |
| [二维角色动画](../2d-character-animation/index.md) | 2D character animation | 动的是画好的图，视角画死在图里 |
| 寻路与群体行为 | pathfinding、steering behaviors | 决定角色往哪走、怎么让开，属决策、规划与控制；本页羊的避障只够演示 |

## 怎么选 { #choose }

先问视角要不要自由转。要，模型怎么来照[三维生成](../../generation/3d-generation/index.md#choose)定，动作怎么来照下表定。

| 需求 | 优先考虑 |
|---|---|
| 视角固定，有一张立绘或几个短动作 | 回[二维角色动画](../2d-character-animation/index.md#choose) |
| 表演细腻、动作固定，有美术或动作库 | 关键帧片段回放 |
| 动作随状态和参数变、没有美术 | 程序化动画，本页的猫和羊 |
| 角色要在场景里走、脚要踩实 | 程序化步态加腿部 IK；物种多时在 threejs-procedural-animals 这类引擎上改[^pa] |

## 程序化动画：小橘猫 { #routes }

**关节角是时间和状态的函数，每帧现算，不存片段。** 演示、prompt 和完整源码在 Gallery 的[小橘猫](https://wiki.liuhetian.work/gallery/models/orange-cat.md)。

<iframe src="https://wiki.liuhetian.work/gallery/models/assets/orange-cat/index.html"
        style="width:100%;height:560px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="小橘猫：程序化动画的三维模型"></iframe>

[单独打开小橘猫演示](https://wiki.liuhetian.work/gallery/models/assets/orange-cat/index.html){ target="_blank" rel="noopener" }

骨架就是 `Group` 的父子层级，每个能动的地方放一个空 `Group` 当关节：

```text
root
├─ body                       呼吸（缩放）
├─ headPivot                  歪头、点头、左右看
│  ├─ 左耳 pivot / 右耳 pivot   抖耳朵
│  └─ 左眼 / 右眼               眨眼（y 方向压扁）
├─ armPivot                   挥手（肩）
│  └─ wrist                   手腕摆动
└─ 尾巴 12 节关节链             逐节摆动
```

```js title="cat.js:404-438" hl_lines="7 11 32"
--8<-- "posts/domains/assets/src/cat.js:404:438"
```

- **关节放在转动的支点上**：头的支点在脖子，放在头中心歪头会变成整个头平移
- **包络 `env` 管挥和停**：挥 2.6 秒、停 1.6 秒，停的时候爪子仍举着
- **晚一个相位就有甩动**：手腕比肩晚 `0.7`，爪子会甩；尾巴每节比上一节晚 `i * 0.55`，摆动从根部传到尾尖
- **混合可以自己做**：羊的四种动作各是一个姿态函数，按权重混、约 0.3 秒过渡，不用 `AnimationMixer`

## 腿部 IK 与程序化步态：绵羊 { #locomotion }

**动画不给关节角度，只给脚该踩在哪，两骨骼 IK 用余弦定理反算髋和膝。** 羊从一开始按「要走路」建，四条腿各两节。演示在 Gallery 的[低多边形绵羊](https://wiki.liuhetian.work/gallery/models/sheep.md)，转到侧面看四条腿的先后和膝盖朝向最清楚，底部能切另外三种动作。

<iframe src="https://wiki.liuhetian.work/gallery/models/assets/ranch-models/index.html?m=sheep&a=Walk"
        style="width:100%;height:480px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="一只绵羊原地行走：两节腿、两骨骼 IK 与侧向序列步态"></iframe>

```js title="sheep.js:675-696" hl_lines="12 16"
--8<-- "posts/domains/assets/src/sheep.js:675:696"
```

- **第 12 行**：髋到脚的距离夹在可达范围内，脚够不着也不会算出 NaN
- **第 16 行**：IK 两个解里选哪个。前腿腕关节朝前、后腿跗关节朝后，对应 Spine IK 的弯曲方向 1 或 −1

步态只描述脚的轨迹：支撑相脚线性后移，摆动相按余弦曲线前移并抬起。

```js title="sheep.js:444-462" hl_lines="11 15-16"
--8<-- "posts/domains/assets/src/sheep.js:444:462"
```

走起来碰到的问题：

| 问题 | 解法 | 效果 |
|---|---|---|
| 脚在地上打滑 | 支撑相里脚相对身体后移的速度正好等于前进速度 | 支撑脚钉在地面上 |
| 四条腿的先后 | 侧向序列步态：左后 → 左前 → 右后 → 右前，相位各差四分之一周期，每条腿 62% 的时间着地 | 任何时刻至少两条腿着地 |
| 膝盖弯成 Z 字形 | 腿长恰好等于髋高，走路不压低身体；初版两节腿加起来比髋高长，身体又压低一截 | 站立时腿伸直，只在迈步时弯 |
| 走出草地、掉进河里、撞树 | 每帧往前探约一个半身长，探点不能走就在左右若干角度里找最近的可走方向 | 越界 0 次、卡住 0 只 |
| 羊和羊互相穿过 | 前方有羊就转向绕开，再加硬分离：中心距离小于 0.82 就互相推开 | 互相穿插从 218 次降到 0 |

还没解决的：

- **原地转身脚会滑**：整只羊绕竖轴转，脚没有跟着迈步
- **陡坡不贴合**：IK 只在前后方向的竖直平面里解，四只脚假定踩在同一高度；草地起伏约 ±0.2 看不出来
- **腾空时切走会飘**：离地高度按权重在 0.3 秒里降回去

物种多时不用每种自己写：threejs-procedural-animals 把 IK 步态做进了框架，按体型分爪类、蹄类、鸟、水生、蛇、蜘蛛六种身体结构[^pa]。

## 放在一起：微缩牧场 { #ranch }

**36×36 的草地上 11 只羊各自吃草、发呆、走路或跳。** 点一只羊切四种动画、旋转、复制、删除，也能直接拖着走；手机上单指旋转、双指缩放。演示、整段 prompt 和完整源码在 Gallery 的[低多边形 3D 牧场](https://wiki.liuhetian.work/gallery/games/lowpoly-ranch.md)。

<iframe src="https://wiki.liuhetian.work/gallery/games/assets/lowpoly-ranch/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="微缩牧场：程序化绵羊、四种动画与拖动交互"></iframe>

[单独打开牧场演示](https://wiki.liuhetian.work/gallery/games/assets/lowpoly-ranch/index.html){ target="_blank" rel="noopener" }

羊毛和树怎么拼见[三维生成](../../generation/3d-generation/index.md#cost)。树在 13 棵里轮换，演示在 Gallery 的[低多边形树](https://wiki.liuhetian.work/gallery/models/tree.md)：

<iframe src="https://wiki.liuhetian.work/gallery/models/assets/ranch-models/index.html?m=tree"
        style="width:100%;height:440px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="牧场里的低多边形树：七棱圆台树干与鼓包的树冠"></iframe>

??? note "场景本身的几处做法，不属于角色动画"

    - **一个高度函数管全场**：河道、小路、草叶落点、羊脚下的高度都问它；同一套距离函数还决定哪里能走、拖动时把羊推回岸上

        ```js title="world.js:117-126"
        --8<-- "posts/domains/assets/src/world.js:117:126"
        ```

    - **水面高光是着色器画的**：片元着色器把河面分成几条「车道」，亮条按各自的速度往下游走
    - **草叶一次画完**：一个 `InstancedMesh` 画近 9000 片，顶点着色器按位置加正弦摆动当风
    - **小目标要好点**：每只羊挂一个大一圈的不可见盒子接射线；射线没中，再找屏幕上离指针最近的羊
    - **双指缩放别误选**：按下只记候选，轻点抬起或开始拖动才选中，第二根手指一来就取消；否则第一根手指落在羊附近就弹面板，挡住后面的触点

        ```js title="app.js:302-309"
        --8<-- "posts/domains/assets/src/app.js:302:309"
        ```

## 和二维对照 { #vs-2d }

**Spine 的骨骼动画和三维蒙皮是同一套思路，差别在视角画死在图里。**

| Spine（二维） | 三维 |
|---|---|
| 图集里的部件图 | 网格和材质 |
| 骨骼 | 关节层级：glTF 的节点，three.js 的 `Bone` 或 `Group` |
| 网格权重 | 蒙皮权重 |
| 动画时间轴 | 动画片段（`AnimationClip`） |
| 轨道混合与叠加 | `AnimationMixer` 的权重、淡入淡出、加法混合 |
| IK 约束：管 1 或 2 根骨骼，弯曲方向取 1 或 −1[^spine] | 两骨骼 IK，膝盖朝哪边同样二选一，[羊](#locomotion)的前后腿各取一个 |
| 物理约束（4.2 起） | three.js 本身不带物理，要另接 |

不一样的地方：

- **视角**：二维转到侧面、背面要补画，见二维的[怎么选](../2d-character-animation/index.md#choose)；三维随便转，光照阴影自动对
- **素材起点**：二维从一张立绘拆图开始；三维要先造形，卡通风格也得建模
- **授权**：Spine 运行库要按 Spine 编辑器许可协议第 2 节集成，否则产品的每个使用者都要自己持有编辑器授权[^spine]；three.js 是 MIT，glTF 是开放标准

## 演示源码与实测 { #sources }

三个演示只在 Gallery 存一份，本页的演示和代码摘录都引用那里：[小橘猫](https://wiki.liuhetian.work/gallery/models/orange-cat.md#source)、[低多边形 3D 牧场](https://wiki.liuhetian.work/gallery/games/lowpoly-ranch.md#source)，完整源码折叠在各自页尾。六个脚本和原项目一字不差；两个入口页只把脚本加载方式换成本站 `/vendor` 的 three.js，猫的入口页另从牧场目录加载共用的 `controls.js`。

!!! warning "three.js r170 的代码跑在 r185 上改了两处"

    r182 起 `PCFSoftShadowMap` 弃用，r185 的 `THREE.Clock` 也报弃用。阴影类型按 `THREE.REVISION` 选，计时改用 `setAnimationLoop` 回调传入的时间戳。

### 实测 { #tests }

环境是 Playwright 驱动的无头 Chromium，WebGL 走 SwiftShader 软件渲染。没在真手机、Safari、Firefox 上测。

- **画面**：桌面和手机两种尺寸截图看构图；四种动画用固定步长逐帧截图、拼成胶片看步态；猫按正面、3/4、侧面、背面截图对照参考图
- **鼠标和触控**：点选、动画切换、旋转、拖动、视角旋转缩放、重置、复制、删除全部通过；触控用 CDP 模拟多点触控，测出并修好了双指误选
- **行走长测**：20 只羊全设成走，固定步长 1/60 秒跑 36000 步（模拟 10 分钟），每 0.5 秒采样；加硬分离前后各跑一次，越界、非数值、卡住都是 0，互相穿插从 218 次降到 0
- **成本数字**：网格和三角面在 r185 下对模型 `traverseVisible` 累加，不计不可见的拾取盒；[三维生成](../../generation/3d-generation/index.md#cost)那张的树和整片牧场同样这么算，草叶按实例数乘每片的三角面。生成耗时是猫连做 10 只、羊连做 20 只取平均，跑两次，软件渲染下只看量级。AI 用时按文件时间戳：牧场目录建立到最后一次改 `sheep.js`，放入参考图到最后一次改 `cat.js`
- **r185 兼容**：把 `/vendor/three/` 和两个演示目录拷到临时目录、按站点路径起静态服务，只收控制台报错；牧场零报错零警告，猫页只有临时服务器缺 favicon 的一条 404

??? abstract "`walk-test.mjs` —— 行走长测脚本"

    ```js
    --8<-- "posts/domains/transformation/3d-character-animation/assets/walk-test.mjs"
    ```

??? abstract "一手资料短句摘录、出处与读取日期"

    ```text
    --8<-- "posts/domains/transformation/3d-character-animation/assets/sources-excerpts.txt"
    ```

[^gltf]: Khronos，[glTF 2.0 Specification](https://github.com/KhronosGroup/glTF/blob/9d23a5a5b1d10f22d1554e847f2a1a3f24222392/specification/2.0/Specification.adoc) 的 Skins 与 Animations 两节，钉在 commit `9d23a5a`，读取于 2026-11-05；短句摘录见文末。
[^three-anim]: three.js r185 的 [AnimationMixer 文档](https://github.com/mrdoob/three.js/blob/2431a09f46f34c560bc8e44b33be0e567723d5b9/docs/pages/AnimationMixer.html)与 [AnimationAction 源码](https://github.com/mrdoob/three.js/blob/2431a09f46f34c560bc8e44b33be0e567723d5b9/src/animation/AnimationAction.js)，钉在 commit `2431a09`，读取于 2026-11-05。
[^spine]: Esoteric Software，spine-runtimes 4.2 分支的 [IkConstraint.ts](https://github.com/EsotericSoftware/spine-runtimes/blob/5cb78e77d3711ddcd80c7bd043bb11cf70fcc88c/spine-ts/spine-core/src/IkConstraint.ts)，注释与文件头的运行库许可，钉在 commit `5cb78e7`；物理约束看同目录的 [PhysicsConstraint.ts](https://github.com/EsotericSoftware/spine-runtimes/blob/5cb78e77d3711ddcd80c7bd043bb11cf70fcc88c/spine-ts/spine-core/src/PhysicsConstraint.ts)，4.2 分支有、4.1 分支没有。读取于 2026-11-05；官网文档页当天连不上，只读了运行库源码。
[^pa]: majidmanzarpour/threejs-procedural-animals，MIT，钉在 commit `c95ae49`（2026-10-02）：[README](https://github.com/majidmanzarpour/threejs-procedural-animals/blob/c95ae49346aa8e140a924376cec6cf0073d99512/README.md)、[AUTHORING](https://github.com/majidmanzarpour/threejs-procedural-animals/blob/c95ae49346aa8e140a924376cec6cf0073d99512/docs/AUTHORING.md)，读取于 2026-11-05；只读文档，没有运行。
