/* 阿柴 · 大头 Q 版疯狂钓鱼佬
   部落冲突式：粗深色描边 + 糖果色渐变 + 顶部高光；表情夸张到变形
   GW.mascot.drawMascot(ctx, { x, y, s, expr, bob, lean, flip, hatOff, sweat }) */
(function () {
  const GW = window.GW;

  const INK = '#2B1A0E';
  const FUR = '#F5A93B';
  const FUR_DARK = '#D97C1E';
  const FUR_LIGHT = '#FFD37A';
  const BELLY = '#FFF4DC';
  const HAT = '#7B4FD0';
  const HAT_DARK = '#57349E';

  function ellipse(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  }

  function fillStroke(ctx, fill, lw) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw || 5;
    ctx.stroke();
  }

  function eyes(ctx, hx, hy, expr) {
    const lx = hx - 26;
    const rx = hx + 26;
    const ey = hy - 4;

    if (expr === 'joy') {
      // 星星眼
      [lx, rx].forEach((ex) => {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const r = i % 2 === 0 ? 17 : 8;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        fillStroke(ctx, '#FFE05A', 4);
        ctx.restore();
      });
      return;
    }

    if (expr === 'shock') {
      // 眼珠暴出
      [lx, rx].forEach((ex) => {
        ellipse(ctx, ex, ey - 2, 24, 26);
        fillStroke(ctx, '#ffffff', 5);
        ctx.beginPath();
        ctx.arc(ex + 2, ey, 7, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + 5, ey - 3, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      });
      return;
    }

    if (expr === 'grit') {
      // 咬牙：眼白挤压 + 怒眉
      [lx, rx].forEach((ex, i) => {
        ellipse(ctx, ex, ey + 2, 17, 13);
        fillStroke(ctx, '#ffffff', 4);
        ctx.beginPath();
        ctx.arc(ex + (i === 0 ? 3 : -3), ey + 2, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(ex - 18, ey - 16);
        ctx.lineTo(ex + 18, ey - 6 + (i === 0 ? 0 : 12) - (i === 0 ? 12 : 0));
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.stroke();
      });
      return;
    }

    if (expr === 'sneaky') {
      [lx, rx].forEach((ex, i) => {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey + 1, 16, 11, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.beginPath();
        ctx.arc(ex, ey + 1, 11, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
        // 半眯眼：上半遮住
        ctx.fillStyle = FUR_LIGHT;
        ctx.fillRect(ex - 18, ey - 14, 36, 12);
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(ex - 17, ey - 12);
        ctx.quadraticCurveTo(ex, ey - 18 - (i === 0 ? 0 : 3), ex + 17, ey - 12);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.stroke();
      });
      return;
    }

    if (expr === 'hold') {
      // 屏息：斗鸡眼
      [lx, rx].forEach((ex) => {
        ellipse(ctx, ex, ey, 13, 14);
        fillStroke(ctx, '#ffffff', 4);
        ctx.beginPath();
        ctx.arc(ex + (ex < hx ? 5 : -5), ey, 6, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
      });
      return;
    }

    if (expr === 'cry') {
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 15, ey);
        ctx.quadraticCurveTo(ex, ey + 14, ex + 15, ey);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.stroke();
      });
      return;
    }

    // idle / 默认：圆眼 + 高光
    [lx, rx].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, ey, 13, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 4, ey - 5, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - 4, ey + 5, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();
    });
  }

  function mouth(ctx, hx, hy, expr) {
    const my = hy + 30;
    ctx.lineCap = 'round';

    if (expr === 'shock') {
      ellipse(ctx, hx, my + 2, 20, 24);
      fillStroke(ctx, '#8B2A3C', 5);
      ellipse(ctx, hx, my + 14, 12, 8);
      ctx.fillStyle = '#E86A82';
      ctx.fill();
      return;
    }
    if (expr === 'grit') {
      // 咬紧牙关：暗色口腔 + 一排白牙
      GW.draw.roundRect(ctx, hx - 26, my - 10, 52, 26, 12);
      fillStroke(ctx, '#7A2E2E', 5);
      ctx.save();
      GW.draw.roundRect(ctx, hx - 26, my - 10, 52, 26, 12);
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(hx - 26, my - 10, 52, 11);
      ctx.fillStyle = '#F4E6D2';
      ctx.fillRect(hx - 26, my + 1, 52, 9);
      ctx.strokeStyle = 'rgba(43,26,14,0.5)';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(hx + i * 13, my - 10);
        ctx.lineTo(hx + i * 13, my + 16);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (expr === 'joy') {
      // 张嘴大笑
      ctx.beginPath();
      ctx.moveTo(hx - 26, my - 6);
      ctx.quadraticCurveTo(hx, my + 30, hx + 26, my - 6);
      ctx.closePath();
      fillStroke(ctx, '#8B2A3C', 5);
      ctx.beginPath();
      ctx.moveTo(hx - 20, my + 8);
      ctx.quadraticCurveTo(hx, my + 18, hx + 20, my + 8);
      ctx.fillStyle = '#E86A82';
      ctx.fill();
      return;
    }
    if (expr === 'sneaky') {
      ctx.beginPath();
      ctx.moveTo(hx - 18, my - 2);
      ctx.quadraticCurveTo(hx + 4, my + 12, hx + 20, my - 6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
      // 吐半边舌头
      ellipse(ctx, hx + 12, my + 10, 8, 7);
      fillStroke(ctx, '#F2748C', 4);
      return;
    }
    if (expr === 'hold') {
      // 鼓腮 + 抿嘴
      ellipse(ctx, hx - 44, hy + 18, 20, 18);
      fillStroke(ctx, FUR_LIGHT, 4);
      ellipse(ctx, hx + 44, hy + 18, 20, 18);
      fillStroke(ctx, FUR_LIGHT, 4);
      ctx.beginPath();
      ctx.moveTo(hx - 10, my);
      ctx.quadraticCurveTo(hx, my + 6, hx + 10, my);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();
      return;
    }
    if (expr === 'cry') {
      ctx.beginPath();
      ctx.moveTo(hx - 18, my + 4);
      ctx.quadraticCurveTo(hx - 8, my - 6, hx, my + 4);
      ctx.quadraticCurveTo(hx + 8, my + 12, hx + 18, my + 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();
      return;
    }
    // 默认微笑 + 舌头
    ctx.beginPath();
    ctx.moveTo(hx - 16, my - 4);
    ctx.quadraticCurveTo(hx, my + 12, hx + 16, my - 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ellipse(ctx, hx, my + 8, 9, 7);
    fillStroke(ctx, '#F2748C', 4);
  }

  function drawMascot(ctx, o) {
    const s = o.s == null ? 1 : o.s;
    const expr = o.expr || 'idle';
    const bob = o.bob || 0;

    ctx.save();
    ctx.translate(o.x, o.y + bob);
    if (o.flip) ctx.scale(-s, s);
    else ctx.scale(s, s);
    if (o.lean) ctx.rotate(o.lean);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 地面阴影
    ctx.globalAlpha = 0.32;
    ellipse(ctx, 0, 2, 62, 14);
    ctx.fillStyle = '#1B3F2A';
    ctx.fill();
    ctx.globalAlpha = 1;

    // 脚
    [[-22, -4], [22, -4]].forEach(([fx, fy]) => {
      ellipse(ctx, fx, fy, 17, 11);
      fillStroke(ctx, FUR_DARK, 5);
    });

    // 身体（小身子）
    ellipse(ctx, 0, -66, 42, 44);
    const bodyGrad = ctx.createLinearGradient(-40, -108, 40, -22);
    bodyGrad.addColorStop(0, FUR_LIGHT);
    bodyGrad.addColorStop(1, FUR_DARK);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();

    // 肚皮
    ellipse(ctx, 0, -62, 26, 32);
    ctx.fillStyle = BELLY;
    ctx.fill();

    // 手臂
    const armUp = expr === 'joy' || expr === 'grit';
    [[-44, -76, -0.5], [44, -76, 0.5]].forEach(([ax, ay, rot]) => {
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(armUp ? rot * 2.4 : rot);
      ellipse(ctx, 0, 0, 13, 22);
      fillStroke(ctx, FUR, 5);
      ctx.restore();
    });

    // 头（大头）
    const hy = -160;
    ellipse(ctx, 0, hy, 66, 60);
    const headGrad = ctx.createLinearGradient(-56, hy - 56, 50, hy + 50);
    headGrad.addColorStop(0, FUR_LIGHT);
    headGrad.addColorStop(1, FUR);
    ctx.fillStyle = headGrad;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.stroke();

    // 耳朵
    const earsDown = expr === 'cry';
    [[-52, -34], [52, -34]].forEach(([ex, ey], i) => {
      ctx.save();
      ctx.translate(ex, hy + ey);
      ctx.rotate(earsDown ? (i === 0 ? -0.9 : 0.9) : i === 0 ? -0.5 : 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, -30, 4, -34);
      ctx.quadraticCurveTo(16, -30, 14, 6);
      ctx.closePath();
      fillStroke(ctx, FUR_DARK, 5);
      ctx.restore();
    });

    // 吻部
    ellipse(ctx, 0, hy + 26, 34, 23);
    ctx.fillStyle = '#FFF8E8';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 鼻子
    ellipse(ctx, 0, hy + 14, 11, 8);
    ctx.fillStyle = INK;
    ctx.fill();

    eyes(ctx, 0, hy, expr);
    mouth(ctx, 0, hy, expr);

    // 腮红
    if (expr !== 'grit') {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#FF8FA8';
      [[-44, 26], [44, 26]].forEach(([bx, by]) => {
        ellipse(ctx, bx, hy + by, 12, 8);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    // 汗
    if (expr === 'grit' || expr === 'shock' || o.sweat) {
      ctx.fillStyle = '#7FD4FF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      [[-58, -14], [60, -2], [46, -28]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx, hy + sy - 12);
        ctx.quadraticCurveTo(sx + 9, hy + sy + 2, sx, hy + sy + 8);
        ctx.quadraticCurveTo(sx - 9, hy + sy + 2, sx, hy + sy - 12);
        ctx.fill();
        ctx.stroke();
      });
    }

    // 青筋
    if (expr === 'grit') {
      ctx.strokeStyle = '#E8463C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-24, hy - 34);
      ctx.lineTo(-16, hy - 44);
      ctx.moveTo(-16, hy - 34);
      ctx.lineTo(-8, hy - 44);
      ctx.stroke();
    }

    // 渔夫帽
    if (!o.hatOff) {
      const hatY = hy - 44;
      ellipse(ctx, 0, hatY, 72, 17);
      fillStroke(ctx, HAT, 6);
      ctx.beginPath();
      ctx.moveTo(-46, hatY - 4);
      ctx.quadraticCurveTo(-40, hatY - 56, 0, hatY - 56);
      ctx.quadraticCurveTo(40, hatY - 56, 46, hatY - 4);
      ctx.closePath();
      fillStroke(ctx, HAT_DARK, 6);
      ctx.beginPath();
      ctx.moveTo(-44, hatY - 16);
      ctx.lineTo(44, hatY - 16);
      ctx.strokeStyle = '#FFC94D';
      ctx.lineWidth = 8;
      ctx.stroke();
      // 小音符装饰
      ctx.beginPath();
      ctx.arc(0, hatY - 34, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#FFE08A';
      ctx.fill();
    }

    ctx.restore();
  }

  GW.mascot = { drawMascot };
})();
