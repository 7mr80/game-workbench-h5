/* 通用工具：与引擎无关的小函数集合 */
(function () {
  const GW = (window.GW = window.GW || {});

  GW.util = {
    clamp(v, min, max) {
      return v < min ? min : v > max ? max : v;
    },
    lerp(a, b, t) {
      return a + (b - a) * t;
    },
    rand(min, max) {
      return min + Math.random() * (max - min);
    },
    randInt(min, max) {
      return Math.floor(min + Math.random() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(Math.random() * list.length)];
    },
    dist(x1, y1, x2, y2) {
      return Math.hypot(x1 - x2, y1 - y2);
    },
    easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    },
    easeOutBack(t) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    formatScore(n) {
      return String(Math.max(0, Math.round(n))).padStart(4, '0');
    },
    formatTime(sec) {
      const s = Math.max(0, Math.ceil(sec));
      return s + 's';
    }
  };
})();
