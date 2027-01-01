---
weight: 30
title: 像素幸存者
---

# 3D 像素幸存者

台地悬崖地形上的幸存者小游戏：8 方向像素精灵、6 种武器、三张地图，一局 10 分钟，第 9 分钟出 Boss。美术全由代码生成，没有一张图片文件。

<iframe src="/gallery/games/assets/terrace-survivors/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="3D 像素幸存者"></iframe>

[单独打开](assets/terrace-survivors/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/terrace-survivors/source.tar.gz)

先在菜单里选地图和起始武器，点一下画面再按键。WASD 或方向键移动，空格跳；点画面锁定指针后鼠标转视角，也可以左键拖动或按 Q、E，滚轮拉远近。武器自动攻击；E 开宝箱，1、2、3 选升级，Esc 或 P 暂停。站进神坛光圈 3.5 秒得一项永久增益，金色描边的精英怪掉免费宝箱。只支持键鼠，没有音效。

## 提示词 { #prompt }

> 地图用噪声高度场做阶梯量化，压成一层层台地和悬崖。角色和怪物是 8 方向逐帧像素精灵，画在始终朝向镜头的 billboard 上。美术全部用代码程序化生成，不用任何外部图片。

实际是几轮对话，这一段是事后合成的：先让 AI 调研 [PokéBonk](https://pokebonk.com/) 的地图和角色怎么做，再要一个只留核心玩法、美术全部原创的简化版。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/terrace-survivors/prompt.txt"
    ```

## 做法 { #source }

- **地图是一张高度图**：噪声高度压成每层 4.6 的台阶，边缘就是悬崖；土路附近不压，成了天然坡道；再查一遍每块台地走不走得到，走不到就补一条坡道
- **整张地形一块网格、一次 draw call**：草、雪、路、石壁在同一个 shader 里按坡度和高度选贴图。做不出山洞、桥和悬空平台
- **命中只部分看高低差**：先按水平距离判，飞弹、新月斩和怪物碰撞再加一道高度门槛。全按 3D 判，会经常出现怪在旁边却打不到
- **角色是 8 方向 × 5 动作的序列帧图集**，画在朝向镜头的面片上，镜头从哪边看就取哪一行
- **图集由代码画出来**：每个角色是一组椭球，自己写的光栅器从 8 个角度各画一遍，压成 4 阶色带再描边。8 个方向比例天然一致，造型只能圆滚滚
- **让 2D 角色不像贴纸**：角色和地面用同一个像素密度，面片向镜头倾斜 35%，脚下加圆形阴影，描边和调色同时作用在角色和地形上
- **坑：鼠标转视角相机不跟**。鼠标增量在 60Hz 的逻辑步里就被清空，渲染时读不到；按键和鼠标增量要分两次清

## 拿去改 { #tweak }

[下载工程](assets/terrace-survivors/source.tar.gz)，解压后 `npm install`、`npm run dev` 跑起来，`npm run build` 出成品。

- **跳过菜单**：地址后加 `?biome=meadow|snow|desert&seed=N&weapon=bolt`
- **调试**：`?debug` 开面板，F1 无敌、F2 升级、F3 加 100 只怪、F5 召唤 Boss；`?time=120` 改一局的秒数，`?art` 看全部美术

### 换自己的美术 { #sprites }

把 `<id>.png` 和 `<id>.json` 放进 `public/sprites/` 就替换对应图集，id 是 `hero`、`slime`、`bat`、`mushroom`、`beetle`、`gargoyle`、`golem`。每个动作占 8 行，0 面向镜头、2 朝右、4 背对、6 朝左；加载器不会自动镜像，8 行都要画进图里
