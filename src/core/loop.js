/* 固定步长主循环：逻辑按 60 Hz 推进，渲染跟随屏幕刷新率 */
(function () {
  const GW = window.GW;

  class Loop {
    constructor(options) {
      const opts = options || {};
      this.step = opts.step || 1 / 60;
      this.maxSteps = opts.maxSteps || 5;
      this.update = opts.update || function () {};
      this.render = opts.render || function () {};
      this.running = false;
      this.paused = false;
      this._acc = 0;
      this._last = 0;
      this._rafId = 0;
      this.fps = 60;
      this._frames = 0;
      this._fpsAt = 0;
      this._tick = this._tick.bind(this);
      this._onVisibility = this._onVisibility.bind(this);
      document.addEventListener('visibilitychange', this._onVisibility);
    }

    start() {
      if (this.running) return;
      this.running = true;
      this._last = performance.now();
      this._acc = 0;
      this._rafId = requestAnimationFrame(this._tick);
    }

    stop() {
      this.running = false;
      cancelAnimationFrame(this._rafId);
    }

    pause() {
      this.paused = true;
    }

    resume() {
      if (!this.paused) return;
      this.paused = false;
      this._last = performance.now();
      this._acc = 0;
    }

    _onVisibility() {
      // 切到后台时暂停逻辑，避免回来时一次性补算大量帧
      if (document.hidden) this.pause();
      else this.resume();
    }

    _tick(now) {
      if (!this.running) return;
      const dt = Math.min((now - this._last) / 1000, 0.25);
      this._last = now;

      if (!this.paused) {
        this._acc += dt;
        let steps = 0;
        while (this._acc >= this.step && steps < this.maxSteps) {
          this.update(this.step, dt);
          this._acc -= this.step;
          steps += 1;
        }
        if (steps === this.maxSteps) this._acc = 0;
      }

      this.render(dt);

      this._frames += 1;
      if (now - this._fpsAt > 500) {
        this.fps = Math.round((this._frames * 1000) / (now - this._fpsAt));
        this._frames = 0;
        this._fpsAt = now;
      }

      this._rafId = requestAnimationFrame(this._tick);
    }
  }

  GW.Loop = Loop;
})();
