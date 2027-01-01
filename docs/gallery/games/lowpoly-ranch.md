---
weight: 10
title: 低多边形牧场
---

# 低多边形 3D 牧场

米白底上一块方形微缩草地，有河、小路、树和 11 只白色绵羊，可以转视角、拖羊、切四种动画。

<iframe src="/gallery/games/assets/lowpoly-ranch/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="低多边形 3D 牧场"></iframe>

[单独打开](assets/lowpoly-ranch/index.html){ target="_blank" rel="noopener" }

拖动空白处转视角，滚轮或双指缩放，顶栏按钮回到默认视角、再添一只羊。点一只羊出现选中框，底部面板切换四种动画、左右各转 45°、复制、删除；按住羊直接拖到别处，拖进河里会被推回岸上。手机上单指转、双指缩放、按住羊拖动都一样。键盘：1–4 切动画，Q、E 转向，D 复制，Delete 删除，Esc 取消选择。

## 提示词 { #prompt }

> 制作一个可直接在浏览器运行的低多边形 3D 牧场网页。……创建约 11 只小巧的白色蓬松绵羊，深色头部与四肢，模型由可编辑的程序化几何构成。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/lowpoly-ranch/prompt.txt"
    ```

## 做法 { #source }

在 Claude Code 里用 `/goal` 把这段提示词交给 Claude Opus 5.5，中间没有追加要求，约 30 分钟做完。没有模型文件和贴图，草地、河、树、羊全是代码现拼的。AI 自己用无头浏览器截图、看、改了几轮：

- **镜头裁掉草地边角**：按草地四角投到屏幕上自动定默认视角，竖屏再加大视场角
- **双指缩放误选羊**：第一根手指落在羊附近被当成选中，弹出的面板挡住第二根手指。改成按下只记候选，轻点抬起或开始拖动才选中
- **羊互相穿过去**：绕行之外再加一道硬分离，挨得太近就互相推开

**没有构建步骤，成品就是源码**：一个 [`index.html`](assets/lowpoly-ranch/index.html) 加 `js/` 下 4 个脚本，约 2000 行，不另打包。改数就是改场景，刷新生效：草地、河、小路和颜色在 `world.js` 顶部的 `WORLD_CONFIG`，羊的身材和步态在 `sheep.js` 顶部的 `SHEEP_PARAMS`，开场几只羊在 `app.js` 的 `spawnInitial`。

入口页加载的是本站 `/vendor/three` 的 three.js r185，单独拷走要自己配一份 three.js。r182 起 `PCFSoftShadowMap` 弃用，r185 的 `THREE.Clock` 也报弃用，所以阴影类型按 `THREE.REVISION` 选，计时用 `setAnimationLoop` 回调传入的时间戳。
