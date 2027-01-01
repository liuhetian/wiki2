---
weight: 20
title: 压路机小镇
---

# 压路机修出来的小镇

照小红书 AFTERSTILL 的视频「aha鸭马路也是艺术」复刻：米色纸上只有铅笔线稿，压路机开过才铺出蓝色马路，两旁房子和树接连弹出，斑马线前一家小鸭搭车过马路回家。

<iframe src="/gallery/games/assets/duck-road/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="压路机修出来的小镇"></iframe>

[单独打开](assets/duck-road/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/duck-road/source.tar.gz)

按住压路机往前拖，或者按住空格、↑、W 开车，手机上按住右下角的「按住开车」。开到斑马线前，排队的小鸭飞上压路机搭车；开过去以后斑马线刷白、灯变绿，小鸭跳下来过马路回家。拖空白处转视角，滚轮缩放，`V` 或「俯瞰」拉高镜头往回看整条街，`R` 或「重来」回到起点，点一下小鸭它会蹦，「声音」开关音效。左上角记着修了多少米，路没有尽头。

## 照着哪个视频复刻 { #original }

<figure>
  <video src="/gallery/games/assets/duck-road/duck-road-original.mp4" poster="/gallery/games/assets/duck-road/duck-road-original-poster.webp" controls preload="none" playsinline width="300"></video>
  <figcaption>原片：小红书 AFTERSTILL「aha鸭马路也是艺术」，16.6 秒[^original]</figcaption>
</figure>

## 提示词 { #prompt }

> 继续解析这个视频，我想复现出来，用网页3d， 你觉得应该怎么做

不是一整段提示词，是三句原话加 plan 模式里的三个选择：先让 AI 下载原片，再说上面这句，看过第一版后追加「道路改为无限延伸」。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/duck-road/prompt.txt"
    ```

## 做法 { #source }

在 Claude Code 里交给 Claude Opus 5.5，第一版约 30 分钟，改成无限延伸又重构约 12 分钟。依赖只有 three.js 和 gsap，Vite 打包；没有图片、模型、字体、音频文件，纸面、地块花纹、小鸭、店名、音效全是代码现画现合成的。

- **动手前先拆原片**：抽 36 帧，写一份拆解（核心机制、逐秒时间线、镜头、色板、模型清单），之后颜色和镜头都照它定。拆解在工程包的 `docs/reference.md`
- **截图和原片关键帧并排比**：AI 自己比出原片的压路机是迎着镜头开过来的，把镜头改成跟着路的走向转；把剧情各阶段连拍拼起来看，查出烟囱冒黑烟、小鸭跳车太早、到家后挤成一团
- **无限延伸**：路线不是固定曲线，按需往前积分，每 64 单位存一块。压路机前方始终留 4 块，身后超过 4 块的整块销毁，几何体、材质、店名贴图一起释放；地块模型分批构建，每帧约 3 ms。往前跳 3000 单位，几何体数一直在 160–170 个
- **后排小鸭先落地会走乱**：改成第一对落在队首，按顺序过马路

要改就[下载工程](assets/duck-road/source.tar.gz)，解压后 `npm install`、`npx vite` 跑起来，`npm run build` 出成品。颜色在 `palette.js`，路怎么弯在 `world/roadPath.js`，换一条街改 `World` 的 `seed`。画质用网址参数 `?q=low|mid|high` 切，`high` 开 AO 和移轴景深，触屏默认 `mid`。

[^original]: AFTERSTILL，小红书视频笔记「aha鸭马路也是艺术」，<https://xhslink.cn/o/4yMuUNeMyMq>，2026-11-04 发布。原件 1080×1440、60 fps、83 MB，收录时缩到 720×960、30 fps，4.4 MB。
