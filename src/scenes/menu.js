/* 主菜单（竖屏 720×1280）：选钓点 / 换鱼竿 / 换鱼饵 / 开钓 / 图鉴 / 钓友榜 */
(function () {
  const GW = window.GW;

  const W = 720;
  const H = 1280;

  const NPC = [
    { name: '老王', w: 18.6, line: '这鱼我孙子都看不上' },
    { name: '阿彪', w: 15.2, line: '哑铃当铅坠，稳' },
    { name: '胖头鱼', w: 12.4, line: '我钓我表哥' },
    { name: '夜钓侠', w: 9.8, line: '……（头像永远模糊）' },
    { name: '小美', w: 7.2, line: '先让我拍二十分钟' },
    { name: '三叔', w: 5.4, line: '竿比我人还老' },
    { name: '豆豆', w: 3.1, line: '第一次钓鱼，多多关照' },
    { name: '钓鱼佬本佬', w: 1.8, line: '空军三个月了' }
  ];

  class MenuScene {
    enter() {
      this.t = 0;
      this.notice = '';
      this.noticeT = 0;
      this.boardOpen = false;
      this.boardRows = NPC.map((n, i) => ({ key: 'npc' + i, name: n.name, w: +(n.w + Math.random() * 1.2).toFixed(1), line: n.line, npc: true }));
    }

    say(text) {
      this.notice = text;
      this.noticeT = 2.2;
      this.deps.audio.playSfx('miss');
    }

    update(dt, input) {
      this.t += dt;
      this.noticeT = Math.max(0, this.noticeT - dt);
      const { ui, audio, save, scenes } = this.deps;
      const data = GW.DATA;
      const coins = save.get('coins', 0);
      const spots = save.get('spots', ['pond']);
      const current = save.get('spot', 'pond');
      const rodLevel = save.get('rodLevel', 1);

      ui.begin();

      if (this.boardOpen) {
        ui.button({
          x: 200,
          y: 1108,
          w: 320,
          h: 108,
          label: '关掉',
          variant: 'primary',
          onClick: () => {
            this.boardOpen = false;
          }
        });
        ui.handle(input, audio);
        return;
      }

      // 钓点卡
      data.SPOTS.forEach((spot, i) => {
        const y = 286 + i * 160;
        const unlocked = spots.includes(spot.id);
        const isCurrent = current === spot.id;
        ui.button({
          x: 40,
          y,
          w: 640,
          h: 150,
          label: '',
          variant: 'none',
          onClick: () => {
            if (unlocked) {
              if (isCurrent) return;
              save.set('spot', spot.id);
              audio.playSfx('click');
            } else if (coins >= spot.cost) {
              save.patch({ coins: coins - spot.cost, spots: spots.concat(spot.id), spot: spot.id });
              audio.playSfx('start');
            } else {
              this.say('金币不够，去多钓几条');
            }
          }
        });
      });

      // 鱼竿升级
      const nextRod = data.RODS[rodLevel];
      if (nextRod) {
        ui.button({
          x: 452,
          y: 782,
          w: 212,
          h: 76,
          label: '升级',
          sub: '🪙 ' + nextRod.cost,
          variant: coins >= nextRod.cost ? 'primary' : 'ghost',
          disabled: coins < nextRod.cost,
          onClick: () => {
            if (coins < nextRod.cost) return this.say('金币不够，先攒一攒');
            save.patch({ coins: coins - nextRod.cost, rodLevel: rodLevel + 1 });
            audio.playSfx('start');
            this.say('鱼竿升级！收线更快了');
          }
        });
      }

      // 鱼饵
      data.BAITS.forEach((bait, i) => {
        const selected = save.get('bait', 'worm') === bait.id;
        ui.button({
          x: 40 + i * 214,
          y: 884,
          w: 192,
          h: 88,
          label: bait.name,
          sub: bait.cost ? '🪙 ' + bait.cost : '免费',
          variant: selected ? 'primary' : 'ghost',
          onClick: () => {
            save.set('bait', bait.id);
            audio.playSfx('click');
          }
        });
      });

      // 开钓
      ui.button({
        x: 50,
        y: 996,
        w: 620,
        h: 168,
        label: '开始钓鱼',
        variant: 'primary',
        radius: 46,
        onClick: () => {
          audio.playSfx('start');
          scenes.switchTo('fishing', { spotId: save.get('spot', 'pond') });
        }
      });

      ui.button({
        x: 40,
        y: 1184,
        w: 200,
        h: 70,
        label: '图鉴',
        variant: 'ghost',
        onClick: () => scenes.switchTo('album', { from: 'menu' })
      });
      ui.button({
        x: 260,
        y: 1184,
        w: 200,
        h: 70,
        label: '钓友榜',
        variant: 'ghost',
        onClick: () => {
          this.boardOpen = true;
        }
      });
      ui.button({
        x: 480,
        y: 1184,
        w: 200,
        h: 70,
        label: save.get('muted') ? '声音关' : '声音开',
        variant: 'ghost',
        onClick: () => {
          const next = !save.get('muted');
          save.set('muted', next);
          audio.setMuted(next);
        }
      });

      ui.handle(input, audio);
    }

    render(ctx) {
      const save = this.deps.save;
      const data = GW.DATA;

      // 背景：优先用池塘实景图，铺满整屏并加柔光蒙版保证卡片可读
      const bgImg = this.deps.assets.img('bg-pond');
      if (bgImg) {
        const sc = H / bgImg.height;
        const bw = bgImg.width * sc;
        ctx.drawImage(bgImg, (W - bw) / 2, 0, bw, H);
        const veil = ctx.createLinearGradient(0, 0, 0, H);
        veil.addColorStop(0, 'rgba(232,248,255,0.28)');
        veil.addColorStop(0.3, 'rgba(255,252,240,0.52)');
        veil.addColorStop(0.72, 'rgba(255,250,232,0.42)');
        veil.addColorStop(1, 'rgba(255,246,220,0.5)');
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, W, H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#8FD8F7');
        g.addColorStop(0.32, '#C9EEFF');
        g.addColorStop(0.6, '#6FC94A');
        g.addColorStop(0.78, '#3FC0DB');
        g.addColorStop(1, '#1E7FA6');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        ctx.beginPath();
        ctx.arc(600, 90, 54, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,244,180,0.95)';
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < 3; i += 1) {
          const x = ((i * 300 + this.t * 8) % (W + 200)) - 100;
          const y = 60 + i * 34;
          ctx.beginPath();
          ctx.arc(x, y, 26, 0, Math.PI * 2);
          ctx.arc(x + 30, y - 10, 20, 0, Math.PI * 2);
          ctx.arc(x + 56, y + 4, 22, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#7FCB6A';
        ctx.beginPath();
        ctx.moveTo(0, 520);
        ctx.quadraticCurveTo(180, 400, 380, 510);
        ctx.quadraticCurveTo(560, 430, 720, 512);
        ctx.lineTo(W, 560);
        ctx.lineTo(0, 560);
        ctx.closePath();
        ctx.fill();
      }

      // 顶部资源条
      GW.draw.chip(ctx, 24, 20, 300, 64, '🪙 ' + save.get('coins', 0), { size: 32 });
      const dex = save.get('dex', {});
      GW.draw.chip(ctx, 352, 20, 344, 64, '📖 图鉴 ' + Object.keys(dex).length + '/36', {
        size: 26,
        top: 'rgba(255,255,255,0.92)',
        bottom: 'rgba(224,242,252,0.92)',
        rimTop: '#FFFFFF',
        rimBottom: '#9CC6DA'
      });

      // 标题
      GW.draw.banner(ctx, 110, 116, 500, 92, '疯狂的阿柴钓鱼佬', { size: 46 });
      GW.draw.text(ctx, '阿柴说：一条都不许跑', W / 2, 248, {
        size: 22,
        align: 'center',
        color: '#0F5A78',
        weight: 700,
        shadow: false
      });

      // 钓点卡
      const spots = save.get('spots', ['pond']);
      const current = save.get('spot', 'pond');
      data.SPOTS.forEach((spot, i) => {
        const y = 286 + i * 160;
        const unlocked = spots.includes(spot.id);
        const isCurrent = current === spot.id;

        GW.draw.panel(ctx, 40, y, 640, 150, {
          radius: 28,
          top: isCurrent ? '#FFFBEA' : '#FFF3D6',
          bottom: isCurrent ? '#FFE9B0' : '#F0D9A8'
        });
        if (isCurrent) {
          ctx.strokeStyle = '#FFB221';
          ctx.lineWidth = 6;
          GW.draw.roundRect(ctx, 46, y + 6, 628, 138, 24);
          ctx.stroke();
        }

        // 钓点小景预览
        this.drawSpotThumb(ctx, 62, y + 22, 110, 106, spot, unlocked);

        GW.draw.text(ctx, spot.name, 196, y + 62, {
          size: 34,
          color: unlocked ? '#3A2412' : 'rgba(58,36,18,0.45)',
          weight: 900,
          shadow: false
        });
        GW.draw.text(ctx, spot.tagline, 196, y + 96, {
          size: 20,
          color: unlocked ? 'rgba(58,36,18,0.7)' : 'rgba(58,36,18,0.4)',
          shadow: false
        });

        if (unlocked) {
          GW.draw.text(ctx, isCurrent ? '● 当前钓点' : '已解锁', 196, y + 128, {
            size: 22,
            color: isCurrent ? '#D96A00' : '#4E7F3A',
            weight: 800,
            shadow: false
          });
        } else {
          GW.draw.text(ctx, '🔒 解锁 🪙' + spot.cost, 196, y + 128, {
            size: 22,
            color: '#C2531A',
            weight: 800,
            shadow: false
          });
          ctx.fillStyle = 'rgba(24,42,66,0.16)';
          GW.draw.roundRect(ctx, 40, y, 640, 150, 28);
          ctx.fill();
        }
      });

      // 鱼竿条
      const rodLevel = save.get('rodLevel', 1);
      const rod = data.RODS[rodLevel - 1];
      const nextRod = data.RODS[rodLevel];
      GW.draw.panel(ctx, 40, 772, 640, 96, { radius: 24 });
      GW.draw.text(ctx, '🎣 ' + rod.name, 70, 816, { size: 30, color: '#3A2412', weight: 900, shadow: false });
      GW.draw.text(
        ctx,
        nextRod ? 'Lv.' + rod.level + ' → 升级后收线 +' + Math.round((nextRod.reel - 1) * 100) + '%' : 'Lv.5 顶级鱼竿',
        70,
        848,
        { size: 18, color: 'rgba(58,36,18,0.65)', shadow: false }
      );

      // 阿柴在标题旁贱兮兮地站台（呼吸 + 轻微摆动，不投地面影子）
      const menuPose = GW.mascot.poseFor('aim', this.t, {
        extra: { bob: Math.sin(this.t * 1.8) * 4, sway: Math.sin(this.t * 1.3) * 0.02 }
      });
      GW.mascot.drawMascot(ctx, {
        x: 654,
        y: 262,
        s: 0.5,
        expr: this.t % 6 < 4 ? 'sneaky' : 'joy',
        pose: menuPose,
        shadow: false
      });

      this.deps.ui.draw(ctx);

      if (this.noticeT > 0) {
        const a = Math.min(1, this.noticeT);
        GW.draw.panel(ctx, 160, 1150, 400, 60, { radius: 30 });
        GW.draw.text(ctx, this.notice, 360, 1186, {
          size: 22,
          align: 'center',
          color: `rgba(58,36,18,${a})`,
          weight: 800,
          shadow: false
        });
      }

      if (this.boardOpen) this.drawBoard(ctx);
    }

    drawSpotThumb(ctx, x, y, w, h, spot, unlocked) {
      const data = GW.DATA;
      const bgImg = this.deps.assets.img('bg-' + spot.id);
      ctx.save();
      GW.draw.roundRect(ctx, x, y, w, h, 18);
      ctx.clip();

      if (bgImg) {
        const sh = bgImg.height * 0.46;
        const sy = bgImg.height * 0.12;
        const sw = sh * (w / h);
        const sx = (bgImg.width - sw) * 0.18;
        ctx.drawImage(bgImg, sx, sy, sw, sh, x, y, w, h);
      } else {
        const sky = ctx.createLinearGradient(0, y, 0, y + h * 0.55);
        sky.addColorStop(0, spot.sky[0]);
        sky.addColorStop(1, spot.sky[1]);
        ctx.fillStyle = sky;
        ctx.fillRect(x, y, w, h * 0.55);

        const water = ctx.createLinearGradient(0, y + h * 0.45, 0, y + h);
        water.addColorStop(0, spot.waterTop);
        water.addColorStop(1, spot.waterBottom);
        ctx.fillStyle = water;
        ctx.fillRect(x, y + h * 0.45, w, h);

        ctx.fillStyle = spot.hill;
        ctx.beginPath();
        ctx.ellipse(x + w * 0.3, y + h * 0.48, w * 0.42, h * 0.22, 0, Math.PI, 0);
        ctx.fill();
      }

      // 小鱼剪影标出这个钓点的代表鱼
      const sample = data.FISH.find((f) => f.spot === spot.id);
      if (sample) {
        GW.fishArt.drawFish(ctx, sample, x + w * 0.42, y + h * 0.72, 15, {
          alpha: 0.95,
          expr: 'idle',
          wag: Math.sin(this.t * 2) * 0.3
        });
      }

      if (!unlocked) {
        ctx.fillStyle = 'rgba(20,36,58,0.42)';
        ctx.fillRect(x, y, w, h);
      }

      ctx.strokeStyle = 'rgba(58,36,18,0.35)';
      ctx.lineWidth = 3;
      GW.draw.roundRect(ctx, x, y, w, h, 18);
      ctx.stroke();
      ctx.restore();
    }

    drawBoard(ctx) {
      const save = this.deps.save;
      const best = save.get('best', { weight: 0, name: '' });
      const rows = this.boardRows.concat([{ key: 'me', name: '我（阿柴）', w: best.weight, line: best.name ? '最高纪录：' + best.name : '还没有纪录', me: true }]);
      rows.sort((a, b) => b.w - a.w);

      ctx.fillStyle = 'rgba(10,26,40,0.62)';
      ctx.fillRect(0, 0, W, H);

      GW.draw.panel(ctx, 40, 96, 640, 1180, { radius: 34, top: '#FFF9EA', bottom: '#FFE7BE' });
      GW.draw.banner(ctx, 170, 60, 380, 96, '钓友榜', { size: 50 });
      GW.draw.text(ctx, '本周最大单条鱼 · 单位 kg', 360, 196, {
        size: 22,
        align: 'center',
        color: 'rgba(58,36,18,0.65)',
        shadow: false
      });

      rows.forEach((r, i) => {
        const y = 226 + i * 96;
        const rank = i + 1;
        const mine = r.me;
        GW.draw.roundRect(ctx, 66, y, 588, 84, 20);
        ctx.fillStyle = mine ? '#FFE08A' : i % 2 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)';
        ctx.fill();
        ctx.strokeStyle = mine ? '#E8901A' : 'rgba(58,36,18,0.12)';
        ctx.lineWidth = mine ? 4 : 2;
        ctx.stroke();

        GW.draw.text(ctx, rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank), 108, y + 56, {
          size: rank <= 3 ? 34 : 26,
          align: 'center',
          color: '#3A2412',
          weight: 900,
          shadow: false
        });
        GW.draw.text(ctx, r.name, 150, y + 40, {
          size: 26,
          color: mine ? '#8A3A00' : '#3A2412',
          weight: 900,
          shadow: false
        });
        GW.draw.text(ctx, r.line, 150, y + 68, {
          size: 17,
          color: 'rgba(58,36,18,0.6)',
          shadow: false
        });
        GW.draw.text(ctx, r.w.toFixed(1), 630, y + 54, {
          size: 34,
          align: 'right',
          color: mine ? '#C2531A' : '#1F6A8A',
          weight: 900,
          shadow: false
        });
      });

      this.deps.ui.draw(ctx);
    }
  }

  GW.MenuScene = MenuScene;
})();
