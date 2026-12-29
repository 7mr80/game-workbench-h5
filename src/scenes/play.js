/* 演示玩法：接住从上落下的灵感方块。用于验证循环、输入、碰撞、特效、音效、存档、UI 全链路 */
(function () {
  const GW = window.GW;

  const W = 1280;
  const H = 720;
  const PADDLE_Y = 612;
  const PADDLE_H = 26;
  const ROUND_TIME = 60;
  const MAX_MISS = 3;
  const COLORS = ['#6f9bff', '#63e6d0', '#ffd166', '#ff8fb1', '#b28dff'];

  class PlayScene {
    enter() {
      this.t = 0;
      this.timeLeft = ROUND_TIME;
      this.score = 0;
      this.best = this.deps.save.get('bestScore', 0);
      this.misses = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.blocks = [];
      this.particles = [];
      this.spawnT = 0;
      this.paddleX = W / 2;
      this.state = 'play';
      this.overT = 0;
      this.shake = 0;
      this.hintT = 0;
      this.lastScore = 0;
    }

    spawn() {
      const r = GW.util.rand(24, 40);
      const progress = 1 - this.timeLeft / ROUND_TIME;
      this.blocks.push({
        x: GW.util.rand(80, W - 80),
        y: -r - 20,
        r,
        vy: GW.util.rand(250, 320) + progress * 190,
        color: GW.util.pick(COLORS),
        rot: GW.util.rand(-0.4, 0.4),
        vrot: GW.util.rand(-0.8, 0.8),
        dead: false
      });
    }

    burst(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        const a = GW.util.rand(0, Math.PI * 2);
        const sp = GW.util.rand(60, 320);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          life: GW.util.rand(0.35, 0.8),
          max: 0.8,
          size: GW.util.rand(2, 6),
          color
        });
      }
    }

    end(reason) {
      if (this.state === 'over') return;
      this.state = 'over';
      this.overT = 0;
      this.lastScore = this.score;
      if (this.score > this.best) {
        this.best = this.score;
        this.deps.save.set('bestScore', this.best);
      }
      this.deps.save.set('plays', this.deps.save.get('plays', 0) + 1);
      this.deps.audio.playSfx('over');
      if (reason === 'time') this.burst(W / 2, 300, '#8ad7ff', 40);
    }

    update(dt, input) {
      this.t += dt;
      const { audio, ui, scenes } = this.deps;

      if (this.state === 'play') {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.end('time');
        }

        // 移动：键盘 / 摇杆 / 直接拖拽
        const axis = input.axisX();
        if (Math.abs(axis) > 0.05) {
          this.paddleX += axis * 760 * dt;
        } else if (input.pointer.down && input.pointer.y > 360) {
          this.paddleX = GW.util.lerp(this.paddleX, input.pointer.x, 0.35);
        }
        this.paddleX = GW.util.clamp(this.paddleX, 110, W - 110);

        // 刷怪
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
          this.spawn();
          const progress = 1 - this.timeLeft / ROUND_TIME;
          this.spawnT = GW.util.rand(0.55, 0.95) - progress * 0.28;
        }

        // 方块下落与碰撞
        for (const b of this.blocks) {
          b.y += b.vy * dt;
          b.rot += b.vrot * dt;
          if (b.dead) continue;
          const hitTop = b.y + b.r * 0.7 >= PADDLE_Y;
          const hitBottom = b.y - b.r * 0.7 <= PADDLE_Y + PADDLE_H;
          if (hitTop && hitBottom && Math.abs(b.x - this.paddleX) < 95 + b.r * 0.55) {
            b.dead = true;
            this.combo += 1;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
            const gain = 10 + Math.min(this.combo - 1, 4) * 5;
            this.score += gain;
            this.burst(b.x, PADDLE_Y, b.color, 12);
            audio.playSfx('catch');
          } else if (b.y - b.r > H) {
            b.dead = true;
            this.combo = 0;
            this.misses += 1;
            this.shake = 12;
            audio.playSfx('miss');
            if (this.misses >= MAX_MISS) this.end('miss');
          }
        }
        this.blocks = this.blocks.filter((b) => !b.dead && b.y < H + 120);
      } else {
        this.overT += dt;
      }

      // 粒子
      for (const p of this.particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 900 * dt;
        p.vx *= 0.98;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
      this.shake = Math.max(0, this.shake - dt * 60);
      this.hintT += dt;

      ui.begin();
      if (this.state === 'over') {
        if (input.wasPressed('Space') || input.wasPressed('Enter')) {
          this.enter();
          return;
        }
        ui.button({
          x: W / 2 - 210,
          y: 470,
          w: 200,
          h: 68,
          label: '再来一局',
          variant: 'primary',
          onClick: () => {
            this.enter();
          }
        });
        ui.button({
          x: W / 2 + 10,
          y: 470,
          w: 200,
          h: 68,
          label: '返回菜单',
          variant: 'ghost',
          onClick: () => scenes.switchTo('menu')
        });
      } else if (input.wasPressed('Escape')) {
        scenes.switchTo('menu');
        return;
      }
      ui.handle(input, audio);
    }

    render(ctx) {
      const shakeX = this.shake > 0 ? GW.util.rand(-this.shake, this.shake) : 0;
      const shakeY = this.shake > 0 ? GW.util.rand(-this.shake, this.shake) : 0;
      ctx.save();
      ctx.translate(shakeX, shakeY);

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0a1836');
      grad.addColorStop(0.6, '#081124');
      grad.addColorStop(1, '#04060e');
      ctx.fillStyle = grad;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // 背景网格
      ctx.strokeStyle = 'rgba(90,130,220,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // 底部危险线
      ctx.fillStyle = 'rgba(255,90,120,0.10)';
      ctx.fillRect(0, H - 6, W, 6);

      // 方块
      for (const b of this.blocks) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        GW.draw.roundRect(ctx, -b.r, -b.r, b.r * 2, b.r * 2, b.r * 0.45);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        GW.draw.roundRect(ctx, -b.r * 0.55, -b.r * 0.6, b.r * 0.7, b.r * 0.35, b.r * 0.18);
        ctx.fill();
        ctx.restore();
      }

      // 粒子
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.max);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 挡板
      const px = this.paddleX;
      ctx.save();
      const pg = ctx.createLinearGradient(px - 95, PADDLE_Y, px + 95, PADDLE_Y + PADDLE_H);
      pg.addColorStop(0, '#5b8cff');
      pg.addColorStop(0.5, '#9ad8ff');
      pg.addColorStop(1, '#5b8cff');
      ctx.shadowColor = 'rgba(110,170,255,0.85)';
      ctx.shadowBlur = 26;
      GW.draw.roundRect(ctx, px - 95, PADDLE_Y, 190, PADDLE_H, 13);
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.restore();

      // 触屏摇杆
      if (this.deps.input && this.deps.input.joystick.active) {
        const j = this.deps.input.joystick;
        ctx.strokeStyle = 'rgba(150,180,255,0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(j.originX, j.originY, j.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(150,190,255,0.45)';
        ctx.beginPath();
        ctx.arc(j.originX + j.x * j.radius, j.originY + j.y * j.radius, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // HUD
      GW.draw.text(ctx, '得分 ' + String(this.score).padStart(3, '0'), 36, 62, { size: 30, weight: 800, shadow: true });
      GW.draw.text(ctx, '连击 x' + Math.max(1, this.combo), 36, 96, {
        size: 18,
        color: this.combo > 1 ? '#63e6d0' : 'rgba(170,195,255,0.55)'
      });

      const barW = 420;
      const barX = W / 2 - barW / 2;
      GW.draw.roundRect(ctx, barX, 34, barW, 14, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      const ratio = Math.max(0, this.timeLeft / ROUND_TIME);
      GW.draw.roundRect(ctx, barX, 34, barW * ratio, 14, 7);
      ctx.fillStyle = ratio < 0.25 ? '#ff8fb1' : '#6f9bff';
      ctx.fill();
      GW.draw.text(ctx, GW.util.formatTime(this.timeLeft), W / 2, 78, {
        size: 18,
        align: 'center',
        color: 'rgba(220,232,255,0.8)'
      });

      GW.draw.text(ctx, '失误 ' + this.misses + ' / ' + MAX_MISS, W - 36, 62, { size: 22, align: 'right', weight: 700 });
      GW.draw.text(ctx, '最高 ' + GW.util.formatScore(this.best), W - 36, 96, {
        size: 16,
        align: 'right',
        color: 'rgba(170,195,255,0.6)'
      });

      if (this.state === 'play' && this.hintT < 6) {
        GW.draw.text(ctx, '接住掉落的方块，别漏超过 3 个', W / 2, 150, {
          size: 18,
          align: 'center',
          color: `rgba(200,220,255,${Math.min(0.8, (6 - this.hintT) / 2)})`
        });
      }

      if (this.state === 'over') {
        const a = Math.min(0.72, this.overT * 1.6);
        ctx.fillStyle = `rgba(3,6,14,${a})`;
        ctx.fillRect(0, 0, W, H);

        const pop = GW.util.easeOutBack(Math.min(1, this.overT * 2.2));
        ctx.save();
        ctx.translate(W / 2, 360);
        ctx.scale(pop, pop);
        ctx.translate(-W / 2, -360);
        GW.draw.panel(ctx, W / 2 - 280, 200, 560, 400, { radius: 28 });
        GW.draw.text(ctx, '本局结束', W / 2, 274, { size: 40, align: 'center', weight: 800 });
        GW.draw.text(ctx, '得分', W / 2, 336, { size: 18, align: 'center', color: 'rgba(180,200,255,0.6)' });
        GW.draw.text(ctx, String(this.score), W / 2, 402, { size: 62, align: 'center', weight: 800 });
        GW.draw.text(ctx, '最高分 ' + this.best + ' · 最高连击 x' + Math.max(1, this.maxCombo), W / 2, 442, {
          size: 18,
          align: 'center',
          color: 'rgba(190,210,255,0.75)'
        });
        ctx.restore();
      }

      this.deps.ui.draw(ctx);
      ctx.restore();
    }
  }

  GW.PlayScene = PlayScene;
})();
