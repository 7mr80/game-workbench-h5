/* 阿柴：3D 黏土立绘精灵（6 表情）
   资源缺失时退化为简笔圆身，保证不白屏。
   用法：GW.mascot.drawMascot(ctx, { x, y, s, expr, bob, lean, flip, sweat }) */
(function () {
  const GW = window.GW;

  const SPRITE_H = 380; // s = 1 时角色高度（逻辑像素）
  const FALLBACK = {
    body: '#F4B45C',
    belly: '#FFF1DB',
    hat: '#7B5BC4',
    pants: '#8B5A38'
  };

  const mascot = {
    images: {},
    setImages(map) {
      this.images = map || {};
    },
    has(expr) {
      return !!this.images['char-' + expr];
    },
    drawMascot(ctx, opts) {
      const o = opts || {};
      const s = o.s === undefined ? 1 : o.s;
      const h = SPRITE_H * s;
      const expr = o.expr || 'sneaky';
      const img = this.images['char-' + expr] || this.images['char-sneaky'];

      ctx.save();
      ctx.translate(o.x || 0, (o.y || 0) + (o.bob || 0));

      // 脚下投影
      ctx.beginPath();
      ctx.ellipse(0, -2, h * 0.3, Math.max(3, h * 0.055), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(24,34,26,0.2)';
      ctx.fill();

      if (o.lean) ctx.rotate(o.lean);
      if (o.flip) ctx.scale(-1, 1);

      if (img) {
        const w = (h * img.width) / img.height;
        ctx.drawImage(img, -w / 2, -h, w, h);
      } else {
        // 兜底：圆身 + 帽子
        ctx.fillStyle = FALLBACK.body;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.32, h * 0.26, h * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = FALLBACK.belly;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.26, h * 0.16, h * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = FALLBACK.hat;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.62, h * 0.3, h * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  };

  GW.mascot = mascot;
})();

