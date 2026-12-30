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
            if (GW.mascot && GW.mascot.setImages) GW.mascot.setImages(this.deps.assets.images);
            if (GW.fishArt && GW.fishArt.setImages) GW.fishArt.setImages(this.deps.assets.images);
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
      const W = 720;
      const H = 1280;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#8FD8F7');
      grad.addColorStop(0.55, '#C9EEFF');
      grad.addColorStop(1, '#3FC0DB');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const t = this.elapsed;
      for (let i = 0; i < 30; i += 1) {
        const x = ((i * 173) % W + Math.sin(t * 0.4 + i) * 24 + W) % W;
        const y = (i * 197) % 640;
        const a = 0.25 + 0.3 * Math.abs(Math.sin(t * 1.2 + i));
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      GW.draw.banner(ctx, 110, 470, 500, 96, '疯狂的阿柴钓鱼佬', { size: 48 });
      GW.draw.text(ctx, '正在准备鱼竿…', W / 2, 640, { size: 26, align: 'center', color: '#0F5A78', weight: 700, shadow: false });

      const barW = 420;
      const barX = (W - barW) / 2;
      const barY = 690;
      GW.draw.roundRect(ctx, barX - 4, barY - 4, barW + 8, 20, 10);
      ctx.fillStyle = '#2B1A0E';
      ctx.fill();
      GW.draw.roundRect(ctx, barX, barY, barW, 12, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fill();
      GW.draw.roundRect(ctx, barX, barY, Math.max(12, barW * this.progress), 12, 6);
      const bg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      bg.addColorStop(0, '#FFC94D');
      bg.addColorStop(1, '#FF7A3D');
      ctx.fillStyle = bg;
      ctx.fill();

      GW.draw.text(ctx, Math.round(this.progress * 100) + '%', W / 2, barY + 56, {
        size: 22,
        align: 'center',
        color: '#0F5A78',
        weight: 700,
        shadow: false
      });
    }
  }

  GW.BootScene = BootScene;
})();


