# 游戏工作台（H5）

从零搭一套能直接上 TapTap H5 的游戏生产线：**基础程序 / 美术资源 / UI 界面 / 游戏音乐** 四个模块各自独立、互不阻塞，玩法换题材时只换内容层，不动底座。

当前状态：框架已跑通，带一个可玩的接方块演示（`menu → play → 结算 → 重开`），用来验证循环、输入、碰撞、特效、音效、存档、UI 的完整链路。

## 快速开始

三种方式任选：

1. **双击** `index.html`（无需构建，直接跑）
2. **本地服务**：`node tools/serve.mjs`，然后打开 http://localhost:5173/
3. **构建产物**：`node tools/build.mjs` → `dist/index.html`（CSS/JS 已内联，可直接扔到任何静态托管）

## 目录结构

```
game-workbench/
├─ index.html            入口页面（按顺序引入各模块脚本）
├─ styles/ui.css         页面外壳样式（游戏画面全部由 Canvas 绘制）
├─ src/
│  ├─ core/              基础程序（与玩法无关的底座）
│  │  ├─ util.js         数学与格式化工具
│  │  ├─ loop.js         固定步长主循环 + 切后台暂停 + FPS 统计
│  │  ├─ input.js        键盘 / 鼠标 / 触屏 + 虚拟摇杆
│  │  ├─ audio.js        BGM / SFX 分轨总线（含 WebAudio 合成占位音）
│  │  ├─ assets.js       图片与音频清单加载 + 进度
│  │  ├─ ui.js           Canvas UI 套件：面板 / 按钮 / 文本
│  │  ├─ scene.js        场景注册与切换
│  │  └─ save.js         localStorage 存档（带版本与兜底）
│  ├─ scenes/            内容层（换题材主要改这里）
│  │  ├─ boot.js         加载页
│  │  ├─ menu.js         主菜单
│  │  └─ play.js         演示玩法：接住灵感方块
│  └─ main.js            装配入口：分辨率、依赖、错误兜底
├─ art/                  美术资源（见 docs/02）
├─ audio/                音频资源（见 docs/04）
├─ tools/
│  ├─ build.mjs          零依赖构建，输出 dist/index.html
│  ├─ serve.mjs          零依赖本地服务器
│  └─ pack-taptap.ps1    打包成可上传的 zip
├─ docs/                 四模块规范 + 上架流程
└─ ci/pages.yml          GitHub Pages 自动发布工作流（见 docs/06 启用）
```

## 四模块边界

| 模块 | 负责 | 不负责 |
| --- | --- | --- |
| 基础程序 | 循环、输入、场景、资源、存档、构建 | 任何具体玩法规则 |
| 美术资源 | 图片、精灵、场景图、图标 | 排版与交互逻辑 |
| UI 界面 | 布局、按钮热区、状态与反馈 | 美术风格细节 |
| 游戏音乐 | BGM、音效、音量与静音 | 触发时机（由玩法调用） |

改玩法只动 `src/scenes/`；改手感动 `src/core/`；换皮只换 `art/` 与 `audio/`。

## 约定

- 逻辑分辨率固定 **1280×720**，横屏，等比缩放居中；所有坐标都写逻辑坐标。
- 触屏热区不小于 **44×44**（当前按钮最矮 54）。
- 素材一律登记到 `src/main.js` 的 `GW.MANIFEST`，代码里用 `id` 取，不写死路径。
- 新场景：写 `src/scenes/xxx.js` → 在 `index.html` 加一行 `<script>` → 在 `main.js` 注册。

## 上架与协作

- TapTap H5 上架流程与验收清单：`docs/05-TapTap上架.md`
- 提交规范与自动发布：`docs/06-协作与提交规范.md`
- GitHub 仓库：https://github.com/7mr80/game-workbench-h5

## 已知限制

- 占位音效与占位 BGM 由 WebAudio 实时合成，不是成品音乐；正式素材放到 `audio/` 后在 `audio.js` 里接文件播放即可。
- 演示玩法只是框架自检，不是正式作品。
