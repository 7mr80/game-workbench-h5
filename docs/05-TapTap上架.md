# 05 · TapTap 上架（H5）

依据：TapTap 官方 `skill.md`（https://developer.taptap.cn/docs/skill.md）、AI 开发者指引（https://developer.taptap.cn/agents/）、CLI 文档（https://developer.taptap.cn/v3/cli/）。本文件只适用于 **H5 形态**，不要混用 APK / Tap 小游戏的文档。

## 一、先定位形态（最容易错的一步）

| 形态 | 判定 | 走哪套 |
| --- | --- | --- |
| **H5 游戏** | 网页工程，部署在平台域名下运行 | 小游戏体系下的 **MCP 配置** |
| Tap 小游戏 | WebGL 引擎导出（Unity/Cocos），走打包工具 | 小游戏文档 |
| APK / PC 包 | 原生客户端包体 | 游戏服务 SDK |

本项目是纯 H5（Canvas + classic script），**属于第一行**。H5 不接 APK 那套 TapSDK，也不走 Tap 小游戏的导出流程。

## 二、上架六步（顺序不能调）

1. **建游戏**：开发者中心 → 创建游戏 → 上架方式「常规发布」→ 游玩提供形式「手机」→ 保存。（H5 也是挂在手机端入口）
2. **传包体**：按 H5 形态上传构建产物，平台做基础校验，通过后生成测试二维码。
3. **自测扫码**：手机上完整玩一遍，解决打不开、卡死、玩不懂。
4. **补资料**：图标、截图、简介 —— 玩家在商店里看到的就是这一屏。
5. **开测试**：先跑小范围测试，收反馈再迭代。
6. **正式上线**：审核通过后再执行上线动作（**审核通过 ≠ 已上线**）。

## 三、CLI 链路

```bash
npm i -g @taptap/cli            # 装不上就换镜像：--registry=https://registry.npmmirror.com/
taptap-cli version              # 验证
taptap-cli auth login           # 打开返回的链接完成授权，凭据存本地
taptap-cli skills list          # 看当前版本支持的能力（以实际输出为准）

taptap-cli developer +list                       # 拿 developerId
taptap-cli app +list --dev-id <id> --kw <关键词>  # 看已有游戏
taptap-cli app create --dev-id <id> \
  --data '{"title":"<游戏名>","category":"casual","package_type":"h5"}' \
  --idempotency-key <唯一键> --dry-run           # 先预览
# 核对无误后，把 --dry-run 换成 --yes，其余参数与幂等键保持一致

taptap-cli app analyze-status --dev-id <id> --app-id <id>   # 看还缺什么
taptap-cli upload ./cover.png --app-id <id> --dev-id <id> --dry-run  # 传图先预览
```

**包体上传请注意**：Tap 小游戏的上传目前在控制台完成、不走 CLI；H5 的包体入口以小游戏体系 MCP 配置页为准（该页面需登录开发者账号，本工作台未抓取其正文，配置时以控制台实际提示为准）。

## 四、只有你能做的动作

以下操作涉及账号权限或对外发布，**必须你本人确认后执行**，助手不会代点：

- 提交审核、撤销审核、上线、下线
- 删除游戏 / 删除包体 / 清空草稿
- 修改账号权限、加协作者
- 任何涉及付费、用户数据、对外发布的动作

## 五、资质

| 资质 | 什么时候必须 |
| --- | --- |
| 计算机软件著作权（软著） | 建议所有游戏都办，审核更快 |
| ICP 备案 | 联网类游戏必须 |
| 版号（ISBN） | 有内购计费时必须；无版号可走「正式上线 试玩版」 |
| 未成年人防沉迷 | 平台提供接入方案，按提示配置 |

## 六、提审前自检

- [ ] 打开就能玩，不注册、不先读长说明
- [ ] 有完整循环：开始 → 玩 → 结束 → 再来一局
- [ ] 真机无白屏、无卡死、按钮都有反应
- [ ] 连玩三局没有「想关掉」的念头
- [ ] 图标/截图与实际画面一致
- [ ] 没有未成年人不宜内容，没有未授权素材与音乐
- [ ] 包体大小合理（H5 建议 < 20 MB，弱网也能进）

## 七、本项目待办

1. 玩法确定后，先把演示场景替换成正式玩法（`src/scenes/play.js`）。
2. 出商店素材：图标 512×512、截图 3–5 张（横屏 16:9）、简介文案。
3. `tools/pack-taptap.ps1` 打 zip → 控制台上传 → 扫码自测。
4. 装 CLI、`auth login` 后跑 `app create --dry-run`，把厂商与游戏 ID 记进 `docs/上架配置.md`。

## 来源

- TapTap 开发者服务 skill.md：https://developer.taptap.cn/docs/skill.md
- 用 AI 做游戏怎么接入 TapTap：https://developer.taptap.cn/agents/
- AI 发布手册：https://developer.taptap.cn/docs/create/index.md
- 新建和管理游戏：https://developer.taptap.cn/docs/store/release/publish/create-game/
- CLI：https://developer.taptap.cn/v3/cli/
- 小游戏 MCP 接入配置（需登录）：https://developer.taptap.cn/minigameapidoc/quick-start/mcp-guide/mcp-setup/
