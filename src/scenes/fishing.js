/* 钓鱼场景（竖屏 720×1280）
   状态机：aim 抛竿蓄力 → cast 飞行 → wait 等口 → bite 咬钩 → fight 疯狂点击拉锯 → result
   爽感五拍：抛（贱）→ 等（痒）→ 咬（炸）→ 拉（狂）→ 上（爽） */
(function () {
  const GW = window.GW;

  const W = 720;
  const H = 1280;
  const HORIZON = 378;
  const SCENE_BOTTOM = 828;

  const DOCK = { x: 0, y: 690, w: 250, h: 138 };
  const ANGLER = { x: 140, y: 812, s: 0.95 };
  const HAND = { x: ANGLER.x + 42, y: ANGLER.y - 112 };
  const ROD_TIP = { x: 520, y: 322 };

  const BTN = { x: 50, y: 930, w: 620, h: 290 };

  class FishingScene {
    enter(params) {
      const p = params || {};
      const { save } = this.deps;
      this.spotId = p.spotId || save.get('spot', 'pond');
      this.spot = GW.DATA.SPOTS.find((s) => s.id === this.spotId) || GW.DATA.SPOTS[0];
      this.rod = GW.DATA.RODS[save.get('rodLevel', 1) - 1] || GW.DATA.RODS[0];
      this.bait = GW.DATA.BAITS.find((b) => b.id === save.get('bait', 'worm')) || GW.DATA.BAITS[0];

      this.t = 0;
      this.state = 'aim';
      this.power = 0;
      this.powerDir = 1;
      this.charging = false;
      this.pressAt = 0;

      this.floatX = 0;
      this.floatY = 460;
      this.castT = 0;
      const stage = this.spot.stage || {};
      this.angler = { x: stage.ax === undefined ? ANGLER.x : stage.ax, y: stage.ay === undefined ? ANGLER.y : stage.ay, s: stage.as || ANGLER.s };
      const HANG = 380 * this.angler.s; // 角色总高，手和竿按比例挂在拳头上
      this.hand = { x: this.angler.x + 0.336 * HANG, y: this.angler.y - 0.366 * HANG };
      this.tip = { x: stage.tipX === undefined ? ROD_TIP.x : stage.tipX, y: stage.tipY === undefined ? ROD_TIP.y : stage.tipY };
      this.castFrom = { x: this.hand.x, y: this.hand.y };
      this.castTo = { x: stage.castX === undefined ? 470 : stage.castX, y: stage.castY === undefined ? 470 : stage.castY };

      this.waitT = 0;
      this.waitNeed = 4;
      this.biteT = 0;
      this.nibbleT = 0;

      this.progress = 0;
      this.tension = 55;
      this.fightT = 0;
      this.hotT = 0;
      this.combo = 0;
      this.lastTapAt = -1;
      this.pullT = 0;
      this.pullCD = 3;
      this.pulling = false;
      this.flash = 0;
      this.shake = 0;
      this.freeze = 0;
      this.roar = 0;
      this.acc = 0;

      this.fish = null;
      this.weight = 0;
      this.price = 0;
      this.resultKind = '';
      this.resultMsg = '';
      this.resultT = 0;
      this.particles = [];
      this.ripples = [];
      this.popups = [];

      this.bob = 0;
      this.expr = 'idle';
      // 从菜单点进来时手指还没抬起，别让它直接开抛
      this.ignorePointer = true;
    }

    // ───────── 逻辑 ─────────
    update(dt, input) {
      this.t += dt;
      this.shake = Math.max(0, this.shake - dt * 60);
      this.flash = Math.max(0, this.flash - dt * 3);
      this.roar = Math.max(0, this.roar - dt * 2);
      if (this.freeze > 0) {
        this.freeze -= dt;
        this.bob = Math.sin(this.t * 2) * 2;
        return;
      }
      this.particles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.g * dt;
        p.life -= dt;
      });
      this.particles = this.particles.filter((p) => p.life > 0);
      this.popups.forEach((p) => {
        p.y -= 60 * dt;
        p.life -= dt;
      });
      this.popups = this.popups.filter((p) => p.life > 0);

      const taps = input.pointer.taps || 0;

      switch (this.state) {
        case 'aim':
          this.updateAim(dt, input);
          break;
        case 'cast':
          this.updateCast(dt);
          break;
        case 'wait':
          this.updateWait(dt, taps);
          break;
        case 'bite':
          this.updateBite(dt, taps);
          break;
        case 'fight':
          this.updateFight(dt, taps);
          break;
        case 'result':
          this.updateResult(dt, input);
          break;
        default:
          break;
      }
    }

    rnd(a, b) {
      return a + Math.random() * (b - a);
    }

    updateAim(dt, input) {
      this.expr = this.charging ? 'sneaky' : 'idle';
      if (this.ignorePointer) {
        if (!input.pointer.down) this.ignorePointer = false;
        return;
      }
      if (input.pointer.down) {
        if (!this.charging) {
          this.charging = true;
          this.pressAt = this.t;
        }
        this.power += this.powerDir * (dt / 0.6) * 100;
        if (this.power >= 100) {
          this.power = 100;
          this.powerDir = -1;
        }
        if (this.power <= 0) {
          this.power = 0;
          this.powerDir = 1;
        }
      } else if (this.charging) {
        this.charging = false;
        if (this.t - this.pressAt < 0.12) return;
        this.doCast(this.power);
      }
    }

    doCast(power) {
      const { audio } = this.deps;
      const p = power / 100;
      this.castTo = {
        x: 200 + p * 400 + this.rnd(-16, 16),
        y: 438 + this.rnd(0, 40)
      };
      this.castFrom = { x: this.tip.x, y: this.tip.y };
      this.castT = 0;
      this.state = 'cast';
      this.expr = 'sneaky';
      this.roar = 0.4;
      audio.playSfx('swing');
      this.popups.push({ x: 360, y: 700, text: p > 0.7 && p < 0.88 ? '完美！' : p > 0.88 ? '太猛了！' : '走你！', life: 0.7, color: p > 0.7 && p < 0.88 ? '#FFD34D' : '#FFFFFF', size: 44 });
    }

    updateCast(dt) {
      this.castT += dt;
      if (this.castT >= 0.55) {
        this.floatX = this.castTo.x;
        this.floatY = this.castTo.y;
        this.ripples.push({ x: this.floatX, y: this.floatY, r: 8, life: 1 });
        this.deps.audio.playSfx('splash');
        this.spawnSplash(this.floatX, this.floatY, 8);
        this.state = 'wait';
        this.waitT = 0;
        const baitFast = this.bait.id === 'dough' ? 0.8 : 1;
        this.waitNeed = this.rnd(2.6, 7.5) * baitFast;
        this.nibbleT = this.rnd(1.0, 2.4);
        this.expr = 'hold';
        this.hookFishNow();
      }
    }

    /** 提前抽鱼：等口阶段就把鱼抽好，后面直接用 */
    hookFishNow() {
      const power = this.power;
      const res = GW.DATA.rollFish(this.spotId, {
        rareMult: this.bait.rare,
        perfect: power >= 70 && power <= 88
      });
      this.fish = res.fish;
      this.weight = res.weight;
      this.price = res.price;
    }

    updateWait(dt, taps) {
      this.expr = 'hold';
      this.waitT += dt;
      this.nibbleT -= dt;
      if (this.nibbleT <= 0) {
        this.nibbleT = this.rnd(0.9, 2.2);
        this.ripples.push({ x: this.floatX, y: this.floatY, r: 6, life: 0.8 });
      }
      // 乱点 = 惊鱼
      if (taps > 0) {
        this.fail('惊鱼！你吓跑它了', 'scared');
        return;
      }
      if (this.waitT >= this.waitNeed) {
        this.state = 'bite';
        this.biteT = 0;
        this.expr = 'shock';
        this.flash = 0.9;
        this.shake = 14;
        this.deps.audio.playSfx('bite');
        this.spawnSplash(this.floatX, this.floatY, 12);
        this.popups.push({ x: this.floatX, y: this.floatY - 60, text: '！', life: 0.8, color: '#FF5252', size: 72 });
      }
    }

    updateBite(dt, taps) {
      this.biteT += dt;
      const win = 0.55 + this.rod.bite;
      if (taps > 0) {
        this.startFight();
        return;
      }
      if (this.biteT > win) {
        this.fail('脱钩了…它把饵吃了就跑', 'miss');
      }
    }

    startFight() {
      const { audio } = this.deps;
      this.state = 'fight';
      this.progress = 6;
      this.tension = 52;
      this.fightT = 0;
      this.combo = 0;
      this.hotT = 0;
      this.pullCD = this.rnd(2.2, 3.4);
      this.pulling = false;
      this.expr = 'grit';
      this.flash = 0.6;
      this.shake = 18;
      audio.playSfx('hook');
      this.popups.push({ x: 360, y: 640, text: '钩住了！', life: 0.8, color: '#FFD34D', size: 46 });
    }

    updateFight(dt, taps) {
      const { audio, save } = this.deps;
      this.fightT += dt;
      const k = { common: 0.7, rare: 1.0, epic: 1.35, legend: 1.8 }[this.fish.rarity] || 1;

      // 鱼发力
      this.pullCD -= dt;
      if (!this.pulling && this.pullCD <= 0) {
        this.pulling = true;
        this.pullT = this.rnd(1.2, 2.0);
        this.shake = 10;
        audio.playSfx('splash');
        this.spawnSplash(this.floatX, this.floatY, 10);
        this.popups.push({ x: 360, y: 700, text: '它发力了！', life: 0.7, color: '#FF8A5C', size: 32 });
      }
      if (this.pulling) {
        this.pullT -= dt;
        if (this.pullT <= 0) {
          this.pulling = false;
          this.pullCD = this.rnd(2.4, 4.0);
        }
      }

      // 点击
      if (taps > 0) {
        const gap = this.t - this.lastTapAt;
        this.combo = gap < 0.35 ? this.combo + taps : taps;
        this.lastTapAt = this.t;
        const mult = this.combo >= 10 ? 1.5 : this.combo >= 5 ? 1.2 : 1.0;
        const gain = ((2.2 * mult) / k) * (this.pulling ? 2 : 1) * this.rod.reel;
        this.progress = Math.min(100, this.progress + gain * taps);
        this.tension += (this.pulling ? 6 : 3.2) * taps;
        this.shake = Math.max(this.shake, 5 + Math.min(9, this.combo));
        audio.playSfx('reel');
        this.spawnSplash(this.floatX, this.floatY, 3);
        if (this.progress >= 100) {
          this.catchFish();
          return;
        }
        if (this.combo === 5 || this.combo === 10) {
          this.freeze = 0.1;
          this.roar = 0.6;
          audio.playSfx('hook');
          this.popups.push({ x: 360, y: 660, text: this.combo === 10 ? '狂暴拉！' : '猛拉！', life: 0.6, color: '#FFD34D', size: this.combo === 10 ? 60 : 48 });
        }
      } else {
        if (this.t - this.lastTapAt > 0.45) this.combo = 0;
        this.tension = Math.max(0, this.tension - 22 * dt);
        if (this.progress < 99.5) {
          this.progress = Math.max(0, this.progress - 1.5 * dt * (this.pulling ? 2.6 : 1));
        }
      }
      this.progress = Math.max(0, this.progress);
      this.tension = Math.min(100, Math.max(0, this.tension));

      this.expr = this.tension >= 88 ? 'shock' : this.combo >= 5 ? 'grit' : 'grit';

      // 过热断线
      if (this.tension >= 99.5) {
        this.hotT += dt;
        if (this.hotT > 0.4) {
          this.fail('啪！线断了，鱼跑了', 'break');
          return;
        }
      } else {
        this.hotT = Math.max(0, this.hotT - dt);
        this.tension = Math.max(0, this.tension);
      }

      if (this.progress >= 100) {
        this.catchFish();
        return;
      }
      if (this.fightT > 40) {
        this.fail('拉太久了，鱼累你也累…它还是跑了', 'run');
        return;
      }
    }

    catchFish() {
      const { audio, save } = this.deps;
      this.state = 'result';
      this.resultKind = 'win';
      this.resultT = 0;
      this.expr = 'joy';
      this.roar = 1;
      this.freeze = 0.12;
      this.flash = 0.8;
      audio.playSfx('win');
      this.spawnStars();

      const dex = Object.assign({}, save.get('dex', {}));
      const prev = dex[this.fish.id] || { count: 0, best: 0 };
      dex[this.fish.id] = { count: prev.count + 1, best: Math.max(prev.best, this.weight) };
      const coins = save.get('coins', 0) + this.price;
      const best = save.get('best', { weight: 0, name: '' });
      const newBest = this.weight > best.weight;
      save.patch({
        dex,
        coins,
        best: newBest ? { weight: this.weight, name: this.fish.name, at: Date.now() } : best
      });
      this.newBest = newBest;
    }

    fail(msg, kind) {
      this.state = 'result';
      this.resultKind = 'lose';
      this.resultMsg = msg;
      this.resultT = 0;
      this.expr = kind === 'break' || kind === 'run' ? 'cry' : 'cry';
      this.deps.audio.playSfx(kind === 'break' ? 'break' : 'miss');
      this.shake = 14;
    }

    updateResult(dt, input) {
      this.resultT += dt;
      const { ui, scenes, audio } = this.deps;
      ui.begin();
      if (this.resultT > 0.35) {
        ui.button({
          x: 40,
          y: 1106,
          w: 300,
          h: 120,
          label: '再来一竿',
          variant: 'primary',
          onClick: () => scenes.switchTo('fishing', { spotId: this.spotId })
        });
        ui.button({
          x: 380,
          y: 1106,
          w: 300,
          h: 120,
          label: '回菜单',
          variant: 'ghost',
          onClick: () => scenes.switchTo('menu')
        });
      }
      ui.handle(input, audio);
      this.bob = Math.sin(this.t * 2) * 2;
    }

    // ───────── 粒子 ─────────
    spawnSplash(x, y, n) {
      for (let i = 0; i < n; i += 1) {
        const a = this.rnd(-Math.PI * 0.85, -Math.PI * 0.15);
        const sp = this.rnd(60, 220);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          g: 620,
          life: this.rnd(0.3, 0.7),
          r: this.rnd(3, 7),
          type: 'water'
        });
      }
    }

    spawnStars() {
      for (let i = 0; i < 26; i += 1) {
        this.particles.push({
          x: 360 + this.rnd(-120, 120),
          y: 420 + this.rnd(-160, 60),
          vx: this.rnd(-90, 90),
          vy: this.rnd(-260, -80),
          g: 240,
          life: this.rnd(0.5, 1.1),
          r: this.rnd(4, 9),
          type: 'star'
        });
      }
    }

    // ───────── 渲染 ─────────
    render(ctx) {
      // 整屏底色，避免场景外的黑边
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, this.spot.sky[1]);
      bg.addColorStop(0.5, this.spot.waterTop);
      bg.addColorStop(1, this.spot.waterBottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      const sx = this.shake ? this.rnd(-this.shake, this.shake) * 0.5 : 0;
      const sy = this.shake ? this.rnd(-this.shake, this.shake) * 0.5 : 0;
      ctx.translate(sx, sy);

      const bgImg = this.deps.assets.img('bg-' + this.spot.id);
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, W, SCENE_BOTTOM + 2);
      } else {
        this.drawSky(ctx);
        this.drawDock(ctx);
      }
      this.drawWater(ctx, !!bgImg);
      this.drawAngler(ctx);
      this.drawRodAndFloat(ctx);
      this.drawParticles(ctx);
      ctx.restore();

      // 按钮区压暗分层
      const shade = ctx.createLinearGradient(0, 828, 0, H);
      shade.addColorStop(0, 'rgba(8,44,62,0.55)');
      shade.addColorStop(1, 'rgba(6,32,46,0.85)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 828, W, H - 828);

      this.drawHud(ctx);
      this.drawStatus(ctx);

      if (this.state === 'aim') this.drawPowerBar(ctx);
      if (this.state !== 'result') this.drawBigButton(ctx);
      this.drawPopups(ctx);

      if (this.state === 'result') {
        this.drawResult(ctx);
        this.deps.ui.draw(ctx);
      }

      if (this.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, this.flash * 0.5)})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (this.tension >= 88 && this.state === 'fight') {
        const a = 0.12 + Math.sin(this.t * 8) * 0.06;
        const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 700);
        g.addColorStop(0, 'rgba(255,60,40,0)');
        g.addColorStop(1, `rgba(255,60,40,${a})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }

    drawSky(ctx) {
      const s = this.spot;
      const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
      g.addColorStop(0, s.sky[0]);
      g.addColorStop(0.6, s.sky[1]);
      g.addColorStop(1, s.sky[2]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, HORIZON);

      // 太阳
      ctx.beginPath();
      ctx.arc(560, 140, 46, 0, Math.PI * 2);
      const sg = ctx.createRadialGradient(560, 140, 10, 560, 140, 120);
      sg.addColorStop(0, 'rgba(255,244,180,0.95)');
      sg.addColorStop(1, 'rgba(255,244,180,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(420, 0, 300, 320);

      // 云
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      [[110, 110, 1], [330, 70, 0.8], [640, 200, 0.7]].forEach(([cx, cy, sc], i) => {
        const x = ((cx + this.t * (6 + i * 3)) % (W + 240)) - 120;
        ctx.beginPath();
        ctx.arc(x, cy, 30 * sc, 0, Math.PI * 2);
        ctx.arc(x + 34 * sc, cy - 12 * sc, 24 * sc, 0, Math.PI * 2);
        ctx.arc(x + 62 * sc, cy + 4 * sc, 26 * sc, 0, Math.PI * 2);
        ctx.fill();
      });

      // 远山
      ctx.fillStyle = s.hill;
      ctx.beginPath();
      ctx.moveTo(0, HORIZON);
      ctx.lineTo(0, 330);
      ctx.quadraticCurveTo(120, 250, 240, 322);
      ctx.quadraticCurveTo(360, 250, 500, 326);
      ctx.quadraticCurveTo(620, 262, 720, 330);
      ctx.lineTo(W, HORIZON);
      ctx.closePath();
      ctx.fill();

      // 草地
      ctx.fillStyle = s.grass;
      ctx.beginPath();
      ctx.moveTo(0, HORIZON);
      ctx.lineTo(0, 372);
      ctx.quadraticCurveTo(200, 342, 380, 376);
      ctx.quadraticCurveTo(560, 406, 720, 368);
      ctx.lineTo(W, HORIZON);
      ctx.closePath();
      ctx.fill();

      // 树
      ctx.fillStyle = s.grassDark;
      [[70, 352], [640, 348]].forEach(([tx, ty]) => {
        ctx.beginPath();
        ctx.arc(tx, ty, 34, 0, Math.PI * 2);
        ctx.arc(tx + 30, ty + 6, 26, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawWater(ctx, skipBase) {
      const s = this.spot;
      if (!skipBase) {
        const g = ctx.createLinearGradient(0, HORIZON, 0, SCENE_BOTTOM);
        g.addColorStop(0, s.waterTop);
        g.addColorStop(1, s.waterBottom);
        ctx.fillStyle = g;
        ctx.fillRect(0, HORIZON, W, SCENE_BOTTOM - HORIZON);
      }

      // 水面碎光
      if (!skipBase) {
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i += 1) {
        const y = HORIZON + 26 + i * 44;
        const rows = 3;
        for (let k = 0; k < rows; k += 1) {
          const off = Math.sin(this.t * 0.8 + i * 0.7 + k) * 26;
          const x = 60 + k * 220 + ((i * 97) % 120) + off;
          const w = 54 + Math.sin(this.t * 1.4 + i) * 22;
          ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 + (i % 3) * 0.07) + ')';
          ctx.lineWidth = 6 - (i % 3);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + w, y);
          ctx.stroke();
        }
      }
      ctx.lineCap = 'butt';

      // 太阳在水面的反光
      for (let i = 0; i < 16; i += 1) {
        const y = HORIZON + 8 + i * 13;
        const wob = Math.sin(this.t * 2 + i * 0.9) * 14;
        const w = 12 + (i % 4) * 10 + Math.sin(this.t * 3 + i) * 4;
        ctx.fillStyle = 'rgba(255,248,196,' + (0.5 - i * 0.026) + ')';
        ctx.beginPath();
        ctx.ellipse(556 + wob, y, w, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      }

      // 涟漪
      this.ripples.forEach((r) => {
        r.life -= 0.016;
        r.r += 40 * 0.016 * 3;
        ctx.globalAlpha = Math.max(0, r.life) * 0.6;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      this.ripples = this.ripples.filter((r) => r.life > 0);

      // 水下鱼影（还没拉出水面时才有）
      if ((this.state === 'wait' || this.state === 'bite' || (this.state === 'fight' && this.progress <= 45)) && this.fish) {
        const dir = this.state === 'fight' ? (Math.sin(this.t * 6) > 0 ? 1 : -1) : -1;
        const fx = this.floatX + Math.sin(this.t * 1.4) * 56;
        const fy = this.floatY + 96;
        ctx.globalAlpha = 0.55;
        GW.fishArt.drawFish(ctx, this.fish, fx, fy, 40, {
          dir,
          wag: Math.sin(this.t * 8) * 0.3,
          expr: this.state === 'fight' ? 'shock' : 'idle'
        });
        ctx.globalAlpha = 1;
      }

      // 鱼被拉出水（拉锯后期）
      if (this.state === 'fight' && this.progress > 45 && this.fish) {
        const lift = (this.progress - 45) / 55;
        const fx = this.floatX + 8;
        const fy = this.floatY - 46 * lift + Math.sin(this.t * 9) * 9;
        const swing = Math.sin(this.t * 6) * 0.18;
        GW.fishArt.drawFish(ctx, this.fish, fx, fy, 62, {
          dir: -1,
          wag: swing,
          expr: 'shock',
          glow: this.fish.rarity === 'legend' || this.fish.rarity === 'epic'
        });
        this.spawnSplash(fx, this.floatY + 24, 1);
      }
    }

    drawDock(ctx) {
      const s = this.spot;
      ctx.fillStyle = s.wood;
      GW.draw.roundRect(ctx, DOCK.x, DOCK.y, DOCK.w, DOCK.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#3A2412';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(58,36,18,0.55)';
      ctx.lineWidth = 4;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(0, DOCK.y + i * 34);
        ctx.lineTo(DOCK.w, DOCK.y + i * 34);
        ctx.stroke();
      }
      // 桩
      ctx.fillStyle = '#8A5428';
      GW.draw.roundRect(ctx, DOCK.w - 26, DOCK.y + 10, 24, DOCK.h + 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#3A2412';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    drawAngler(ctx) {
      // 姿态取自状态机：抛竿甩出、咬钩惊起、拉锯俯身、上鱼弹跳、跑鱼垮掉
      let poseState = 'aim';
      if (this.state === 'fight') poseState = 'fight';
      else if (this.state === 'bite') poseState = 'bite';
      else if (this.state === 'cast') poseState = 'cast';
      else if (this.state === 'result') poseState = this.resultKind === 'win' ? 'win' : 'lose';

      const extra = {};
      if (poseState === 'cast') {
        // 从后仰蓄力甩到前扑，0.55 秒完成
        const p = Math.min(1, this.castT / 0.55);
        extra.bend = 0.12 - p * 0.24;
        extra.lean = 0.06 - p * 0.14;
      }

      const pose = GW.mascot.poseFor(poseState === 'cast' ? 'aim' : poseState, this.t, {
        tension: this.tension,
        extra
      });

      GW.mascot.drawMascot(ctx, {
        x: this.angler.x,
        y: this.angler.y,
        s: this.angler.s,
        expr: this.expr,
        pose
      });
    }

    drawRodAndFloat(ctx) {
      const tip = this.tip;
      let fx = this.floatX;
      let fy = this.floatY;

      if (this.state === 'aim') {
        fx = tip.x + 16;
        fy = tip.y + 76;
      } else if (this.state === 'cast') {
        const p = Math.min(1, this.castT / 0.55);
        fx = this.castFrom.x + (this.castTo.x - this.castFrom.x) * p;
        fy = this.castFrom.y + (this.castTo.y - this.castFrom.y) * p - Math.sin(p * Math.PI) * 180;
      } else if (this.state === 'wait' || this.state === 'bite') {
        fy += Math.sin(this.t * 3) * 4;
        if (this.state === 'bite') fy += 16 + Math.sin(this.t * 26) * 8;
      }

      // 鱼线
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      const sag = this.state === 'fight' ? 40 : 90;
      ctx.quadraticCurveTo((tip.x + fx) / 2, (tip.y + fy) / 2 + sag, fx, fy);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 竿：卡通弯竿
      const bend = this.state === 'fight' ? 0.9 + this.tension / 120 : 0.5;
      const ctrl = { x: this.hand.x + 150 + bend * 40, y: this.hand.y - 120 - bend * 40 };
      const rodPath = () => {
        ctx.beginPath();
        ctx.moveTo(this.hand.x, this.hand.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
      };
      rodPath();
      ctx.strokeStyle = '#2B1A0E';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.stroke();
      rodPath();
      const rg = ctx.createLinearGradient(this.hand.x, this.hand.y, tip.x, tip.y);
      rg.addColorStop(0, '#8A5428');
      rg.addColorStop(0.5, '#F0D9A8');
      rg.addColorStop(1, '#FFF3D0');
      ctx.strokeStyle = rg;
      ctx.lineWidth = 10;
      ctx.stroke();

      // 渔轮
      ctx.beginPath();
      ctx.arc(this.hand.x + 24, this.hand.y + 26, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#FFC94D';
      ctx.fill();
      ctx.strokeStyle = '#2B1A0E';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.hand.x + 24, this.hand.y + 26, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#2B1A0E';
      ctx.fill();

      // 浮漂
      const bobY = this.state === 'fight' ? Math.sin(this.t * 8 + this.floatY) * 6 : 0;
      ctx.save();
      ctx.translate(fx, fy + bobY);
      if (this.state === 'bite') ctx.rotate(Math.sin(this.t * 30) * 0.4);
      ctx.beginPath();
      ctx.arc(0, 0, 15, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#E8463C';
      ctx.fill();
      ctx.strokeStyle = '#2B1A0E';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(0, -32);
      ctx.strokeStyle = '#2B1A0E';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }

    drawParticles(ctx) {
      this.particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
        if (p.type === 'star') {
          ctx.fillStyle = '#FFE05A';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
    }

    drawPopups(ctx) {
      this.popups.forEach((p) => {
        ctx.globalAlpha = Math.min(1, p.life * 2);
        GW.draw.text(ctx, p.text, p.x, p.y, {
          size: p.size,
          align: 'center',
          color: p.color,
          weight: 900,
          outline: '#2B1A0E',
          outlineWidth: 8
        });
      });
      ctx.globalAlpha = 1;
    }

    drawHud(ctx) {
      const save = this.deps.save;
      // 顶部条
      ctx.fillStyle = 'rgba(14,52,74,0.55)';
      GW.draw.roundRect(ctx, 0, 0, W, 96, 0);
      ctx.fill();

      GW.draw.chip(ctx, 24, 20, 250, 58, '🪙 ' + save.get('coins', 0), { size: 28 });

      // 图鉴
      const dex = save.get('dex', {});
      GW.draw.chip(ctx, 292, 20, 180, 58, '📖 ' + Object.keys(dex).length + '/36', {
        size: 24,
        top: 'rgba(255,255,255,0.9)',
        bottom: 'rgba(222,240,250,0.9)',
        rimTop: '#FFFFFF',
        rimBottom: '#9CC6DA'
      });

      // 声音
      GW.draw.chip(ctx, 492, 20, 96, 58, save.get('muted') ? '🔇' : '🔊', {
        size: 28,
        top: 'rgba(255,214,90,0.95)',
        bottom: 'rgba(230,150,30,0.95)',
        rimTop: '#FFF0B8',
        rimBottom: '#B06F10'
      });

      // 状态条底
      ctx.fillStyle = 'rgba(12,44,62,0.75)';
      ctx.fillRect(0, 834, W, 84);
      ctx.strokeStyle = 'rgba(120,200,230,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 834);
      ctx.lineTo(W, 834);
      ctx.stroke();
    }

    drawStatus(ctx) {
      let text = '';
      let sub = '';
      if (this.state === 'aim') {
        text = this.charging ? '松手就甩出去！' : '按住屏幕蓄力';
        sub = this.power > 70 && this.power < 88 ? '完美区！现在松手' : '把力度压在金色区';
      } else if (this.state === 'cast') {
        text = '走你——';
        sub = '';
      } else if (this.state === 'wait') {
        text = '等口…憋住气';
        sub = '别乱点，会惊鱼';
      } else if (this.state === 'bite') {
        text = '黑漂！点！';
        sub = '';
      } else if (this.state === 'fight') {
        text = this.pulling ? '它发力了，快拉！' : '疯狂点！';
        sub = this.tension >= 88 ? '张力爆表，停一手' : '鱼歇着就缓一缓';
      }
      if (!text) return;

      GW.draw.text(ctx, text, W / 2, 886, {
        size: 40,
        align: 'center',
        color: this.state === 'bite' ? '#FFE05A' : '#FFFFFF',
        weight: 900,
        outline: 'rgba(10,32,46,0.75)',
        outlineWidth: 8
      });
      if (sub) {
        GW.draw.text(ctx, sub, W / 2, 916, {
          size: 20,
          align: 'center',
          color: 'rgba(200,230,245,0.9)',
          shadow: false
        });
      }
    }

    drawPowerBar(ctx) {
      // 竖向力度条贴在画面右侧，拇指视野内
      const bx = 630;
      const by = 460;
      const bw = 56;
      const bh = 320;

      GW.draw.roundRect(ctx, bx - 8, by - 8, bw + 16, bh + 16, 30);
      ctx.fillStyle = '#2B1A0E';
      ctx.fill();
      GW.draw.roundRect(ctx, bx - 3, by - 3, bw + 6, bh + 6, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill();

      // 完美区（从底往上的 70%–88%）
      const zH = bh * 0.18;
      const zY = by + bh * (1 - 0.88);
      ctx.save();
      GW.draw.roundRect(ctx, bx + 1, by + 1, bw - 2, bh - 2, 24);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,205,86,0.55)';
      ctx.fillRect(bx, zY, bw, zH);
      ctx.restore();
      ctx.strokeStyle = '#E8901A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 2, zY);
      ctx.lineTo(bx + bw - 2, zY);
      ctx.moveTo(bx + 2, zY + zH);
      ctx.lineTo(bx + bw - 2, zY + zH);
      ctx.stroke();

      // 填充
      const fh = (bh * this.power) / 100;
      if (fh > 3) {
        ctx.save();
        GW.draw.roundRect(ctx, bx + 3, by + 3, bw - 6, bh - 6, 22);
        ctx.clip();
        const g = ctx.createLinearGradient(0, by + bh, 0, by);
        g.addColorStop(0, '#8BE9A4');
        g.addColorStop(0.55, '#FFD34E');
        g.addColorStop(1, '#F0453A');
        ctx.fillStyle = g;
        ctx.fillRect(bx, by + bh - fh, bw, fh);
        ctx.restore();
      }

      // 当前刻度
      if (this.power > 1) {
        const ty = by + bh - fh;
        ctx.strokeStyle = '#2B1A0E';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx - 16, ty);
        ctx.lineTo(bx + bw + 16, ty);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - 16, ty);
        ctx.lineTo(bx + bw + 16, ty);
        ctx.stroke();
      }

      GW.draw.text(ctx, '完美', bx + bw / 2, zY + zH / 2 + 7, {
        size: 17,
        align: 'center',
        color: '#8A4A00',
        weight: 900,
        shadow: false
      });

      GW.draw.text(ctx, Math.round(this.power) + '%', bx + bw / 2, by + bh + 36, {
        size: 28,
        align: 'center',
        color: '#FFFFFF',
        weight: 900,
        outline: 'rgba(10,40,58,0.7)',
        outlineWidth: 6
      });
    }

    drawBigButton(ctx) {
      const save = this.deps.save;
      const isFight = this.state === 'fight';
      const label = {
        aim: '抛竿',
        cast: '…',
        wait: '等口',
        bite: '提竿！',
        fight: '狂拉！'
      }[this.state] || '';

      GW.draw.slab(ctx, BTN.x, BTN.y, BTN.w, BTN.h, 60, {
        top: isFight ? '#FF8A3D' : '#B073F0',
        bottom: isFight ? '#D63A1E' : '#6E36C8',
        rimTop: '#FFE7A0',
        rimBottom: '#C98A1E'
      });

      if (this.state === 'fight') {
        // 左侧表盘：外环张力 + 内环进度
        const cx = BTN.x + 130;
        const cy = BTN.y + BTN.h / 2;
        ctx.save();
        GW.draw.roundRect(ctx, BTN.x + 2, BTN.y + 2, BTN.w - 4, BTN.h - 6, 60);
        ctx.clip();
        ctx.beginPath();
        ctx.arc(cx, cy, 132, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(58,16,26,0.32)';
        ctx.fill();
        ctx.restore();
        GW.draw.rings(ctx, cx, cy, 96, this.progress, this.tension, { thick: 20 });
        GW.draw.text(ctx, Math.round(this.progress) + '%', cx, cy + 2, {
          size: 40,
          align: 'center',
          baseline: 'middle',
          color: '#FFFFFF',
          weight: 900,
          outline: 'rgba(60,20,10,0.7)',
          outlineWidth: 7
        });

        GW.draw.text(ctx, '狂拉！', BTN.x + 400, cy - 34, {
          size: 84,
          align: 'center',
          baseline: 'middle',
          color: '#FFFFFF',
          weight: 900,
          outline: '#4A1E86',
          outlineWidth: 12
        });
        GW.draw.text(ctx, '张力 ' + Math.round(this.tension) + '%', BTN.x + 400, cy + 34, {
          size: 30,
          align: 'center',
          color: this.tension >= 88 ? '#FFE0D6' : '#FFFFFF',
          weight: 900,
          outline: 'rgba(60,20,10,0.55)',
          outlineWidth: 5
        });
        GW.draw.text(ctx, '连击 ' + this.combo, BTN.x + 400, cy + 76, {
          size: 26,
          align: 'center',
          color: this.combo >= 10 ? '#FFE05A' : 'rgba(255,255,255,0.9)',
          weight: 800,
          outline: 'rgba(60,20,10,0.45)',
          outlineWidth: 5
        });
      } else {
        GW.draw.text(ctx, label, BTN.x + BTN.w / 2, BTN.y + BTN.h / 2 + 6, {
          size: this.state === 'aim' || this.state === 'bite' ? 92 : 74,
          align: 'center',
          baseline: 'middle',
          color: '#FFFFFF',
          weight: 900,
          outline: '#4A1E86',
          outlineWidth: 11
        });
      }
      if (this.state === 'wait' || this.state === 'aim') {
        GW.draw.text(ctx, this.spot.name, BTN.x + BTN.w / 2, BTN.y + BTN.h + 26, {
          size: 22,
          align: 'center',
          color: 'rgba(20,60,80,0.55)',
          weight: 700,
          shadow: false
        });
      }
    }

    drawResult(ctx) {
      const win = this.resultKind === 'win';
      const t = Math.min(1, this.resultT / 0.3);
      ctx.fillStyle = `rgba(10,26,40,${0.55 * t})`;
      ctx.fillRect(0, 0, W, H);

      const py = 150 + (1 - t) * 60;
      // 弹窗
      GW.draw.panel(ctx, 50, py, 620, 720, { radius: 34, top: '#FFF7E2', bottom: '#FFE6B8' });

      if (win) {
        GW.draw.banner(ctx, 150, py - 44, 420, 96, '上鱼！', { size: 52 });
      } else {
        GW.draw.panel(ctx, 150, py - 44, 420, 92, { radius: 46, top: '#9AA7C7', bottom: '#6E7C9E' });
        GW.draw.text(ctx, '跑鱼了…', 360, py + 8, {
          size: 46,
          align: 'center',
          baseline: 'middle',
          color: '#FFFFFF',
          weight: 900,
          outline: 'rgba(30,40,60,0.7)',
          outlineWidth: 8
        });
      }

      if (win) {
        // 鱼的大特写
        const scale = 1 + Math.min(0.25, this.resultT * 0.6);
        ctx.save();
        ctx.translate(360, py + 268);
        ctx.scale(scale, scale);
        GW.fishArt.drawFish(ctx, this.fish, 0, 0, 112, {
          dir: -1,
          expr: 'shock',
          wag: Math.sin(this.t * 3) * 0.15,
          glow: true
        });
        ctx.restore();

        const r = GW.DATA.RARITY[this.fish.rarity];
        GW.draw.text(ctx, this.fish.name, 360, py + 462, {
          size: 44,
          align: 'center',
          color: '#3A2412',
          weight: 900
        });
        GW.draw.chip(ctx, 260, py + 480, 200, 48, r.name, { size: 24 });
        GW.draw.text(ctx, this.weight.toFixed(2) + ' kg', 360, py + 590, {
          size: 58,
          align: 'center',
          color: '#C2531A',
          weight: 900,
          outline: '#FFE7B0',
          outlineWidth: 8
        });
        GW.draw.text(ctx, '🪙 +' + this.price, 360, py + 646, {
          size: 40,
          align: 'center',
          color: '#E8A21A',
          weight: 900
        });
        if (this.newBest) {
          GW.draw.banner(ctx, 190, py + 664, 340, 52, '新纪录！', { size: 26 });
        }
      } else {
        GW.mascot.drawMascot(ctx, { x: 360, y: py + 440, s: 1.0, expr: 'cry' });
        GW.draw.text(ctx, this.resultMsg, 360, py + 500, {
          size: 30,
          align: 'center',
          color: '#4A3B62',
          weight: 800,
          shadow: false
        });
        GW.draw.text(ctx, '别灰心，下一竿就是大鱼', 360, py + 546, {
          size: 22,
          align: 'center',
          color: 'rgba(74,59,98,0.7)',
          shadow: false
        });
      }
    }
  }

  function baw(bw) {
    return bw;
  }

  GW.FishingScene = FishingScene;
})();




