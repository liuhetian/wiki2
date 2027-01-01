---
weight: 80
title: 扫地机器人
---

# 扫地机器人 · 夜游

拖着扫地机器人穿过暗房，发光的豆子打着旋钻进吸口。第二间屋里还有一只猫等着搭车。

<iframe src="/gallery/games/assets/vac/index.html"
        style="width:100%;height:640px;border:1px solid #8884;border-radius:10px"
        loading="lazy" title="扫地机器人 · 夜游"></iframe>

[单独打开](assets/vac/index.html){ target="_blank" rel="noopener" } · [下载工程](assets/vac/source.tar.gz)

按住地板拖动，机器人会朝指针滑过去。先从豆子堆边上擦过去，能看清最外圈的豆子被拉成光丝。吸到九成，对面的门就开了；找不到剩下的豆子就切到「俯瞰」看角落。开进第二间屋时，留意沙发上的眼睛。

## 提示词 { #prompt }

> 按住拖动，机器人在地板上朝指针滑过去。靠近豆子时，豆子被吸着打旋飞进机器人。一间屋子吸到九成干净，对面的门打开，开进下一间。

??? abstract "完整提示词"

    ```text
    --8<-- "gallery/games/assets/vac/prompt.txt"
    ```

## 做法 { #source }

满地的豆子不用每帧都更新。每颗豆子有固定编号，绘制时的位置可以交换：被吸动的排在数组前面，静止的跟在后面，吸完的从末尾移走。每帧只算前面那一段的运动，再把速度用来拉长光丝。

要改就[下载工程](assets/vac/source.tar.gz)，解压后 `npm ci`、`npx vite` 跑起来，`npx vite build` 出成品。
