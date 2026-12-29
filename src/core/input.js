/* 输入层：键盘 + 鼠标 + 触屏（含左下角虚拟摇杆），统一映射到逻辑坐标 */
(function () {
  const GW = window.GW;

  class Input {
    constructor(canvas, opts) {
      const o = opts || {};
      this.canvas = canvas;
      this.width = o.logicalWidth || 1280;
      this.height = o.logicalHeight || 720;
      this.keys = new Set();
      this.pressedKeys = new Set();
      this.pointer = { x: 0, y: 0, down: false, pressed: false, released: false, touch: false, moved: false };
      this.joystick = { x: 0, y: 0, active: false, originX: 0, originY: 0, radius: 90 };
      this._dragPointerId = null;
      this._joyPointerId = null;
      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);
      this._onBlur = this._onBlur.bind(this);
      this.attach();
    }

    attach() {
      window.addEventListener('keydown', this._onKeyDown, { passive: false });
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    toLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((clientX - rect.left) / rect.width) * this.width,
        y: ((clientY - rect.top) / rect.height) * this.height
      };
    }

    _onKeyDown(e) {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
      if (!this.keys.has(code)) this.pressedKeys.add(code);
      this.keys.add(code);
    }

    _onKeyUp(e) {
      this.keys.delete(e.code);
    }

    _onBlur() {
      this.keys.clear();
      this.pointer.down = false;
      this.joystick.active = false;
      this.joystick.x = 0;
      this.joystick.y = 0;
    }

    _onPointerDown(e) {
      const p = this.toLogical(e.clientX, e.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.pressed = true;
      this.pointer.touch = e.pointerType === 'touch';

      // 左半屏偏下的触摸区域激活虚拟摇杆
      const isTouch = e.pointerType === 'touch';
      if (isTouch && p.x < this.width * 0.5 && this._joyPointerId === null) {
        this._joyPointerId = e.pointerId;
        this.joystick.active = true;
        this.joystick.originX = p.x;
        this.joystick.originY = p.y;
        this.joystick.x = 0;
        this.joystick.y = 0;
      }
    }

    _onPointerMove(e) {
      const p = this.toLogical(e.clientX, e.clientY);
      if (this.pointer.down) {
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this.pointer.moved = true;
      }
      if (this.joystick.active && e.pointerId === this._joyPointerId) {
        const dx = this.toLogical(e.clientX, e.clientY).x - this.joystick.originX;
        const dy = this.toLogical(e.clientX, e.clientY).y - this.joystick.originY;
        const len = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, len / this.joystick.radius);
        this.joystick.x = (dx / len) * k;
        this.joystick.y = (dy / len) * k;
      }
    }

    _onPointerUp(e) {
      if (e.pointerId === this._joyPointerId) {
        this._joyPointerId = null;
        this.joystick.active = false;
        this.joystick.x = 0;
        this.joystick.y = 0;
      }
      if (this.pointer.down) this.pointer.released = true;
      this.pointer.down = false;
    }

    isDown(code) {
      return this.keys.has(code);
    }

    wasPressed(code) {
      return this.pressedKeys.has(code);
    }

    axisX() {
      let v = 0;
      if (this.isDown('ArrowLeft') || this.isDown('KeyA')) v -= 1;
      if (this.isDown('ArrowRight') || this.isDown('KeyD')) v += 1;
      if (this.joystick.active) v += this.joystick.x;
      return GW.util.clamp(v, -1, 1);
    }

    /** 每帧末尾调用，清掉一次性状态 */
    endFrame() {
      this.pressedKeys.clear();
      this.pointer.pressed = false;
      this.pointer.released = false;
      this.pointer.moved = false;
    }
  }

  GW.Input = Input;
})();
