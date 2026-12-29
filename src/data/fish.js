/* 游戏数据表：钓点 / 鱼种 / 鱼竿 / 鱼饵 / 稀有度
   改这里就能调平衡，代码不写死数值 */
(function () {
  const GW = window.GW;

  const RARITY = {
    common: { key: 'common', name: '普通', color: '#8ED2E0', rank: 0 },
    rare: { key: 'rare', name: '稀有', color: '#4FB8F2', rank: 1 },
    epic: { key: 'epic', name: '史诗', color: '#B276F5', rank: 2 },
    legend: { key: 'legend', name: '传说', color: '#FFC24D', rank: 3 }
  };

  const SPOTS = [
    {
      id: 'pond',
      name: '阿柴的池塘',
      short: '池塘',
      tagline: '水浅鱼多，先练手',
      cost: 0,
      sky: ['#8FD8F7', '#C6ECFF', '#EAF9FF'],
      waterTop: '#3FC0DB',
      waterBottom: '#1E7FA6',
      grass: '#6FC94A',
      grassDark: '#3E8F2A',
      hill: '#7FCB6A',
      wood: '#B4763E',
      weights: { common: 66, rare: 26, epic: 7, legend: 1 },
      stage: { ax: 152, ay: 792, as: 0.95, tipX: 556, tipY: 300, castX: 476, castY: 470 }
    },
    {
      id: 'river',
      name: '急流小河',
      short: '小河',
      tagline: '水急鱼猛，手感更硬',
      cost: 300,
      sky: ['#A6E4FF', '#D8F3FF', '#F7FEFF'],
      waterTop: '#41B7D8',
      waterBottom: '#176A92',
      grass: '#7BD155',
      grassDark: '#3F9130',
      hill: '#69C08F',
      wood: '#A96B35',
      weights: { common: 50, rare: 32, epic: 15, legend: 3 },
      stage: { ax: 120, ay: 806, as: 0.92, tipX: 560, tipY: 286, castX: 470, castY: 452 }
    },
    {
      id: 'harbor',
      name: '落日码头',
      short: '码头',
      tagline: '海风一起，巨物上门',
      cost: 800,
      sky: ['#FFD79A', '#FFE9C4', '#FFF7E2'],
      waterTop: '#48A9C9',
      waterBottom: '#15577A',
      grass: '#95C46A',
      grassDark: '#5A8A3C',
      hill: '#D79A6A',
      wood: '#8E5A2E',
      weights: { common: 34, rare: 34, epic: 24, legend: 8 },
      stage: { ax: 130, ay: 800, as: 0.95, tipX: 566, tipY: 296, castX: 486, castY: 456 }
    }
  ];

  const RODS = [
    { level: 1, name: '竹竿', cost: 0, reel: 1.0, bite: 0, tension: 88, desc: '能用，但是真能弯' },
    { level: 2, name: '玻璃钢竿', cost: 150, reel: 1.15, bite: 0.05, tension: 90, desc: '收线明显快一截' },
    { level: 3, name: '碳素竿', cost: 400, reel: 1.3, bite: 0.1, tension: 92, desc: '腰力足，抗拉' },
    { level: 4, name: '竞技竿', cost: 900, reel: 1.5, bite: 0.15, tension: 94, desc: '专业选手的选择' },
    { level: 5, name: '传说·星海', cost: 1800, reel: 1.75, bite: 0.22, tension: 96, desc: '据说能钓上星星' }
  ];

  const BAITS = [
    { id: 'worm', name: '蚯蚓', cost: 0, rare: 1.0, desc: '免费，万能' },
    { id: 'dough', name: '面团', cost: 4, rare: 1.15, desc: '等口更快' },
    { id: 'glow', name: '发光饵', cost: 12, rare: 2.2, desc: '稀有鱼杀手' }
  ];

  function fish(id, name, spot, rarity, shape, color, accent, minW, maxW, price, desc, pattern) {
    return { id, name, spot, rarity, shape, color, accent, minW, maxW, price, desc, pattern: pattern || 'none', depth: rarity === 'common' ? 'near' : rarity === 'rare' ? 'mid' : 'deep' };
  }

  const FISH = [
    // ── 池塘 12 ──
    fish('p1', '小鲫鱼', 'pond', 'common', 'oval', '#C9D8B6', '#7FA05E', 0.2, 0.8, 8, '池塘里最不挑食的邻居'),
    fish('p2', '麦穗鱼', 'pond', 'common', 'long', '#D8CFA8', '#A89660', 0.05, 0.3, 8, '小到能当鱼饵'),
    fish('p3', '泥鳅', 'pond', 'common', 'long', '#B79A6A', '#7A5E36', 0.05, 0.25, 8, '滑得像抹了油'),
    fish('p4', '黄颡鱼', 'pond', 'common', 'oval', '#E0B45A', '#9C6C1E', 0.2, 0.7, 8, '背上有刺，别用手抓'),
    fish('p5', '鲤鱼', 'pond', 'common', 'oval', '#E8C27A', '#B77B32', 0.8, 3.2, 9, '池塘里的老油条'),
    fish('p6', '草鱼', 'pond', 'rare', 'long', '#A9C48E', '#5E8146', 1.2, 4.5, 26, '吃草吃到一半被钓上岸'),
    fish('p7', '鳊鱼', 'pond', 'rare', 'round', '#CDD9E4', '#7D8FA3', 0.8, 2.6, 26, '扁得像一块铜板'),
    fish('p8', '黑鱼', 'pond', 'rare', 'long', '#5F6B57', '#2F382C', 1.0, 4.0, 26, '池塘霸王，牙口不好惹'),
    fish('p9', '罗非鱼', 'pond', 'rare', 'oval', '#9FB6A8', '#5A7568', 0.6, 2.2, 26, '看起来脾气很差'),
    fish('p10', '锦鲤', 'pond', 'epic', 'oval', '#FF9E5E', '#FFE0A8', 1.5, 5.0, 60, '据说摸一下运气会变好'),
    fish('p11', '老青鱼', 'pond', 'epic', 'long', '#7E8C8E', '#39474A', 3.0, 9.0, 60, '在池塘里住了二十年'),
    fish('p12', '金鳞鲤王', 'pond', 'legend', 'oval', '#FFD465', '#FF8231', 5.0, 14.0, 130, '池塘之神，出现必有异象'),

    // ── 小河 12 ──
    fish('r1', '白条', 'river', 'common', 'long', '#DCE6EA', '#94A7B0', 0.05, 0.3, 8, '成群结队，抢饵最快'),
    fish('r2', '马口鱼', 'river', 'common', 'long', '#C8D6C0', '#7A8E6C', 0.1, 0.5, 8, '嘴大得能吞下自己'),
    fish('r3', '溪石斑', 'river', 'common', 'oval', '#B9C4A8', '#6E7C58', 0.1, 0.6, 8, '躲在石头缝里装死'),
    fish('r4', '鲶鱼', 'river', 'common', 'long', '#8A8577', '#4A463C', 0.6, 2.5, 8, '两根胡须比身体还长'),
    fish('r5', '鲈鱼', 'river', 'rare', 'oval', '#A8B9A0', '#5F7355', 0.8, 3.5, 26, '又凶又香'),
    fish('r6', '鳜鱼', 'river', 'rare', 'oval', '#D9C08A', '#8E6E33', 0.6, 2.8, 26, '花纹像穿了迷彩'),
    fish('r7', '翘嘴', 'river', 'rare', 'long', '#CFDDE2', '#7E97A0', 1.0, 4.0, 26, '嘴巴永远朝上'),
    fish('r8', '军鱼', 'river', 'rare', 'long', '#93A38C', '#4E5F48', 1.2, 4.2, 26, '力气大得像在打仗'),
    fish('r9', '江团', 'river', 'epic', 'long', '#B9AC96', '#6E6250', 2.5, 8.0, 60, '无鳞，滑不留手'),
    fish('r10', '大青鱼', 'river', 'epic', 'long', '#7C8A88', '#374544', 4.0, 12.0, 60, '拉起来像挂了块石头'),
    fish('r11', '红尾鲶', 'river', 'epic', 'long', '#9A7B6A', '#D4583C', 3.0, 9.0, 60, '尾巴一抹血红'),
    fish('r12', '水老虎鳡鱼', 'river', 'legend', 'long', '#B3BFC0', '#556467', 6.0, 18.0, 130, '河里没有它不敢吃的'),

    // ── 码头 12 ──
    fish('h1', '沙丁鱼', 'harbor', 'common', 'long', '#C8D9E6', '#7C93A6', 0.05, 0.3, 8, '一网能捞一筐'),
    fish('h2', '小黄鱼', 'harbor', 'common', 'oval', '#F2D98A', '#C09A38', 0.2, 0.8, 8, '炸着吃最香'),
    fish('h3', '鲳鱼', 'harbor', 'common', 'round', '#D6DEE6', '#8A9AA8', 0.3, 1.2, 8, '扁得能当盘子'),
    fish('h4', '石斑', 'harbor', 'common', 'oval', '#B9A48E', '#6E5A46', 0.8, 3.0, 8, '躲在礁石里装石头'),
    fish('h5', '鱿鱼', 'harbor', 'rare', 'long', '#E0C8C0', '#B08A80', 0.3, 1.5, 26, '上来就喷你一脸墨'),
    fish('h6', '带鱼', 'harbor', 'rare', 'long', '#DCE8EE', '#A2B4BE', 1.0, 4.0, 26, '银得反光'),
    fish('h7', '鲷鱼', 'harbor', 'rare', 'oval', '#F0B6A8', '#C2725C', 0.6, 2.6, 26, '红得像刚出锅'),
    fish('h8', '鲅鱼', 'harbor', 'rare', 'long', '#A6BCCB', '#5C7688', 1.5, 5.0, 26, '游速能追船'),
    fish('h9', '金枪鱼', 'harbor', 'epic', 'long', '#7C9CBE', '#33506E', 6.0, 20.0, 60, '一条能抵一船小鱼'),
    fish('h10', '大章鱼', 'harbor', 'epic', 'round', '#C2757E', '#8A3E48', 4.0, 14.0, 60, '八只手都想抢你的竿'),
    fish('h11', '旗鱼', 'harbor', 'epic', 'long', '#8FA8C8', '#4A6280', 8.0, 25.0, 60, '背鳍像一面旗'),
    fish('h12', '蓝鳍龙王', 'harbor', 'legend', 'long', '#5E86B8', '#20365A', 15.0, 45.0, 130, '海钓人的终极梦想')
  ];

  function bySpot(spotId) {
    return FISH.filter((f) => f.spot === spotId);
  }

  function pickRarity(spotId, opts) {
    const spot = SPOTS.find((s) => s.id === spotId) || SPOTS[0];
    const o = opts || {};
    const w = Object.assign({}, spot.weights);
    const rare = o.rareMult || 1;
    w.rare *= rare;
    w.epic *= rare;
    w.legend *= rare;
    if (o.perfect) {
      w.epic *= 1.15;
      w.legend *= 1.15;
    }
    const total = w.common + w.rare + w.epic + w.legend;
    let roll = Math.random() * total;
    if (roll < w.common) return 'common';
    roll -= w.common;
    if (roll < w.rare) return 'rare';
    roll -= w.rare;
    if (roll < w.epic) return 'epic';
    return 'legend';
  }

  function rollFish(spotId, opts) {
    const rarity = pickRarity(spotId, opts);
    const pool = bySpot(spotId).filter((f) => f.rarity === rarity);
    const list = pool.length ? pool : bySpot(spotId);
    const f = list[Math.floor(Math.random() * list.length)];
    const weight = +(f.minW + Math.random() * (f.maxW - f.minW)).toFixed(2);
    return { fish: f, weight, price: Math.round(weight * f.price) };
  }

  GW.DATA = { RARITY, SPOTS, RODS, BAITS, FISH, bySpot, rollFish, pickRarity };
})();


