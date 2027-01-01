---
weight: 40
title: 果冻码头
---

# 果冻码头

一块方形果冻海上的港口沙盘：吊机搬箱，货轮离港绕圈，点水起涟漪，长按推浪，双击掀起大浪。照小红书的一条视频复刻。

<iframe src="/gallery/games/assets/harbor-jelly/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="果冻码头"></iframe>

[单独打开](assets/harbor-jelly/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/harbor-jelly/source.tar.gz)

打开后自动导览 7 段，右下角 01–07 跳段，空格暂停，R 从头来。拖动转视角，右键或 Shift 拖动平移，滚轮或双指缩放。点水面起一圈涟漪；长按水面再拖（电脑上按住 Alt 或 Ctrl 直接拖），手指下压出一个坑，松手整块果冻晃几下；双击或按 W，从离得最近的西、北、南那面玻璃墙掀起一道大浪。声音默认关，按 M 打开。

## 提示词 { #prompt }

<figure>
  <video src="/gallery/games/assets/harbor-jelly/harbor-jelly-original.mp4" poster="/gallery/games/assets/harbor-jelly/harbor-jelly-original-poster.webp" controls preload="none" playsinline width="300"></video>
  <figcaption>照着复刻的原片：小红书「你的提示音」《果冻码头》，78 秒，缩到 720×1280</figcaption>
</figure>

[原作](https://xhslink.cn/o/5kfUlgWpmeJ)是 WebGPU 网页录下来的。工作目录里放一份 agent-io 这个 skill，用 Claude Code 的 `/goal` 下达，目标没达成不让停，AI 中途不问人：

> /goal （小红书分享文案和链接）参考 agent-io 目录 下载下来，并直接使用网页3d进行复现

玩过第一版又追加三轮：水面上也能拖动转视角并补上局部的浪，双击造一道齐平的大浪，大浪改成从离双击点最近的那面墙发起。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/harbor-jelly/prompt.txt"
    ```

## 做法 { #source }

- **AI 不直接看视频**：下载后抽成关键帧拼图看全片，再每 2 秒抽一帧分清 7 段，每段取一帧高清看建模，从帧里取样配色，先写成一份拆解再动手
- **和原片同一秒并排截图比**：水太浅、土层发暗、屋顶形状不对、樱花是几团大圆球，都是这样看出来改掉的
- **水面高度是五层相加**：整片海的倾斜、双击的大浪、缓慢涌浪、中尺度浪、点水的细涟漪。只有倾斜和细涟漪时，点一下和拖一下之间没有局部的浪
- **像果冻而不像水**：中尺度浪的波动方程里给每个格点加一根往平拉的弹簧，宽的鼓包不往外跑，原地颤几下就收平
- **大浪用解析公式，不进模拟**：浪峰才能一直是条直线。回浪是对面墙后的一道镜像浪，防波堤后面乘一个遮蔽系数
- **坑：清水上的浪看不出来**。浪高到了 0.78 画面几乎没变化；改成先画水面以外的全部，再画水面时按浪的坡度偏移去采样这一帧，水底的海草跟着扭，浪才读得出来。偏移要减掉整体倾斜，不然一拖整幅海底都在滑
- **水下颜色由每个模型自己染**：片元低于头顶水面就滤红光、加焦散，从侧面切口看也对。贴着水域的土层要跳过，不然整片发暗
- **没有任何素材文件**：瓦片、木板缝、集装箱波纹在着色器里画，声音用 WebAudio 现场合成

要改就[下载工程](assets/harbor-jelly/source.tar.gz)，解压后 `npm install`、`npm run dev` 跑起来，`npm run build` 出成品；原片拆解在包里的 `docs/reference.md`。地址后加 `?section=3` 从第 3 段开始，`?free=1` 不自动导览，`?q=low` 关阴影和折射。
