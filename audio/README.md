# 音频资源

- `bgm/` 背景音乐：`bgm-<场景>.ogg`，30 s 以上可无缝循环，单曲 ≤ 1.5 MB
- `sfx/` 音效：`sfx-<动作>.ogg`，0.08–0.6 s，单文件 ≤ 60 KB

当前工程**没有音频文件**：BGM 与音效全部由 `src/core/audio.js` 用 WebAudio 实时合成，保证零素材也有声。

替换成成品素材的两步：

1. 文件放进对应子目录；
2. 在 `src/main.js` 的 `GW.MANIFEST` 登记：

```js
{ id: 'bgm-menu', type: 'audio', src: 'audio/bgm/bgm-menu.ogg' },
{ id: 'sfx-catch', type: 'audio', src: 'audio/sfx/sfx-catch.ogg' }
```

播放端建议加一层回落：有文件播文件，没有就播合成音 —— 这样素材可以陆续替换，不用一次到位。
规范与响度建议见 `docs/04-游戏音乐.md`。
