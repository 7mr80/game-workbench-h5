/* 启动场景：加载资源清单并显示进度，完成后进入主菜单 */
(function () {
  const GW = window.GW;

  class BootScene {
    enter() {
      this.progress = 0;
      this.started = false;
      this.elapsed = 0;
      this.failed = 0;
    }

    update(dt) {
      this.elapsed += dt;
      if (!this.started) {
        this.started = true;
        this.deps.assets
          .loadAll(GW.MANIFEST, (p, item, ok) => {
            this.progress = p;
            if (!ok) this.failed += 1;
          })
          .then((res) => {
            this.progress = 1;
            this.failed = res.failed;
            this.readyAt = this.elapsed;
          });
      }
      if (this.progress >= 1 && this.elapsed - (this.readyAt || 0) > 0.45) {
        this.deps.scenes.switchTo('menu');
      }
    }

    render(ctx) {
      const W = 1280;
      const H = 720;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0a1024');
      grad.addColorStop(1, '#05070f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const t = this.elapsed;
      for (let i = 0; i < 40; i += 1) {
        const x = ((i * 173) % W + Math.sin(t * 0.4 + i) * 24 + W) % W;
        const y = (i * 97) % H;
        const a = 0.12 + 0.18 * Math.abs(Math.sin(t * 1.2 + i));
        ctx.fillStyle = `rgba(140,180,255,${a})`;
        ctx.fillRect(x, y, 2, 2);
      }

      GW.draw.text(ctx, '游戏工作台', W / 2, H / 2 - 60, { size: 58, align: 'center', weight: 800, shadow: true });
      GW.draw.text(ctx, '正在加载资源…', W / 2, H / 2 + 6, { size: 22, align: 'center', color: 'rgba(200,215,255,0.7)' });

      const barW = 460;
      const barX = (W - barW) / 2;
      const barY = H / 2 + 44;
      GW.draw.roundRect(ctx, barX, barY, barW, 12, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      GW.draw.roundRect(ctx, barX, barY, Math.max(12, barW * this.progress), 12, 6);
      const bg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      bg.addColorStop(0, '#4b7bff');
      bg.addColorStop(1, '#8ad7ff');
      ctx.fillStyle = bg;
      ctx.fill();

      GW.draw.text(ctx, Math.round(this.progress * 100) + '%', W / 2, barY + 44, {
        size: 18,
        align: 'center',
        color: 'rgba(180,200,255,0.6)'
      });
    }
  }

  GW.BootScene = BootScene;
})();
