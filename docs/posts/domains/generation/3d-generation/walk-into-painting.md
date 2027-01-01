---
description: "把一幅画变成能走进去的房间：反推画家视角、描轮廓搭几何、把原画投影回去、补上看不见的面，《阿尔的卧室》实测，附能玩的 demo；对比热点、视差、流场、分层几种让画交互的做法各适合什么"
---

# 走进一幅画 · 《阿尔的卧室》实测

**一幅画也能当三维场景用：照画搭出粗略的几何，再把原画从画家的眼睛位置投影回去，笔触原样保留。** 难的不是搭模型，是补画里没有的部分 —— 离画家的视角越远，补的越多，破绽越明显。

<iframe src="/posts/domains/generation/3d-generation/assets/walk-into-painting/demo/index.html"
        style="width:100%;height:600px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="走进《阿尔的卧室》：从画前走进房间，第一人称行走"></iframe>

[单独打开](assets/walk-into-painting/demo/index.html){ target="_blank" rel="noopener" }

点「走进画里」进房间。鼠标转头，W A S D 走动，Shift 冲刺，空格跳，C 下蹲，Esc 暂停；转身对准后墙上的画按 E 离开。手机上左侧摇杆走动，滑动画面转头。

## 让画能交互，不一定要做成三维 { #options }

**先问观众要做什么，再定做到哪一步。** 越往下工作量越大，这次做的是最后一行，其余几行没有实测：

| 观众要做什么 | 做法 | 工作量 | 适合的画 |
|---|---|---|---|
| 放大看细节、点开讲解 | 高清分块图加热点 | 低 | 细节多的长卷 |
| 晃动鼠标看出前后层次 | 深度图视差 | 低 | 前后景分明，镜头只小幅移动 |
| 搅动笔触、水面 | 流场加着色器 | 中 | 笔触方向明显，如《星空》 |
| 镜头推进去，人物单独动 | 抠成几层，补背景 | 中 | 有明显的前中后景 |
| 在画里自由走动 | 投影贴图加粗略几何 | 高 | 空间清楚的室内和街道 |

选《阿尔的卧室》是因为它就是一个房间，家具都能用平板和方块概括。抽象画、背景很少的肖像不适合走这条路。

## 五步：从一张图到一个房间 { #how }

### 先找画家站在哪：灭点定视角 { #camera }

**地板缝和床边延长后大致交于一点，这就是灭点，它的高度就是视平线。** 再假定眼高 1.7 米、焦距 1000 像素（画宽按 1500 像素算），画上的点和房间里的位置就能互换：

$$
x = c_x + f\,\frac{X}{Z}, \qquad y = h_y + f\,\frac{E - Y}{Z}
$$

- $c_x$、$h_y$ 是灭点坐标，$f$ 是焦距，$E$ 是眼高，$Z$ 是离画家多远
- 用尺寸验算假设：算出床长约 2 米、宽约 1.3 米，合常理，焦距就能用
- 原画的透视有意歪斜，房间也得跟着歪 —— 做成方正的房间反而对不上画

### 描轮廓，不建模：一件家具几块板 { #geometry }

**在画上描出轮廓，给它指定一个平面，把轮廓点沿视线投到平面上，再加厚度。** 从画家的视角看，轮廓天然和原画重合。整个场景 50 个部件，全写在 `scene.json` 里。

### 投影时要查遮挡，不然床会印到墙上 { #projection }

**着色器对表面每个点套上面的公式，算出它在原画的哪个位置，去那里取色。** 只做这一步，床的颜色会印到床后的墙上。

先从画家的视角渲染一张深度图：比深度图更远的点当时看不见，改用补出来的贴图。这和阴影贴图（shadow map）是同一个原理。

场景里不打光 —— 明暗梵高已经画好了，再打一层就成了普通的三维游戏。

### 补看不见的面，用画自己的笔触 { #inpaint }

- **墙面**：PatchMatch，从画里找相似的小块填洞
- **地板、身后的墙**：纹理拼接（image quilting），从干净的区域往外铺
- **两扇门**：画里都只露出一部分，左右镜像补全

都是传统图像算法，没有用生成式模型。

<div class="grid" markdown>

<figure markdown>
![从左侧看床，床右侧与后面的墙是补画的](assets/walk-into-painting/room-bed.webp){ loading=lazy }
<figcaption>床朝向画家的一侧是原画，床面右半边和床后的墙是补的</figcaption>
</figure>

<figure markdown>
![转身看到的后墙，墙上挂着原画](assets/walk-into-painting/room-back.webp){ loading=lazy }
<figcaption>转过身，整面墙、地板和天花板都是补的</figcaption>
</figure>

</div>

### 进场不切换画面：把房间压扁在画布上，再拉开 { #morph }

**第一版是画淡出、换成房间，结果中途卡顿，还像重新打开了一次。** 镜头先停在画前，再重新起步，本来就是两段动画。

第二版用一个 4×4 的射影变换，把整个房间沿画家的视线压到画布平面上，看着和画基本重合，再连续拉回真实深度：

$$
P' = P_0 + \frac{P - P_0}{(1-k)\,Z + k}
$$

$P_0$ 是画家的眼睛；$k=0$ 时全压在画布上，$k=1$ 时是真实的房间。实际从 $k=0.02$ 起步，留一点深度差，免得各层争抢同一个深度。

<figure markdown>
![四帧进场过程：挂着的画、鼓起、画框移出视野、站在房间里](assets/walk-into-painting/enter-sequence.webp){ loading=lazy }
<figcaption>先左后右、先上后下：画鼓成房间，镜头穿过画框</figcaption>
</figure>

## 踩过的坑 { #pitfalls }

| 现象 | 原因 | 改法 |
|---|---|---|
| 进场中途卡一下 | 房间第一次显示时才上传贴图、编译着色器 | 加载阶段先完整渲染一次 |
| 床侧面不显示原画 | 侧面法线算反，被当成背对画家 | 改正方向 |
| 手机竖屏看不到画 | 镜头退得远，落到了房间后墙外面 | 人在画框外时，不画画框平面之前的房间 |
| 进场时有重影 | 画还没隐去，房间已经开始变形 | 先在重合时换掉，再变形 |
| 补图跑不完 | OpenCV 的 SHIFTMAP 在这个尺寸下近两分钟没出结果 | 自己写多尺度 PatchMatch，墙和地板并行约 30 秒 |

## 做到哪一步，花了多少 { #cost }

- **代码**：约 450 行 —— 页面逻辑和着色器约 230 行，补图脚本 133 行，场景数据 50 行，界面 39 行；由 Claude Code 写
- **素材**：只有一张原画，Wikimedia Commons 标为公有领域[^painting]
- **体积**：demo 约 8 MB，一半以上是原画
- **还差的**：水壶、衣服、毛巾是有厚度的剪影，侧面看会露馅；不能跳上家具；没有声音
- **没测的**：只在没有显卡的无头浏览器里跑过自动测试，真实设备上的帧率没有数据

**工夫花在描轮廓、定深度、看图再改上**，和[代码拼的成本](index.md#cost)是同一个规律。换一幅画，投影、进场、行走的代码大多能沿用，轮廓和深度要重做 —— 要做成系列，先做一个描轮廓、定深度的编辑器。

## 换条路：让模型来猜背面 { #next }

这次的几何和背面都是手工定的。让模型从一张图直接推出三维场景，搜「单图三维重建（single-image 3D reconstruction）」和「新视角合成（novel view synthesis）」，常见的表示是高斯泼溅（Gaussian splatting）。本站没实测，值得拿同一幅画对照：背面补得像不像，笔触还在不在。

## 源码 { #source }

`demo/` 目录是完整的静态页，three.js 用本站 `/vendor` 里的 r185。

??? abstract "`main.js` —— 投影材质、搭几何、进场变换、第一人称行走"

    ```js
    --8<-- "posts/domains/generation/3d-generation/assets/walk-into-painting/demo/main.js"
    ```

??? abstract "`scene.json` —— 房间平面、每件家具的轮廓和所在平面"

    ```json
    --8<-- "posts/domains/generation/3d-generation/assets/walk-into-painting/demo/scene.json"
    ```

??? abstract "`tools/bake.py` —— 把原画反投影到墙和地板，补全看不见的部分"

    ```python
    --8<-- "posts/domains/generation/3d-generation/assets/walk-into-painting/demo/tools/bake.py"
    ```

??? abstract "`index.html` —— 界面和样式"

    ```html
    --8<-- "posts/domains/generation/3d-generation/assets/walk-into-painting/demo/index.html"
    ```

[^painting]: 文森特·梵高，《阿尔的卧室》，1888 年，梵高博物馆藏，[Wikimedia Commons 文件页](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg)，取 3840 像素宽的版本，读取于 2026-12-27。
