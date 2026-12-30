/* 入口：画布自适配、依赖装配、场景注册、错误兜底 */
(function () {
  const GW = (window.GW = window.GW || {});

  const W = 720;
  const H = 1280;

  // 资源清单：新增素材在这里登记，代码里用 id 取
  GW.MANIFEST = [
    { id: 'logo', type: 'image', src: 'art/ui/logo.svg' },
    { id: 'bg-pond', type: 'image', src: 'art/bg/pond.jpg' },
    { id: 'bg-river', type: 'image', src: 'art/bg/river.jpg' },
    { id: 'bg-harbor', type: 'image', src: 'art/bg/harbor.jpg' },
    { id: 'char-sneaky', type: 'image', src: 'art/char/sneaky.png' },
    { id: 'char-hold', type: 'image', src: 'art/char/hold.png' },
    { id: 'char-grit', type: 'image', src: 'art/char/grit.png' },
    { id: 'char-shock', type: 'image', src: 'art/char/shock.png' },
    { id: 'char-joy', type: 'image', src: 'art/char/joy.png' },
    { id: 'char-cry', type: 'image', src: 'art/char/cry.png' },
    { id: 'fish-oval', type: 'image', src: 'art/fish/oval.png' },
    { id: 'fish-long', type: 'image', src: 'art/fish/long.png' },
    { id: 'fish-round', type: 'image', src: 'art/fish/round.png' },
    // 分层素材：头/身/手/尾，用于骨骼合成
    { id: 'head-sneaky', type: 'image', src: 'art/char/parts/head-sneaky.png' },
    { id: 'head-grit', type: 'image', src: 'art/char/parts/head-grit.png' },
    { id: 'head-shock', type: 'image', src: 'art/char/parts/head-shock.png' },
    { id: 'head-hold', type: 'image', src: 'art/char/parts/head-hold.png' },
    { id: 'head-joy', type: 'image', src: 'art/char/parts/head-joy.png' },
    { id: 'head-cry', type: 'image', src: 'art/char/parts/head-cry.png' },
    { id: 'char-body', type: 'image', src: 'art/char/parts/body.png' },
    { id: 'char-arm', type: 'image', src: 'art/char/parts/arm.png' },
    { id: 'char-tail', type: 'image', src: 'art/char/parts/tail.png' }
  ];

  GW.VERSION = '0.3.0';

  function showFatal(message) {
    const canvas = document.getElementById('stage');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, W, H);
    GW.draw.text(ctx, '启动失败', W / 2, 280, { size: 44, align: 'center', color: '#ff8fb1' });
    GW.draw.text(ctx, String(message).slice(0, 160), W / 2, 350, { size: 18, align: 'center' });
    GW.draw.text(ctx, '打开控制台查看详细堆栈', W / 2, 386, {
      size: 15,
      align: 'center',
      color: 'rgba(190,210,255,0.6)'
    });
    const tip = document.getElementById('tip');
    if (tip) tip.style.display = 'block';
  }

  function main() {
    if (!GW.draw || !GW.Loop || !GW.Input) {
      showFatal('核心模块未加载，检查 index.html 的 script 顺序');
      return;
    }

    const canvas = document.getElementById('stage');
    if (!canvas || !canvas.getContext) {
      showFatal('浏览器不支持 Canvas 2D');
      return;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      showFatal('无法创建 2D 上下文');
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';

    function fit() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = Math.min(vw / W, vh / H);
      canvas.style.width = Math.round(W * scale) + 'px';
      canvas.style.height = Math.round(H * scale) + 'px';
    }
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);

    const audio = new GW.AudioBus();
    const assets = new GW.Assets();
    const save = new GW.Save('gameworkbench.save.v1');
    const ui = new GW.UILayer();
    const input = new GW.Input(canvas, { logicalWidth: W, logicalHeight: H });
    audio.muted = save.get('muted', false);
    const deps = { audio, assets, save, ui, input, canvas };
    const scenes = new GW.SceneManager(deps);
    deps.scenes = scenes;

    scenes
      .register('boot', new GW.BootScene())
      .register('menu', new GW.MenuScene())
      .register('album', new GW.AlbumScene())
      .register('fishing', new GW.FishingScene());

    scenes.switchTo('boot');

    const loop = new GW.Loop({
      step: 1 / 60,
      update(dt) {
        scenes.update(dt, input);
        input.endFrame();
      },
      render() {
        ctx.fillStyle = '#04060e';
        ctx.fillRect(0, 0, W, H);
        scenes.render(ctx);
      }
    });

    // 首次交互解锁音频（浏览器自动播放策略）
    function unlockAudio() {
      audio.unlock();
      audio.setMuted(save.get('muted', false));
      if (!save.get('muted', false)) audio.startBgm();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    }
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    window.addEventListener('error', (e) => {
      console.error('[fatal]', e.error || e.message, e.filename, e.lineno);
      const where = (e.filename || '').split('/').pop();
      showFatal((e.message || '未知错误') + (where ? ' @' + where + ':' + e.lineno : ''));
    });
    window.addEventListener('unhandledrejection', (e) => {
      console.error('[fatal-promise]', e.reason);
      showFatal('异步错误：' + (e.reason && e.reason.message ? e.reason.message : e.reason));
    });

    window.GW_DEBUG = { loop, scenes, deps };
    loop.start();
  }

  window.addEventListener('DOMContentLoaded', () => {
    try {
      main();
    } catch (err) {
      console.error(err);
      showFatal(err && err.message ? err.message : err);
    }
  });
})();


