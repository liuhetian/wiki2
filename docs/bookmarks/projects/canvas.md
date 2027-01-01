---
weight: 80
---

# 前端画布

做「元素能拖来拖去任意摆」的页面时挑库用。先问节点位置由谁定：数据和算法定的用节点图库，用户自由摆的用白板 SDK；只展示不编辑，或者只是业务卡片加简单连线，不用库，CSS transform 手写就够。

## 节点图：位置由算法算

- [React Flow](https://github.com/xyflow/xyflow) —— 节点是 DOM、连线是 SVG，节点里能塞任意 React 组件，有虚拟化；撤销、自动布局要自己接。MIT
- [reaflow](https://github.com/reaviz/reaflow) —— 自带 ELK 自动布局的节点图，适合节点只是文本和数据的图；纯 SVG，约 5000 个节点封顶
- [elkjs](https://github.com/kieler/elkjs) —— 自动布局引擎，给节点和边算坐标；大图要算 1–3 秒，得放进 Web Worker
- [jsoncrack](https://github.com/AykutSarac/jsoncrack.com) —— 把 JSON 画成节点图的成品，reaflow 加 ELK 的活例；节点数超了上限直接拒绝渲染

## 白板：位置由用户摆

- [tldraw](https://github.com/tldraw/tldraw) —— 白板 SDK，撤销、导出、协作、工具栏都自带，自定义形状走 ShapeUtil；不是宽松开源，去掉「Made with tldraw」水印要买商业授权
- [Excalidraw](https://github.com/excalidraw/excalidraw) —— 手绘风白板，MIT，能力和 tldraw 接近，自定义形状的扩展弱一截；不能接受 tldraw 的许可证时用它

## 相关的

- [PixiJS](https://github.com/pixijs/pixijs) —— WebGL 渲染引擎，适合上万个对象的动画；拿来做普通画布是大材小用，调试成本高
- [Yjs](https://github.com/yjs/yjs) —— CRDT 库，要多人同时改同一个对象才值得上；轮流主编的场景用写锁加版本号就够
