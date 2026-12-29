/* 图鉴（竖屏）：按钓点筛选，未解锁显示剪影 */
(function () {
  const GW = window.GW;

  const W = 720;
  const H = 1280;

  class AlbumScene {
    enter(params) {
      const p = params || {};
      this.from = p.from || 'menu';
      this.filter = 'all';
      this.page = 0;
      this.t = 0;
    }

    listOf(filter) {
      const data = GW.DATA;
      const dex = this.deps.save.get('dex', {});
      return data.FISH
        .map((f, i) => ({ f, i, got: !!dex[f.id] }))
        .filter((it) => filter === 'all' || it.f.spot === filter)
        .sort((a, b) => (a.got === b.got ? a.i - b.i : a.got ? -1 : 1))
        .map((it) => it.f);
    }

    update(dt, input) {
      this.t += dt;
      const { ui, audio, scenes, save } = this.deps;
      const data = GW.DATA;

      ui.begin();

      ui.button({
        x: 24,
        y: 24,
        w: 150,
        h: 72,
        label: '← 返回',
        variant: 'ghost',
        onClick: () => scenes.switchTo('menu')
      });

      const tabs = [{ id: 'all', short: '全部' }].concat(data.SPOTS.map((s) => ({ id: s.id, short: s.short })));
      tabs.forEach((tab, i) => {
        ui.button({
          x: 30 + i * 166,
          y: 124,
          w: 158,
          h: 64,
          label: tab.short,
          variant: this.filter === tab.id ? 'gold' : 'ghost',
          onClick: () => {
            this.filter = tab.id;
            this.page = 0;
            audio.playSfx('click');
          }
        });
      });

      const total = this.listOf(this.filter).length;
      const pages = Math.max(1, Math.ceil(total / 12));
      if (this.page >= pages) this.page = pages - 1;
      if (pages > 1) {
        ui.button({
          x: 30,
          y: 1136,
          w: 170,
          h: 84,
          label: '上一页',
          variant: 'ghost',
          disabled: this.page === 0,
          onClick: () => {
            this.page = Math.max(0, this.page - 1);
          }
        });
        ui.button({
          x: 520,
          y: 1136,
          w: 170,
          h: 84,
          label: '下一页',
          variant: 'ghost',
          disabled: this.page >= pages - 1,
          onClick: () => {
            this.page = Math.min(pages - 1, this.page + 1);
          }
        });
      }

      ui.handle(input, audio);
    }

    render(ctx) {
      const save = this.deps.save;
      const data = GW.DATA;
      const dex = save.get('dex', {});
      const caught = Object.keys(dex).length;

      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#8FD8F7');
      g.addColorStop(0.5, '#D6F1FF');
      g.addColorStop(1, '#BFE7F7');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // 水纹装饰
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i += 1) {
        const y = 120 + i * 150 + Math.sin(this.t + i) * 6;
        ctx.beginPath();
        ctx.moveTo(-20, y);
        ctx.quadraticCurveTo(360, y + 20, 740, y);
        ctx.stroke();
      }

      GW.draw.banner(ctx, 200, 20, 320, 80, '鱼类图鉴', { size: 40 });
      GW.draw.chip(ctx, 536, 24, 160, 72, caught + ' / 36', { size: 30 });

      const list = this.listOf(this.filter).slice(this.page * 12, this.page * 12 + 12);

      list.forEach((fish, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 30 + col * 340;
        const y = 210 + row * 152;
        const entry = dex[fish.id];
        const rarity = data.RARITY[fish.rarity];

        GW.draw.panel(ctx, x, y, 320, 140, { radius: 22 });

        // 稀有度侧条
        GW.draw.roundRect(ctx, x + 6, y + 12, 10, 116, 5);
        ctx.fillStyle = entry ? rarity.color : 'rgba(120,130,140,0.35)';
        ctx.fill();

        GW.fishArt.drawFish(ctx, fish, x + 86, y + 72, 40, {
          maxW: 104,
          dir: -1,
          silhouette: !entry,
          expr: 'idle',
          wag: entry ? Math.sin(this.t * 2 + i) * 0.18 : 0,
          glow: entry && (fish.rarity === 'legend' || fish.rarity === 'epic')
        });

        GW.draw.text(ctx, entry ? fish.name : '? ? ?', x + 156, y + 54, {
          size: entry ? 26 : 30,
          color: entry ? '#3A2412' : 'rgba(58,36,18,0.32)',
          weight: 900,
          shadow: false
        });
        GW.draw.text(ctx, entry ? rarity.name + ' · ' + fish.price + ' 币/kg' : '还没见过这条', x + 156, y + 86, {
          size: 18,
          color: entry ? rarity.color : 'rgba(58,36,18,0.3)',
          weight: 700,
          shadow: false
        });
        GW.draw.text(
          ctx,
          entry ? '×' + entry.count + ' · 最大 ' + entry.best.toFixed(1) + 'kg' : '',
          x + 156,
          y + 112,
          { size: 17, color: 'rgba(58,36,18,0.6)', shadow: false }
        );
      });

      this.deps.ui.draw(ctx);

      const total = this.listOf(this.filter).length;
      const pages = Math.max(1, Math.ceil(total / 12));
      GW.draw.text(ctx, '共 ' + total + ' 条 · 第 ' + (this.page + 1) + '/' + pages + ' 页', W / 2, 1188, {
        size: 20,
        align: 'center',
        color: 'rgba(15,80,110,0.75)',
        weight: 700,
        shadow: false
      });
    }
  }

  GW.AlbumScene = AlbumScene;
})();

