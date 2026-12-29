/* 本地存档：localStorage + 版本号 + 默认值兜底，读写失败不影响游戏运行 */
(function () {
  const GW = window.GW;

  const DEFAULTS = {
    version: 3,
    coins: 150,
    rodLevel: 1,
    bait: 'worm',
    spot: 'pond',
    spots: ['pond'],
    dex: {},
    best: { weight: 0, name: '' },
    muted: false
  };

  class Save {
    constructor(key) {
      this.key = key || 'gameworkbench.save.v1';
      this.data = Object.assign({}, DEFAULTS, this._read());
    }

    _read() {
      try {
        const raw = window.localStorage.getItem(this.key);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return {};
        if (parsed.version !== DEFAULTS.version) {
          // 版本升级只保留确实存在的可迁移字段，缺的走默认值
          const keep = { muted: parsed.muted, coins: parsed.coins, rodLevel: parsed.rodLevel, dex: parsed.dex, spot: parsed.spot, spots: parsed.spots, bait: parsed.bait, best: parsed.best };
          return Object.fromEntries(Object.entries(keep).filter(([, v]) => v !== undefined));
        }
        return parsed;
      } catch (err) {
        console.warn('[save] 读取失败', err);
        return {};
      }
    }

    get(key, fallback) {
      return this.data[key] === undefined ? fallback : this.data[key];
    }

    set(key, value) {
      this.data[key] = value;
      this._write();
    }

    patch(obj) {
      Object.assign(this.data, obj);
      this._write();
    }

    _write() {
      try {
        window.localStorage.setItem(this.key, JSON.stringify(this.data));
      } catch (err) {
        console.warn('[save] 写入失败（可能是隐私模式）', err);
      }
    }

    reset() {
      this.data = Object.assign({}, DEFAULTS);
      this._write();
    }
  }

  GW.Save = Save;
})();
