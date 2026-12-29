/* 轻量 Canvas UI 套件：按钮 / 面板 / 文本，所有热区按逻辑坐标计算，移动端不小于 44px */
(function () {
  const GW = window.GW;

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  const draw = {
    roundRect,
    panel(ctx, x, y, w, h, opts) {
      const o = opts || {};
      const r = o.radius == null ? 24 : o.radius;
      roundRect(ctx, x, y, w, h, r);
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, o.top || 'rgba(22,30,54,0.94)');
      grad.addColorStop(1, o.bottom || 'rgba(12,17,34,0.94)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = o.border || 'rgba(120,160,255,0.28)';
      ctx.stroke();
    },
    text(ctx, str, x, y, opts) {
      const o = opts || {};
      ctx.save();
      ctx.font = `${o.weight || 600} ${o.size || 24}px ${o.family || '"PingFang SC","Microsoft YaHei",system-ui,sans-serif'}`;
      ctx.fillStyle = o.color || '#e9eeff';
      ctx.textAlign = o.align || 'left';
      ctx.textBaseline = o.baseline || 'alphabetic';
      if (o.alpha != null) ctx.globalAlpha = o.alpha;
      if (o.shadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 3;
      }
      ctx.fillText(str, x, y);
      ctx.restore();
    }
  };

  class UILayer {
    constructor() {
      this.widgets = [];
    }

    begin() {
      this.widgets.length = 0;
    }

    button(spec) {
      const b = {
        x: spec.x,
        y: spec.y,
        w: spec.w,
        h: spec.h,
        label: spec.label || '',
        icon: spec.icon || '',
        onClick: spec.onClick || function () {},
        variant: spec.variant || 'primary',
        disabled: !!spec.disabled,
        pressedAt: -1
      };
      this.widgets.push(b);
      return b;
    }

    hit(b, input) {
      return (
        input.pointer.x >= b.x &&
        input.pointer.x <= b.x + b.w &&
        input.pointer.y >= b.y &&
        input.pointer.y <= b.y + b.h
      );
    }

    /** 返回 true 表示指针已被 UI 吃掉，场景不再处理 */
    handle(input, audio) {
      let consumed = false;
      for (const b of this.widgets) {
        const inside = this.hit(b, input);
        if (inside && input.pointer.down) consumed = true;
        if (inside && !b.disabled && input.pointer.pressed) {
          b.pressedAt = performance.now();
          if (audio) audio.playSfx('click');
          b.onClick();
          consumed = true;
        }
      }
      return consumed;
    }

    draw(ctx) {
      const now = performance.now();
      for (const b of this.widgets) {
        const age = b.pressedAt > 0 ? (now - b.pressedAt) / 1000 : 99;
        const press = Math.max(0, 1 - age * 6);
        const scale = 1 - press * 0.04;
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -cy);

        const x = b.x;
        const y = b.y;
        if (b.variant === 'primary') {
          const grad = ctx.createLinearGradient(x, y, x, y + b.h);
          grad.addColorStop(0, b.disabled ? '#2b3350' : '#4b7bff');
          grad.addColorStop(1, b.disabled ? '#20263d' : '#2f55e0');
          roundRect(ctx, x, y, b.w, b.h, 18);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = b.disabled ? 'rgba(255,255,255,0.08)' : 'rgba(180,205,255,0.65)';
          ctx.stroke();
        } else {
          roundRect(ctx, x, y, b.w, b.h, 18);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(140,170,240,0.35)';
          ctx.stroke();
        }

        const color = b.disabled ? 'rgba(230,236,255,0.35)' : '#f4f7ff';
        draw.text(ctx, (b.icon ? b.icon + ' ' : '') + b.label, cx, cy + 1, {
          size: Math.round(b.h * 0.38),
          align: 'center',
          baseline: 'middle',
          color,
          weight: 700
        });
        ctx.restore();
      }
    }
  }

  GW.UILayer = UILayer;
  GW.draw = draw;
})();
