/* 鱼获：3D 黏土精灵（oval / long / round 三种体型）+ 按鱼种颜色实时染色
   用法：GW.fishArt.drawFish(ctx, fish, x, y, r, { dir, alpha, silhouette, wag, expr, glow })
   其中 r 为鱼身垂直半高。资源缺失时回退为手绘椭圆，保证不白屏。 */
(function () {
  const GW = window.GW;

  const tintCache = {};
  const silCache = {};

  function makeCanvas(img) {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    return c;
  }

  function tinted(img, fish) {
    const color = fish.color || '#C9D8B8';
    const accent = fish.accent || color;
    const key = img.src + '|' + color + '|' + accent;
    if (tintCache[key]) return tintCache[key];

    const c = makeCanvas(img);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'multiply';
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, color);
    grad.addColorStop(0.6, color);
    grad.addColorStop(1, accent);
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0);
    tintCache[key] = c;
    return c;
  }

  function silhouette(img) {
    const key = img.src;
    if (silCache[key]) return silCache[key];
    const c = makeCanvas(img);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#33424B';
    g.fillRect(0, 0, c.width, c.height);
    silCache[key] = c;
    return c;
  }

  const fishArt = {
    images: {},
    setImages(map) {
      this.images = map || {};
    },
    drawFish(ctx, fish, x, y, r, opts) {
      const o = opts || {};
      if (!fish) return;
      const shape = fish.shape || 'oval';
      const img = this.images['fish-' + shape] || this.images['fish-oval'];

      ctx.save();
      ctx.globalAlpha = (o.alpha === undefined ? 1 : o.alpha) * (ctx.globalAlpha || 1);
      ctx.translate(x, y);
      if (o.dir === -1) ctx.scale(-1, 1);
      if (o.wag) ctx.rotate(o.wag * 0.22);
      if (o.expr === 'dead') ctx.rotate(Math.PI);

      let w;
      let h = r * 2;
      if (img) {
        w = (h * img.width) / img.height;
        if (o.maxW && w > o.maxW) {
          w = o.maxW;
          h = (w * img.height) / img.width;
        }
        if (o.glow) {
          const gw = Math.max(w, h) * 0.85;
          const rg = ctx.createRadialGradient(0, 0, gw * 0.35, 0, 0, gw);
          const rc = (GW.DATA.RARITY[fish.rarity] || { color: '#FFC94D' }).color;
          rg.addColorStop(0, 'rgba(255,240,170,0.55)');
          rg.addColorStop(0.55, 'rgba(255,214,86,0.28)');
          rg.addColorStop(1, 'rgba(255,214,86,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(0, 0, gw, 0, Math.PI * 2);
          ctx.fill();
        }
        const src = o.silhouette ? silhouette(img) : tinted(img, fish);
        ctx.drawImage(src, -w / 2, -h / 2, w, h);
      } else {
        // 兜底手绘
        w = h * 1.7;
        ctx.beginPath();
        ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = o.silhouette ? '#33424B' : fish.color || '#C9D8B8';
        ctx.fill();
        ctx.strokeStyle = '#2A2018';
        ctx.lineWidth = Math.max(2, r * 0.09);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  GW.fishArt = fishArt;
})();
