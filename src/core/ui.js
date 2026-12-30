/* 《疯狂的阿柴钓鱼佬》UI 套件 · 部落冲突风厚板件
   要点：粗深色描边 + 金色斜面边框 + 糖果色渐变 + 顶部高光，全部矩形大热区（≥96px） */
(function () {
  const GW = window.GW;

  const C = {
    ink: '#3A2412',
    inkDark: '#241608',
    gold: '#FFC94D',
    goldDark: '#C98A1E',
    purpleTop: '#B073F0',
    purpleBottom: '#6E36C8',
    red: '#E8463C',
    cream: '#FFF3D6',
    creamDark: '#F0D9A8',
    blue: '#3FA9E0',
    blueDark: '#1C6E9E',
    green: '#6FC94A'
  };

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

  /** 厚板底座：深色外描边 + 金色斜面 + 渐变色面 */
  function slab(ctx, x, y, w, h, r, o) {
    const opt = o || {};
    // 外描边
    roundRect(ctx, x - 3, y - 3, w + 6, h + 8, r + 3);
    ctx.fillStyle = opt.ink || C.inkDark;
    ctx.fill();
    // 金色斜面
    roundRect(ctx, x - 1, y - 1, w + 2, h + 3, r + 1);
    const rim = ctx.createLinearGradient(0, y - 2, 0, y + h + 4);
    rim.addColorStop(0, opt.rimTop || '#FFE08A');
    rim.addColorStop(1, opt.rimBottom || C.goldDark);
    ctx.fillStyle = rim;
    ctx.fill();
    // 主面
    roundRect(ctx, x + 2, y + 2, w - 4, h - 6, r);
    const g = ctx.createLinearGradient(0, y + 2, 0, y + h - 4);
    g.addColorStop(0, opt.top || C.purpleTop);
    g.addColorStop(1, opt.bottom || C.purpleBottom);
    ctx.fillStyle = g;
    ctx.fill();
    // 顶部高光
    if (opt.gloss !== false) {
      ctx.save();
      ctx.globalAlpha = 0.32;
      roundRect(ctx, x + 8, y + 5, w - 16, h * 0.32, r * 0.55);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
  }

  const draw = {
    C,
    roundRect,
    slab,

    panel(ctx, x, y, w, h, o) {
      const opt = o || {};
      const r = opt.radius == null ? 24 : opt.radius;
      roundRect(ctx, x - 3, y - 2, w + 6, h + 8, r + 3);
      ctx.fillStyle = opt.ink || C.inkDark;
      ctx.fill();
      roundRect(ctx, x, y, w, h, r);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, opt.top || C.cream);
      g.addColorStop(1, opt.bottom || C.creamDark);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      roundRect(ctx, x + 5, y + 5, w - 10, h - 12, Math.max(4, r - 5));
      ctx.stroke();
      ctx.globalAlpha = 1;
    },

    banner(ctx, x, y, w, h, label, o) {
      const opt = o || {};
      slab(ctx, x, y, w, h, h / 2, {
        top: opt.top || '#FFD766',
        bottom: opt.bottom || '#F0A32A',
        rimTop: '#FFF0B8',
        rimBottom: '#B06F10'
      });
      draw.text(ctx, label, x + w / 2, y + h / 2 + 2, {
        size: opt.size || Math.round(h * 0.46),
        align: 'center',
        baseline: 'middle',
        color: opt.color || '#5A2E08',
        weight: 900
      });
    },

    chip(ctx, x, y, w, h, text, o) {
      const opt = o || {};
      slab(ctx, x, y, w, h, h / 2, {
        top: opt.top || 'rgba(58,150,206,0.95)',
        bottom: opt.bottom || 'rgba(20,86,130,0.95)',
        rimTop: opt.rimTop || '#BFE9FF',
        rimBottom: opt.rimBottom || '#2A6E96',
        gloss: false
      });
      draw.text(ctx, text, x + w / 2, y + h / 2 + 1, {
        size: opt.size || Math.round(h * 0.5),
        align: 'center',
        baseline: 'middle',
        color: '#ffffff',
        weight: 800,
        outline: 'rgba(12,44,66,0.55)',
        outlineWidth: 4
      });
    },

    text(ctx, str, x, y, o) {
      const opt = o || {};
      ctx.save();
      ctx.font = `${opt.weight || 700} ${opt.size || 24}px ${opt.family || '"PingFang SC","Microsoft YaHei",system-ui,sans-serif'}`;
      ctx.textAlign = opt.align || 'left';
      ctx.textBaseline = opt.baseline || 'alphabetic';
      if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
      if (opt.outline) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = opt.outlineWidth || 6;
        ctx.strokeStyle = opt.outline;
        ctx.strokeText(str, x, y);
      } else if (opt.shadow !== false) {
        ctx.shadowColor = opt.shadowColor || 'rgba(24,10,4,0.45)';
        ctx.shadowBlur = opt.shadowBlur == null ? 6 : opt.shadowBlur;
        ctx.shadowOffsetY = opt.shadowOffsetY == null ? 3 : opt.shadowOffsetY;
      }
      ctx.fillStyle = opt.color || '#FFF6E4';
      ctx.fillText(str, x, y);
      ctx.restore();
    },

    /** 双环按钮：内环收线进度，外环张力 */
    rings(ctx, cx, cy, radius, progress, tension, o) {
      const opt = o || {};
      // 槽
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(30,12,52,0.5)';
      ctx.lineWidth = opt.thick || 16;
      ctx.stroke();

      // 张力外环（红）
      const hot = tension >= 88;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (tension / 100));
      ctx.strokeStyle = hot ? (Math.sin(performance.now() / 90) > 0 ? '#FF5A46' : '#FFB03A') : '#FF7A5C';
      ctx.lineWidth = (opt.thick || 16) + 4;
      ctx.stroke();

      // 进度内环（金）
      const r2 = radius - (opt.thick || 16) - 12;
      ctx.beginPath();
      ctx.arc(cx, cy, r2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (progress / 100));
      const g = ctx.createLinearGradient(cx - r2, cy - r2, cx + r2, cy + r2);
      g.addColorStop(0, '#FFE894');
      g.addColorStop(1, '#FFAE22');
      ctx.strokeStyle = g;
      ctx.lineWidth = 14;
      ctx.stroke();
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
        sub: spec.sub || '',
        onClick: spec.onClick || function () {},
        variant: spec.variant || 'primary',
        disabled: !!spec.disabled,
        radius: spec.radius,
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
        if (b.variant === 'none') continue;
        const age = b.pressedAt > 0 ? (now - b.pressedAt) / 1000 : 99;
        const press = Math.max(0, 1 - age * 7);
        const scale = 1 - press * 0.03;

        ctx.save();
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -cy);

        const r = b.radius == null ? Math.min(30, b.h / 2.2) : b.radius;

        if (b.variant === 'primary') {
          slab(ctx, b.x, b.y, b.w, b.h, r, {
            top: b.disabled ? '#9C8FB0' : C.purpleTop,
            bottom: b.disabled ? '#6E6480' : C.purpleBottom,
            rimTop: b.disabled ? '#D8D2E2' : '#FFE28A',
            rimBottom: b.disabled ? '#8A8098' : C.goldDark
          });
        } else if (b.variant === 'gold') {
          slab(ctx, b.x, b.y, b.w, b.h, r, {
            top: '#FFDF74',
            bottom: '#EF9C22',
            rimTop: '#FFF2C0',
            rimBottom: '#B06F10'
          });
        } else {
          slab(ctx, b.x, b.y, b.w, b.h, r, {
            top: 'rgba(72,160,214,0.95)',
            bottom: 'rgba(26,96,140,0.95)',
            rimTop: '#CBEDFF',
            rimBottom: '#2A6E96'
          });
        }

        const color = b.disabled
          ? 'rgba(255,255,255,0.55)'
          : b.variant === 'gold'
            ? '#5A2E08'
            : '#ffffff';
        draw.text(ctx, b.label, cx, b.sub ? cy - 10 : cy + 2, {
          size: Math.round(b.h * (b.sub ? 0.34 : 0.36)),
          align: 'center',
          baseline: 'middle',
          color,
          weight: 900,
          outline: b.disabled ? null : b.variant === 'gold' ? 'rgba(255,240,190,0.7)' : 'rgba(40,14,70,0.55)',
          outlineWidth: 6
        });
        if (b.sub) {
          draw.text(ctx, b.sub, cx, cy + Math.round(b.h * 0.26), {
            size: Math.round(b.h * 0.2),
            align: 'center',
            baseline: 'middle',
            color: b.variant === 'gold' ? '#7A4410' : 'rgba(255,255,255,0.85)',
            weight: 700
          });
        }
        ctx.restore();
      }
    }
  }

  GW.UILayer = UILayer;
  GW.draw = draw;
})();
