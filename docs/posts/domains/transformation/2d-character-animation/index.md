---
title: 二维角色动画
weight: 40
description: "二维角色动画（2D character animation）：给角色素材、动作和时间，算出此刻的画面；列出三个细分方向和英文名，并排比序列帧、Spine、Live2D、矢量程序化四条路线，各配一个能操作的演示"
---

# 二维角色动画（2D character animation）

给一套角色素材、一个动作和当前时间，算出此刻该显示的画面。在[领域地图](../../index.md)的「内容变换」一组，处理对象是已有的二维角色素材；素材怎么来、怎么拆、怎么绑归[角色绑定](../../generation/character-rigging/index.md)，视角要自由转去[三维角色动画](../3d-character-animation/index.md)。

- **小幅转脸不用三维**：真乃的摇头只给一根控制骨骼写了六个平移关键帧，转脸效果全靠绑定，见[扭头](#turn)
- **别按「Spine 动身体、Live2D 转脸」分界**：两边都有网格和权重[^mesh][^live2d]，选型看手上素材是哪种、团队熟哪套、目标平台有没有运行库
- **先看素材里有没有目标形态，再选控制方法**：转到明显侧面、背面要补画，不是换工具能解决的
- **放在高轨道不等于隔离部件**：一条动画记了哪些骨骼和网格就影响哪些，能不能叠取决于素材制作时的分工
- **说话时动嘴和按发音对嘴型是两个精度**：本站演示和 Eidolon-SC 都只做到前一种
- **运行时版本要和导出版本对上**：本页两个 Spine 例子用同一份官方 3.6 WebGL 运行库读 3.6.52 和 3.6.53 的数据，只验证过这一组合
- **项目代码开源不等于角色素材开放**：素材和运行库各有权利来源，Spine 运行库的许可见[三维那页的对照](../3d-character-animation/index.md#vs-2d)

## 细分方向 { #needs }

一个需求一个方向，照英文名去搜。

| 需求 | 方向 | 英文名 |
|---|---|---|
| 身体、表情、嘴巴几个动作同时在身上，切换时不跳 | [分层与混合](#transition) | animation layering、mixing、crossfading[^mix] |
| 跟着声音动嘴 | [嘴型驱动](#mouth) | lip sync、viseme |
| 正面立绘略微转脸 | [约束与加权网格](#turn) | transform constraint、weighted mesh |
| 待机不显得机械 | 待机调度：备几套眨眼、视线、微动作，按状态随机挑 | idle animation、idle variation |

## 相邻任务 { #neighbors }

常和二维角色动画一起出现，但不属于这个领域。

| 任务 | 英文名 | 为什么不算 |
|---|---|---|
| [角色绑定](../../generation/character-rigging/index.md) | 2D character rigging | 素材从哪来、怎么拆层、怎么绑定，归内容生成 |
| 实时生成式说话头像，见 [Mynah](https://wiki.liuhetian.work/projects/mynah/index.md) | talking head generation | 从语音逐帧生成新画面；本页只驱动预制素材 |
| AI 伙伴与角色对话，见 [Eidolon-SC](https://wiki.liuhetian.work/projects/eidolon-sc/index.md) | AI companion | 决定角色说什么、记得什么；它只把情绪和说话状态交给动画层 |
| [三维角色动画](../3d-character-animation/index.md) | 3D character animation | 有空间几何、相机和材质，视角自由；那页把 Spine 的骨骼、权重、IK 和三维概念对成了表 |
| 序列帧放进三维场景，见 [3D 像素幸存者](https://wiki.liuhetian.work/gallery/games/terrace-survivors.md#faq-sprites) | billboard sprite、8-direction sprite、HD-2D | 是三维场景里的渲染方式，角色本身还是选帧 |
| [视频合成](../video-compositing/index.md) | video compositing | 把已渲染的角色放进别的画面 |

## 四条路线 { #routes }

差别在每帧算什么：只选图，算骨骼再拉网格，按参数插形态，还是直接重写形状。

| 路线 | 英文名 | 成本落在哪 | 适合 |
|---|---|---|---|
| 序列帧 | sprite animation | 每帧都要画，动作一多画面成倍增加 | 固定的短动作、特效、手绘形变多的动画 |
| Spine 骨骼动画 | skeletal animation | 拆图、绑定、刷权重；多个动作共用一套部件 | 身体动作多，要分层叠加、换附件 |
| Live2D 参数变形 | parameter-driven deformation | 拆图补画、建网格、调每个参数的关键形 | 以一张正面立绘为中心，连续调脸部角度、眼睛、嘴型 |
| 矢量程序化 | SVG animation、procedural animation | 每个形状和动作都写成公式，靠看图调参 | 没有美术、要 AI 直接写出来、要任意分辨率 |

=== "序列帧"

    本站的例子在 Gallery 的 [3D 像素幸存者](https://wiki.liuhetian.work/gallery/games/terrace-survivors.md#faq-sprites)：每个角色是一张 8 个方向乘 5 个动作的图集，画在始终朝向镜头的面片上。

=== "Spine 骨骼动画"

    Alice 来自本地的 `663日韩二.zip`（实际是 RAR），原作者未核实，只收其中一套角色：Spine 3.6.52，93 根骨骼、10 个完整动作、一张 512 × 512 图集。

    <iframe src="/posts/domains/transformation/2d-character-animation/assets/alice.html"
            style="width:100%;height:820px;border:1px solid #8884;border-radius:10px"
            loading="lazy" title="Alice：Spine 动作播放演示"></iframe>

    [单独打开 Alice 演示](assets/alice.html){ target="_blank" rel="noopener" }

    - **怎么看**：选 `idle`、`run`、`atk1`，暂停后拖进度，勾「显示骨骼」看绑定
    - **动作再多图集也只有一份**：待机、奔跑、攻击共用[图集](assets/alice/data.atlas)、[贴图](assets/alice/Alice_130008_Q.png)和[骨骼数据](assets/alice/data.json)
    - **列表里不全是身体动作**：`atk3_weapon` 是武器特效
    - **旧版网页运行库只读 JSON**：[转换脚本](assets/convert-spine36.py)把[原始二进制](assets/alice/original.skel)转成 JSON。文件头声明 11 个动画，读完 10 个正好到文件末尾；脚本只在停在动作边界时收工，不补造第 11 个，其他读取错误照样报

=== "Live2D 参数变形"

    大肥鱼是 JackCui 公开的模型[^dafeiyu]：32 个参数、35 个绘制部件、11 个动作、4 个表情，用官方 Cubism Core 实时播放。它怎么从立绘做出来，见角色绑定的[绑定](../../generation/character-rigging/index.md#rigging)。

    <iframe src="/posts/domains/transformation/2d-character-animation/assets/dafeiyu.html"
            style="width:100%;height:920px;border:1px solid #8884;border-radius:10px"
            loading="lazy" title="大肥鱼 Live2D：动作、表情、参数与网格演示"></iframe>

    [单独打开 Live2D 演示](assets/dafeiyu.html){ target="_blank" rel="noopener" }

    - **怎么看**：选「挥手」「动耳朵」或「摆尾巴」，暂停后拖进度；再拖眼睛、嘴巴、转头的滑杆，勾「显示三角网格」
    - **一个参数拉动的是一片网格的顶点**，不是换一张图
    - **调参数会暂停动作**，「复位」回到待机

=== "矢量程序化"

    鹈鹕是一句话 prompt 让 AI 写出来的，演示和源码在 Gallery 的[鹈鹕骑自行车](https://wiki.liuhetian.work/gallery/animation/pelican-bicycle.md)。

    <iframe src="https://wiki.liuhetian.work/gallery/animation/assets/pelican-bicycle.html"
            style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
            loading="lazy" title="鹈鹕骑自行车：纯 SVG 绘制、脚本驱动的二维动画"></iframe>

    全身只有一个时钟：车轮累计转角。公路位移、曲柄角、踏板位置都从它推出来：

    ```js title="pelican-bicycle.html:567-587"
    --8<-- "posts/domains/assets/src/pelican-bicycle.html:567:587"
    ```

    腿用两段骨骼 IK 反解膝盖，和三维角色动画里[羊的腿](../3d-character-animation/index.md#locomotion)是同一个解法，少一维：

    ```js title="pelican-bicycle.html:509-517"
    --8<-- "posts/domains/assets/src/pelican-bicycle.html:509:517"
    ```

## 怎么选 { #choose }

| 需求 | 优先考虑 |
|---|---|
| 几个固定短动作，手绘形变多 | 序列帧，制作和接入最直接 |
| 身体动作多，要叠表情、换附件 | Spine，前提是素材和绑定支持 |
| 以正面立绘为中心，连续调脸部参数 | Live2D；先查现有 Spine 素材是不是已经够用 |
| 没有美术、要 AI 直接写出来、要任意分辨率或运行时换色 | 矢量程序化 |
| 大角度自由视角、姿态和光照 | [三维角色动画](../3d-character-animation/index.md#choose)，或给二维方案补视角素材 |
| 一张肖像加语音直接出说话画面 | 生成式说话视频或实时头像引擎，见[相邻任务](#neighbors) |

每接一个平台，透明边缘、图层顺序、设备性能和资源释放都要再过一遍。

## 分层与混合：真乃 { #transition }

真乃来自[已收录的 Eidolon-SC 项目](https://wiki.liuhetian.work/projects/eidolon-sc/index.md)[^eidolon]：立绘和动画是原作游戏素材，Eidolon-SC 提供同步与控制逻辑。本站按它的衣装配置取默认私服「ナチュラルモード」，编号 `stand/1030010010`，Spine 3.6.53，72 根骨骼、62 个动画资源。

<iframe src="/posts/domains/transformation/2d-character-animation/assets/mano.html"
        style="width:100%;height:1000px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="樱木真乃：身体、表情、嘴型和摇头的分层演示"></iframe>

[单独打开真乃演示](assets/mano.html){ target="_blank" rel="noopener" }

- **怎么看**：选一个身体动作，再选「叠加表情」、勾「模拟说话」，最后点「点头」或「摇头」，这些变化同时存在
- **62 不是 62 段身体动作**：含表情、嘴型、视线和辅助动作，下拉菜单把三类分开了
- **一条轨道一类动画**：

    | 轨道 | 原项目用途 | 本页演示 |
    |---|---|---|
    | 0 | 身体动作 | 动作下拉菜单 |
    | 1 | 表情 | 叠加表情 |
    | 2 | 点头、摇头 | 播一次后退出 |
    | 3 | 视线 | 没有独立控件 |
    | 5 | 嘴型 | 循环张合，或冻结在闭嘴姿势 |

- **原项目的混合时间**：普通 0.3 秒，嘴型 0.1 秒；动画名不齐全的衣装用候选回退
- **插值会让手穿过身体的，靠衔接动作**：身体动作里的 `relay` 事件指定离开前的收手动作，`loop_start` 指定首次播放后循环的尾段，所以「举手说话 → 收手 → 待机」既有混合也有顺序
- **矢量程序化没有两段动画可混**：鹈鹕变速时，实际速度每帧往滑杆的目标值逼近，平滑做在参数上

!!! warning "本页播放器不演示衔接状态机"

    切换身体动作时先 `clearTracks()`、`setToSetupPose()` 再播目标动作，旧身体动作没有过渡；表情和嘴型在各自轨道内仍有混合。

## 嘴型驱动：只做到状态驱动 { #mouth }

- **本页的「模拟说话」没有音频输入**：只循环素材已有的 `lip_*` 动画，取消勾选就把同一嘴型冻结在第 0 帧
- **Eidolon-SC 也是状态驱动**[^eidolon]：开始说话就循环当前情绪的嘴型，停止或被打断就闭嘴；没用音量，也没逐音素识别。它的发音词典是让 TTS 念对名字的，不输出嘴型时间轴
- **真乃素材没有标准 viseme 映射**：有多种情绪嘴型，要做精细发音得先查现有形态够不够，再决定映射还是补画
- **矢量路线里嘴型就是几条路径**：鹈鹕的喉囊每帧重写一次路径，换成按 viseme 挑目标路径、两条之间插值，就是对嘴型
- **时间轴对齐音频的播放进度**，不对齐文本或网络数据到达的时间

往上加精度的三种做法：

| 方案 | 怎么驱动 | 限制 |
|---|---|---|
| 音量驱动 | 取播放音频的短时能量，映射开合程度 | 分不出「啊」和「呜」 |
| TTS 带嘴型时间轴 | 合成时同时返回 viseme 编号和时间戳，如 Azure Speech[^viseme] | 按语言、声音、输出类型确认支不支持 |
| 分析已有音频 | 对录音生成嘴型时间轴，如 Rhubarb Lip Sync[^rhubarb]，有 Spine 集成 | 默认识别器面向英语；不是实时音频流组件 |

工具只管何时用哪种嘴型，编号对应本角色的哪个附件或参数要自己定。

## 扭头：六个平移关键帧 { #turn }

真乃的 `no`（摇头）动画，骨骼时间轴只给 `face_control` 写了六个平移关键帧，没有旋转轨道。演示里点「摇头」就是它。转脸效果靠三处绑定：

1. 脸是 34 个顶点的加权网格，顶点受 `face_`、`head`、`face_control`、`Face_re` 等骨骼共同影响，移动控制器就改变脸部轮廓
2. 眼睛、嘴巴、部分前发通过 transform constraint 跟随 `face_control`，平移混合系数分别是 0.20、0.19、0.10，不是等量平移，所以有相对运动
3. `Face_re` 的平移混合系数是 −1，反向运动；它同时影响脸部、眼睛和头发网格

这些数字是这个模型的绑定参数，不是通用公式；控制器坐标是骨骼局部坐标，JSON 里的 x、y 不能直接当屏幕的左右和上下。

??? abstract "扭头证据：六个关键帧、四条约束与脸部顶点统计"

    从[原始数据](assets/mano/data.json)用[提取器](assets/inspect-rig.py)生成[证据文件](assets/turn-evidence.json)，不是手写示意。`bone_vertex_counts` 统计一个骨骼影响了多少顶点，不是权重百分比，同一顶点可重复计入不同骨骼。

    ```json
    --8<-- "posts/domains/transformation/2d-character-animation/assets/turn-evidence.json"
    ```

    ```python
    --8<-- "posts/domains/transformation/2d-character-animation/assets/inspect-rig.py"
    ```

## 演示源码与来源 { #sources }

- **Spine 播放器**：Alice 和真乃共用[播放逻辑](assets/player.js)和[样式](assets/player.css)，入口页只带一段配置；运行库在本站，不访问上游 CDN
- **Live2D 播放器**：模型、贴图和[运行库](https://wiki.liuhetian.work/vendor/live2d/SOURCE.json)都本站托管；参数直接送入 Cubism Core，动作读作者的 `motion3.json`
- **离开视口就停绘**：iframe 离开视口或标签页隐藏时停，回来不覆盖手动暂停；暂停时改进度、表情、取景只重绘一帧
- **Live2D 只做了数据验证**：[验证脚本](assets/check-live2d.cjs)用实际 Core 检查了 671 个动作姿势、64 个参数端点和 4 个表情，没做浏览器图像验收
- **鹈鹕**：完整源码折叠在 Gallery 的[鹈鹕骑自行车](https://wiki.liuhetian.work/gallery/animation/pelican-bicycle.md#source)
- **来源与校验**：[素材来源与 SHA-256](assets/sources.json)记录 Alice、真乃和角色绑定那页橘猫的来源与转换；Spine 运行库的[来源记录](https://wiki.liuhetian.work/vendor/spine-3.6/SOURCE.txt)和[许可证](https://wiki.liuhetian.work/vendor/spine-3.6/LICENSE)随文件保留

??? abstract "Alice 演示入口源码"

    ```html
    --8<-- "posts/domains/transformation/2d-character-animation/assets/alice.html"
    ```

??? abstract "真乃演示入口源码"

    ```html
    --8<-- "posts/domains/transformation/2d-character-animation/assets/mano.html"
    ```

??? abstract "Live2D 演示入口与播放逻辑"

    ```html
    --8<-- "posts/domains/transformation/2d-character-animation/assets/dafeiyu.html"
    ```

    ```javascript
    --8<-- "posts/domains/transformation/2d-character-animation/assets/live2d-player.js"
    ```

    ```javascript
    --8<-- "posts/domains/transformation/2d-character-animation/assets/live2d-motion.js"
    ```

??? abstract "一手文档短句摘录、出处与读取日期"

    ```text
    --8<-- "posts/domains/transformation/2d-character-animation/assets/sources-excerpts.txt"
    ```

[^mesh]: Esoteric Software，[Mesh attachments](https://esotericsoftware.com/spine-meshes)，读取于 2026-11-05；网格、权重与形变的官方说明，短句摘录见文末。
[^live2d]: Live2D，[About Deformers](https://docs.live2d.com/en/cubism-editor-manual/deformer/)，读取于 2026-11-05；演示已接入官方 Cubism Core，运行库版本和来源见本页记录。
[^mix]: Esoteric Software，[Applying Animations](https://esotericsoftware.com/spine-applying-animations)，读取于 2026-11-05；术语参考该文，当前旧版 API 以随站保留的 3.6 runtime 为准。
[^eidolon]: Sallyn0225/eidolon-sc，2026-11-04 获取，固定于 commit `596368d7f7253d58840eb4f0e6f02f57c4418552`：[衣装配置](https://github.com/Sallyn0225/eidolon-sc/blob/596368d7f7253d58840eb4f0e6f02f57c4418552/characters/characters.toml)、[素材下载](https://github.com/Sallyn0225/eidolon-sc/blob/596368d7f7253d58840eb4f0e6f02f57c4418552/backend/src/eidolon/stand_fetch.py)、[动作与嘴型控制](https://github.com/Sallyn0225/eidolon-sc/blob/596368d7f7253d58840eb4f0e6f02f57c4418552/frontend/src/components/conversations/stand/StandEngine.ts)、[说话状态选择](https://github.com/Sallyn0225/eidolon-sc/blob/596368d7f7253d58840eb4f0e6f02f57c4418552/frontend/src/lib/standAnimations.ts)。原始素材取自 ShinyColorsDB CDN 的 `spine/idols/stand/1030010010/`，URL 与校验值见本站来源文件；原作游戏素材不随项目代码许可证开放。
[^viseme]: Microsoft，[Get facial position with viseme](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme)，读取于 2026-11-05。
[^rhubarb]: DanielSWolf，[Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync)，读取于 2026-11-05；参见 Output formats、Recognizers 和 Spine 集成说明。
[^dafeiyu]: Jack-Cherish/dsi，固定于 commit `84f518088c2fc727af628d65ffe85ec01a91254e`：[模型包](https://github.com/Jack-Cherish/dsi/blob/84f518088c2fc727af628d65ffe85ec01a91254e/dafeiyu/assets/character.airi.zip)、[PSD 与 Cubism 工程](https://github.com/Jack-Cherish/dsi/tree/84f518088c2fc727af628d65ffe85ec01a91254e/dafeiyu/assets/source)、[作者校验清单](https://github.com/Jack-Cherish/dsi/blob/84f518088c2fc727af628d65ffe85ec01a91254e/dafeiyu/SHA256SUMS)，读取于 2026-11-05；只提取模型制作产物。
