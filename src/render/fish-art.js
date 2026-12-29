/* 鱼的画法 · 大头大眼小身子（部落冲突式厚描边）
   GW.fishArt.drawFish(ctx, fish, x, y, r, { dir, alpha, silhouette, wag, expr, glow })
   expr: 'idle' 巡游 | 'shock' 被钩住 | 'x' 翻白肚 | 'dead' 认命 | 'happy' 傻乐 */
(function () {
  const GW = window.GW;

  const INK = '#2B1A0E';

  function outline(ctx, lw) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw == null ? 5 : lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function bodyPath(ctx, shape, r) {
    ctx.beginPath();
    if (shape === 'long') {
      ctx.ellipse(0, 0, r * 1.12, r * 0.5, 0, 0, Math.PI * 2);
    } else if (shape === 'round') {
      ctx.ellipse(0, 0, r * 0.96, r * 0.8, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, r * 1.0, r * 0.64, 0, 0, Math.PI * 2);
    }
  }

  function drawFish(ctx, fish, x, y, r, o) {
    const opt = o || {};
    const dir = opt.dir === 1 ? 1 : -1;
    const alpha = opt.alpha == null ? 1 : opt.alpha;
    const expr = opt.expr || 'idle';
    const wag = opt.wag || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.globalAlpha = alpha;

    // 稀有度光晕
    if (opt.glow && !opt.silhouette) {
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.2);
      g.addColorStop(0, 'rgba(255,226,120,0.55)');
      g.addColorStop(1, 'rgba(255,226,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 尾巴
    ctx.save();
    ctx.translate(-r * 1.0, 0);
    ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-r * 0.5, -r * 0.62, -r * 0.78, -r * 0.44);
    ctx.quadraticCurveTo(-r * 0.44, 0, -r * 0.78, r * 0.44);
    ctx.quadraticCurveTo(-r * 0.5, r * 0.62, 0, 0);
    ctx.closePath();
    if (opt.silhouette) {
      ctx.fillStyle = '#20344A';
      ctx.fill();
    } else {
      ctx.fillStyle = fish.accent;
      ctx.fill();
      outline(ctx, 4.5);
    }
    ctx.restore();

    // 背鳍
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.5);
    ctx.quadraticCurveTo(0, -r * 1.02, r * 0.36, -r * 0.42);
    ctx.closePath();
    if (opt.silhouette) {
      ctx.fillStyle = '#20344A';
      ctx.fill();
    } else {
      ctx.fillStyle = fish.accent;
      ctx.fill();
      outline(ctx, 4.5);
    }

    // 腹鳍
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, r * 0.5);
    ctx.quadraticCurveTo(r * 0.05, r * 0.95, r * 0.34, r * 0.4);
    ctx.closePath();
    if (opt.silhouette) {
      ctx.fillStyle = '#20344A';
      ctx.fill();
    } else {
      ctx.fillStyle = fish.accent;
      ctx.fill();
      outline(ctx, 4);
    }

    // 身体
    bodyPath(ctx, fish.shape, r);
    if (opt.silhouette) {
      ctx.fillStyle = '#20344A';
      ctx.fill();
      outline(ctx, 5);
      ctx.restore();
      return;
    }
    const grad = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.7);
    grad.addColorStop(0, fish.accent);
    grad.addColorStop(0.42, fish.color);
    grad.addColorStop(1, fish.color);
    ctx.fillStyle = grad;
    ctx.fill();
    outline(ctx, 5);

    // 肚皮高光
    ctx.save();
    bodyPath(ctx, fish.shape, r);
    ctx.clip();
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-r * 0.12, r * 0.18, r * 0.72, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 花纹
    if (fish.pattern === 'stripe') {
      ctx.strokeStyle = 'rgba(43,26,14,0.35)';
      ctx.lineWidth = r * 0.14;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.3 + i * r * 0.3, -r * 0.42);
        ctx.lineTo(-r * 0.24 + i * r * 0.3, r * 0.42);
        ctx.stroke();
      }
    } else if (fish.pattern === 'spot') {
      ctx.fillStyle = 'rgba(43,26,14,0.28)';
      [[-0.3, -0.1], [0.05, 0.16], [-0.5, 0.2]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px * r, py * r, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 大眼
    const ex = r * 0.46;
    const ey = -r * 0.1;
    const er = r * 0.44;

    if (expr === 'x') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - er * 0.7, ey - er * 0.7);
      ctx.lineTo(ex + er * 0.7, ey + er * 0.7);
      ctx.moveTo(ex + er * 0.7, ey - er * 0.7);
      ctx.lineTo(ex - er * 0.7, ey + er * 0.7);
      ctx.stroke();
    } else if (expr === 'dead') {
      ctx.beginPath();
      ctx.arc(ex, ey, er, Math.PI * 0.15, Math.PI * 0.85);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (expr === 'happy') {
      ctx.beginPath();
      ctx.arc(ex, ey + er * 0.2, er * 0.7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
    } else {
      const scale = expr === 'shock' ? 1.18 : 1;
      ctx.beginPath();
      ctx.arc(ex, ey, er * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      outline(ctx, 5);

      ctx.beginPath();
      ctx.arc(ex + er * 0.2, ey + er * 0.04, er * 0.58, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + er * 0.34, ey - er * 0.26, er * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // 怒眉（被钩住）
      if (expr === 'shock') {
        ctx.beginPath();
        ctx.moveTo(ex - er * 0.85, ey - er * 1.45);
        ctx.lineTo(ex + er * 0.7, ey - er * 1.12);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    // 嘴
    const mx = r * 0.84;
    const my = r * 0.32;
    if (expr === 'shock' || expr === 'happy') {
      ctx.beginPath();
      ctx.ellipse(mx, my, r * 0.2, r * 0.23, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3B111C';
      ctx.fill();
      outline(ctx, 4);
      // 舌头 + 上颚
      ctx.beginPath();
      ctx.ellipse(mx + r * 0.01, my + r * 0.1, r * 0.13, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#E0576C';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(mx - r * 0.13, my - r * 0.2);
      ctx.lineTo(mx + r * 0.13, my - r * 0.2);
      ctx.lineTo(mx + r * 0.09, my - r * 0.06);
      ctx.lineTo(mx - r * 0.09, my - r * 0.06);
      ctx.closePath();
      ctx.fillStyle = '#FFF6EC';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(mx, my - r * 0.05, r * 0.14, Math.PI * 0.1, Math.PI * 0.9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // 胸鳍
    ctx.beginPath();
    ctx.ellipse(r * 0.08, r * 0.24, r * 0.26, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = fish.accent;
    ctx.fill();
    outline(ctx, 4);

    // 传说/史诗闪光
    if (opt.glow) {
      ctx.fillStyle = '#FFF3B0';
      [[-0.8, -0.7], [0.9, -0.6], [0.2, 0.9]].forEach(([sx, sy], i) => {
        const tw = 3 + Math.sin(performance.now() / 220 + i) * 1.6;
        ctx.beginPath();
        ctx.moveTo(sx * r, sy * r - tw);
        ctx.lineTo(sx * r + tw, sy * r);
        ctx.lineTo(sx * r, sy * r + tw);
        ctx.lineTo(sx * r - tw, sy * r);
        ctx.closePath();
        ctx.fill();
      });
    }

    ctx.restore();
  }

  GW.fishArt = { drawFish };
})();
