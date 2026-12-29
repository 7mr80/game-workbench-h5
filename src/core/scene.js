/* 场景管理：注册、切换、生命周期，切场景时清空 UI 层避免旧按钮残留 */
(function () {
  const GW = window.GW;

  class SceneManager {
    constructor(deps) {
      this.deps = deps;
      this.scenes = {};
      this.current = null;
      this.currentName = '';
      this.pending = null;
    }

    register(name, scene) {
      this.scenes[name] = scene;
      if (!scene.deps) scene.deps = this.deps;
      return this;
    }

    switchTo(name, params) {
      if (!this.scenes[name]) {
        console.warn('[scene] 未注册的场景：' + name);
        return;
      }
      this.pending = { name, params: params || {} };
    }

    _applyPending() {
      if (!this.pending) return;
      const { name, params } = this.pending;
      this.pending = null;
      if (this.current && this.current.exit) this.current.exit();
      this.deps.ui.begin();
      this.current = this.scenes[name];
      this.currentName = name;
      if (this.current.enter) this.current.enter(params);
    }

    update(dt, input) {
      this._applyPending();
      if (this.current && this.current.update) this.current.update(dt, input);
    }

    render(ctx) {
      if (this.current && this.current.render) this.current.render(ctx);
    }
  }

  GW.SceneManager = SceneManager;
})();
