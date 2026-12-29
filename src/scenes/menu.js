/* 主菜单：标题、最高分、开始游戏、声音开关、清记录 */
(function () {
  const GW = window.GW;

  class MenuScene {
    enter() {
      this.t = 0;
      this.stars = Array.from({ length: 60 }, () => ({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        r: 0.6 + Math.random() * 1.8,
        s: 0.4 + Math.random() * 1.2
      }));
    }

    update(dt, input) {
      this.t += dt;
      const { ui, audio, save, scenes } = this.deps;

      if (input.wasPressed('Space') || input.wasPressed('Enter')) {
        audio.playSfx('start');
        scenes.switchTo('play');
        return;
      }

      ui.begin();
      ui.button({
        x: 490,
        y: 404,
        w: 300,
        h: 76,
        label: '开始游戏',
        variant: 'primary',
        onClick: () => {
          audio.playSfx('start');
          scenes.switchTo('play');
        }
      });
      ui.button({
        x: 490,
        y: 500,
        w: 142,
        h: 54,
        label: save.get('muted') ? '声音 关' : '声音 开',
        variant: 'ghost',
        onClick: () => {
          const next = !save.get('muted');
          save.set('muted', next);
          audio.setMuted(next);
        }
      });
      ui.button({
        x: 648,
        y: 500,
        w: 142,
        h: 54,
        label: '清记录',
        variant: 'ghost',
        onClick: () => {
          save.reset();
          audio.setMuted(false);
        }
      });

      ui.handle(input, audio);
    }

    render(ctx) {
      const W = 1280;
      const H = 720;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0b1330');
      grad.addColorStop(0.55, '#0a1024');
      grad.addColorStop(1, '#05070f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      for (const s of this.stars) {
        const y = (s.y + this.t * s.s * 8) % H;
        ctx.fillStyle = 'rgba(160,195,255,0.5)';
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 中央光晕
      const glow = ctx.createRadialGradient(W / 2, 300, 40, W / 2, 300, 420);
      glow.addColorStop(0, 'rgba(70,120,255,0.18)');
      glow.addColorStop(1, 'rgba(70,120,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      const bob = Math.sin(this.t * 1.4) * 6;
      const logo = this.deps.assets.img('logo');
      const cx = W / 2;
      const cy = 232 + bob;
      if (logo) {
        const size = 132;
        ctx.drawImage(logo, cx - size / 2, cy - size / 2 - 46, size, size);
      }

      GW.draw.text(ctx, '游戏工作台', cx, cy + 106, { size: 62, align: 'center', weight: 800, shadow: true });
      GW.draw.text(ctx, '框架自检 · 接住灵感方块', cx, cy + 148, {
        size: 22,
        align: 'center',
        color: 'rgba(190,210,255,0.72)'
      });

      const best = this.deps.save.get('bestScore', 0);
      GW.draw.panel(ctx, cx - 170, 330, 340, 44, { radius: 22, top: 'rgba(255,255,255,0.07)', bottom: 'rgba(255,255,255,0.03)' });
      GW.draw.text(ctx, '最高分  ' + GW.util.formatScore(best), cx, 357, {
        size: 20,
        align: 'center',
        color: 'rgba(220,232,255,0.9)'
      });

      this.deps.ui.draw(ctx);

      GW.draw.text(ctx, '四模块在线：基础程序 · 美术资源 · UI 界面 · 游戏音乐', cx, 664, {
        size: 16,
        align: 'center',
        color: 'rgba(150,175,235,0.6)'
      });
      GW.draw.text(ctx, '← → / A D 移动 · 空格开始 · 触屏拖动摇杆', cx, 690, {
        size: 14,
        align: 'center',
        color: 'rgba(130,155,215,0.5)'
      });
    }
  }

  GW.MenuScene = MenuScene;
})();
