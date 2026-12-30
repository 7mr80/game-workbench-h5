/* 阿柴 v2：分层骨骼渲染器
   ─ 把立绘按解剖带切成「腿 / 躯干 / 头」三层，各自绕底部锚点旋转缩放
   ─ 支持挤压拉伸、俯身、头部滞后、呼吸、整体倾斜
   ─ 三层先合成到离屏画布，再统一叠方向光与边缘暗色，最后贴回主画布
   用法：GW.mascot.drawMascot(ctx, { x, y, s, expr, pose: {
     bob, lean, bend, headTilt, squashX, squashY, breathe, sway
   }})
   兼容旧参数 bob / lean。 */
(function () {
  const GW = window.GW;

  const SPRITE_H = 380; // s = 1 时角色高度（逻辑像素）

  // 解剖带：相对立绘高度，带上沿带轻微重叠，避免旋转时露出缝隙
  const BANDS = [
    { id: 'legs', y0: 0.56, y1: 1.0, pivotY: 1.0, bend: 0 },
    { id: 'torso', y0: 0.28, y1: 0.68, pivotY: 0.68, bend: 0.55 },
    { id: 'head', y0: 0.0, y1: 0.36, pivotY: 0.36, bend: 1.0 }
  ];

  const FALLBACK = {
    body: '#F4B45C',
    belly: '#FFF1DB',
    hat: '#7B5BC4',
    pants: '#8B5A38',
    dark: '#5A3418'
  };

  // 分层骨骼：T = 角色总高，所有尺寸以 T 的比例定义，方便整体缩放
  const T = 380;
  const RIG = {
    body: { w: 0.523, h: 0.62, ax: 0.5, ay: 1.0, px: 0, py: 0 },          // 脚底为原点
    head: { w: 0.46, h: 0.46, ax: 0.5, ay: 1.0, px: 0.012, py: 0.541 },    // 脖子压在躯干顶
    tail: { w: 0.30, h: 0.30, ax: 0.66, ay: 0.80, px: -0.10, py: 0.42 },   // 挂在左后腰
    arm: { w: 0.46, h: 0.46, ax: 0.46, ay: 0.10, px: 0.14, py: 0.58 }      // 肩膀在躯干右上
  };

  // 表情 → 头部素材；没有对应头的表情回退到整张立绘
  const HEAD_OF = {
    sneaky: 'head-sneaky',
    grit: 'head-grit',
    shock: 'head-shock',
    hold: 'head-hold',
    joy: 'head-joy',
    cry: 'head-cry'
  };

  let off = null; // 离屏合成画布
  let offCtx = null;
  const OFF_SCALE = 2;

  function ensureOff(w, h) {
    const ow = Math.max(4, Math.ceil(w * OFF_SCALE));
    const oh = Math.max(4, Math.ceil(h * OFF_SCALE));
    if (!off) {
      off = document.createElement('canvas');
      offCtx = off.getContext('2d');
    }
    if (off.width !== ow || off.height !== oh) {
      off.width = ow;
      off.height = oh;
    }
    offCtx.setTransform(1, 0, 0, 1, 0, 0);
    offCtx.clearRect(0, 0, ow, oh);
    return offCtx;
  }

  const mascot = {
    images: {},
    setImages(map) {
      this.images = map || {};
    },
    has(expr) {
      return !!this.images['char-' + expr];
    },

    /** 分层素材是否齐备（头 + 身体 + 手 + 尾） */
    hasRig(expr) {
      return !!(
        this.images[HEAD_OF[expr]] &&
        this.images['char-body'] &&
        this.images['char-arm'] &&
        this.images['char-tail']
      );
    },

    /** 画一个部件：以 (px,py) 为关节，绕关节旋转，锚点比例由 ax/ay 决定 */
    part(ctx, img, cfg, H, rot) {
      const w = cfg.w * H;
      const h = cfg.h * H;
      ctx.save();
      ctx.translate(cfg.px * H, -cfg.py * H);
      if (rot) ctx.rotate(rot);
      ctx.drawImage(img, -cfg.ax * w, -cfg.ay * h, w, h);
      ctx.restore();
    },

    /** 分层骨骼合成：尾 → 身体 → 前臂 → 头 */
    drawRig(ctx, x, y, s, pose, expr, o) {
      const H = T * s;
      ctx.save();
      ctx.translate(x, y + (pose.bob || 0));
      ctx.rotate(pose.lean || 0);
      ctx.scale((o.flip ? -1 : 1) * (pose.squashX || 1), pose.squashY || 1);

      this.part(ctx, this.images['char-tail'], RIG.tail, H, pose.tailWag || 0);
      this.part(ctx, this.images['char-body'], RIG.body, H, (pose.sway || 0) * 0.5);
      this.part(ctx, this.images['char-arm'], RIG.arm, H, pose.armSwing || 0);
      this.part(ctx, this.images[HEAD_OF[expr]], RIG.head, H, pose.headTilt || 0);

      ctx.restore();
    },

    /** 由状态名推导一组姿态参数，场景只需要传状态与时间 */
    poseFor(state, t, opts) {
      const o = opts || {};
      const k = o.tension || 0;
      const p = { bob: 0, lean: 0, bend: 0, headTilt: 0, squashX: 1, squashY: 1, breathe: 0, sway: 0, tailWag: 0, armSwing: 0 };
      const idle = Math.sin(t * 2.0);
      switch (state) {
        case 'fight':
          p.lean = -0.05 + Math.sin(t * 9) * 0.008;
          p.bend = -0.016 + Math.sin(t * 9 + 0.6) * 0.008;
          p.headTilt = -0.012 + Math.sin(t * 9 + 1.1) * 0.010;
          p.breathe = 0.012;
          p.bob = Math.sin(t * 9) * 2.5;
          p.squashX = 1 + k / 900;
          p.squashY = 1 - k / 1400;
          p.tailWag = Math.sin(t * 7) * 0.16;
          p.armSwing = Math.sin(t * 9) * 0.10 - 0.04;
          break;
        case 'bite':
          p.bob = -10 + Math.sin(t * 26) * 3;
          p.squashX = 1.05;
          p.squashY = 0.95;
          p.headTilt = -0.035;
          p.bend = 0.02;
          p.tailWag = Math.sin(t * 20) * 0.10;
          p.armSwing = -0.16;
          break;
        case 'win':
          p.bob = -Math.abs(Math.sin(t * 5)) * 16;
          p.squashX = 1 - Math.abs(Math.sin(t * 5)) * 0.04;
          p.squashY = 1 + Math.abs(Math.sin(t * 5)) * 0.05;
          p.headTilt = Math.sin(t * 5) * 0.02;
          p.tailWag = Math.sin(t * 8) * 0.20;
          p.armSwing = Math.sin(t * 8) * 0.14;
          break;
        case 'lose':
          p.lean = 0.04;
          p.bend = 0.035;
          p.headTilt = 0.045;
          p.squashY = 0.97;
          p.bob = Math.sin(t * 3) * 2;
          p.tailWag = Math.sin(t * 2) * 0.03;
          p.armSwing = 0.05;
          break;
        case 'aim':
        case 'wait':
        default:
          p.bob = idle * 3;
          p.breathe = 0.012;
          p.headTilt = Math.sin(t * 1.3) * 0.008;
          p.bend = idle * 0.006;
          p.sway = Math.sin(t * 1.7) * 0.008;
          p.tailWag = Math.sin(t * 2.6) * 0.10;
          p.armSwing = Math.sin(t * 2.0) * 0.02;
          break;
      }
      if (o.extra) Object.assign(p, o.extra);
      return p;
    },

    drawMascot(ctx, opts) {
      const o = opts || {};
      const s = o.s === undefined ? 1 : o.s;
      const h = SPRITE_H * s;
      const expr = o.expr || 'sneaky';
      const img = this.images['char-' + expr] || this.images['char-sneaky'];
      const pose = o.pose || {
        bob: o.bob || 0, lean: o.lean || 0, bend: 0, headTilt: 0,
        squashX: 1, squashY: 1, breathe: 0, sway: 0
      };

      const x = o.x || 0;
      const y = o.y || 0;

      // ── 影子三件套（跟随高度变化）─────────────────────────
      const lift = Math.max(0, -pose.bob) / 20; // 0 落地，1 起跳最高
      if (o.shadow !== false) this.drawShadow(ctx, x, y, s, lift);

      if (!img && !this.hasRig(expr)) {
        this.drawFallback(ctx, x, y + pose.bob, s, pose);
        return;
      }

      // 有分层素材就走骨骼合成，没有才退回单图
      if (this.hasRig(expr)) {
        this.drawRig(ctx, x, y, s, pose, expr, o);
        return;
      }

      const w = (h * img.width) / img.height;
      const breathe = pose.breathe || 0;

      // ── 三层合成到离屏 ─────────────────────────────────
      const oc = ensureOff(w, h);
      oc.save();
      oc.scale(OFF_SCALE, OFF_SCALE);
      oc.translate(w / 2, h); // 原点移到脚底中心

      const squashX = (pose.squashX || 1) * (1 + breathe * 0.5);
      const squashY = (pose.squashY || 1) * (1 + breathe * 0.5);
      oc.rotate(pose.lean || 0);
      oc.scale(o.flip ? -squashX : squashX, squashY);

      const drawBands = (pass) => {
        for (let i = 0; i < BANDS.length; i += 1) {
          const b = BANDS[i];
          const bh = (b.y1 - b.y0) * h;
          const by = -h + b.y0 * h;
          const pivot = -h + b.pivotY * h;
          const ang = (pose.bend || 0) * b.bend + (pose.headTilt || 0) * (b.id === 'head' ? 1 : 0) +
            (b.id === 'torso' ? pose.sway || 0 : 0);
          oc.save();
          oc.translate(0, pivot);
          oc.rotate(ang);
          if (pass === 'halo') {
            oc.shadowColor = 'rgba(92,48,16,0.55)';
            oc.shadowBlur = 9;
          }
          oc.drawImage(
            img,
            0, b.y0 * img.height, img.width, (b.y1 - b.y0) * img.height,
            -w / 2, by - pivot, w, bh
          );
          oc.restore();
        }
      };

      // 第一遍：只留下柔和的暗色边缘（外轮廓不再硬切背景）
      drawBands('halo');
      // 第二遍：正常绘制覆盖
      drawBands('solid');

      // ── 方向光 + 底部暗边（锁在角色 alpha 内）───────────────
      oc.globalCompositeOperation = 'source-atop';
      const lg = oc.createLinearGradient(-w * 0.55, -h, w * 0.55, 0);
      lg.addColorStop(0, 'rgba(255,247,214,0.20)');
      lg.addColorStop(0.45, 'rgba(255,247,214,0.02)');
      lg.addColorStop(1, 'rgba(58,28,8,0.26)');
      oc.fillStyle = lg;
      oc.fillRect(-w / 2, -h, w, h);

      const vg = oc.createLinearGradient(0, -h * 0.42, 0, 0);
      vg.addColorStop(0, 'rgba(58,28,8,0)');
      vg.addColorStop(1, 'rgba(58,28,8,0.22)');
      oc.fillStyle = vg;
      oc.fillRect(-w / 2, -h * 0.42, w, h * 0.42);

      oc.globalCompositeOperation = 'source-over';
      oc.restore();

      // ── 贴回主画布 ───────────────────────────────────────
      ctx.save();
      ctx.translate(x, y + (pose.bob || 0));
      ctx.drawImage(off, 0, 0, off.width, off.height, -w / 2, -h, w, h);
      ctx.restore();
    },

    drawShadow(ctx, x, y, s, lift) {
      const k = 1 - lift * 0.35;
      ctx.save();
      // 环境遮蔽：更大更淡
      ctx.beginPath();
      ctx.ellipse(x + 6 * s, y + 6 * s, 86 * s * k, 24 * s * k, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(20,26,18,${0.16 * (1 - lift * 0.5)})`;
      ctx.filter = 'blur(10px)';
      ctx.fill();
      // 方向投影：朝右下
      ctx.beginPath();
      ctx.ellipse(x + 30 * s, y + 3 * s, 52 * s * k, 14 * s * k, -0.32, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(18,22,14,${0.20 * (1 - lift * 0.4)})`;
      ctx.filter = 'blur(5px)';
      ctx.fill();
      // 接触阴影：贴脚
      ctx.beginPath();
      ctx.ellipse(x + 2 * s, y + 2 * s, 46 * s * k, 13 * s * k, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(14,16,10,${0.42 * (1 - lift * 0.45)})`;
      ctx.filter = 'blur(3px)';
      ctx.fill();
      ctx.restore();
    },

    drawFallback(ctx, x, y, s, pose) {
      const h = SPRITE_H * s;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, pose.squashY || 1);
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
      ctx.restore();
    }
  };

  GW.mascot = mascot;
})();
