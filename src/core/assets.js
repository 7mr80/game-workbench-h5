/* 资源加载：图片与音频统一清单加载，带进度回调；单个资源失败不阻塞整局 */
(function () {
  const GW = window.GW;

  class Assets {
    constructor() {
      this.images = {};
      this.audio = {};
      this.failed = [];
    }

    loadImage(item) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.images[item.id] = img;
          resolve(true);
        };
        img.onerror = () => {
          this.failed.push(item.src);
          resolve(false);
        };
        img.src = item.src;
      });
    }

    loadAudio(item) {
      return new Promise((resolve) => {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.src = item.src;
        const done = () => {
          this.audio[item.id] = el;
          resolve(true);
        };
        el.addEventListener('canplaythrough', done, { once: true });
        el.addEventListener('error', () => {
          this.failed.push(item.src);
          resolve(false);
        }, { once: true });
        setTimeout(done, 4000);
      });
    }

    async loadAll(manifest, onProgress) {
      const list = manifest || [];
      let done = 0;
      const total = list.length || 1;
      const tasks = list.map((item) => {
        const task = item.type === 'audio' ? this.loadAudio(item) : this.loadImage(item);
        return task.then((ok) => {
          done += 1;
          if (onProgress) onProgress(done / total, item, ok);
        });
      });
      await Promise.all(tasks);
      return { total, failed: this.failed.length };
    }

    img(id) {
      return this.images[id] || null;
    }

    /** 返回一个可独立播放的音频实例，便于同时叠加多个音效 */
    snd(id) {
      const base = this.audio[id];
      if (!base) return null;
      const clone = base.cloneNode(true);
      clone.volume = base.volume;
      return clone;
    }
  }

  GW.Assets = Assets;
})();
