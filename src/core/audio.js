/* 音频总线：BGM / SFX 分轨、静音持久化。
   零素材也能出声 —— 先用 WebAudio 合成占位音效和占位 BGM，正式素材到位后换成文件即可。 */
(function () {
  const GW = window.GW;

  const SFX_PRESETS = {
    click: { type: 'sine', from: 660, to: 880, dur: 0.06, gain: 0.18 },
    start: { type: 'triangle', from: 523, to: 784, dur: 0.18, gain: 0.22, arp: [0, 0.08, 0.16] },
    catch: { type: 'square', from: 520, to: 300, dur: 0.1, gain: 0.2 },
    miss: { type: 'sawtooth', from: 260, to: 90, dur: 0.22, gain: 0.16 },
    over: { type: 'triangle', from: 440, to: 110, dur: 0.55, gain: 0.2 },
    // 钓鱼玩法
    swing: { type: 'sine', from: 920, to: 240, dur: 0.16, gain: 0.12 },
    splash: { type: 'triangle', from: 340, to: 120, dur: 0.2, gain: 0.14 },
    bite: { type: 'square', from: 900, to: 640, dur: 0.09, gain: 0.2 },
    hook: { type: 'sawtooth', from: 300, to: 760, dur: 0.13, gain: 0.16 },
    reel: { type: 'square', from: 1280, to: 980, dur: 0.035, gain: 0.045 },
    break: { type: 'sawtooth', from: 620, to: 60, dur: 0.3, gain: 0.2 },
    win: { type: 'triangle', from: 523, to: 1046, dur: 0.16, gain: 0.2, arp: [0, 0.09, 0.18, 0.27] }
  };

  // 占位 BGM：A 小调五声音阶琶音 + 低音铺底，循环一小节推进
  const BGM_NOTES = [440, 523.25, 659.25, 587.33, 440, 392, 523.25, 329.63];
  const BGM_BASS = [110, 110, 98, 98, 87.31, 87.31, 98, 98];

  class AudioBus {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.bgmGain = null;
      this.sfxGain = null;
      this.muted = false;
      this.step = 0;
      this._bgmTimer = 0;
      this._nextNoteAt = 0;
      this._noiseBuffer = null;
      this.bgmPlaying = false;
    }

    /** 必须在用户第一次交互时调用（浏览器自动播放策略） */
    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.16;
      this.bgmGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master) {
        const t = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(t);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 1, t, 0.02);
      }
    }

    playSfx(name) {
      if (!this.ctx || this.muted) return;
      const preset = SFX_PRESETS[name];
      if (!preset) return;
      const t0 = this.ctx.currentTime;
      const offsets = preset.arp || [0];
      offsets.forEach((offset, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = t0 + offset;
        const dur = preset.dur;
        osc.type = preset.type;
        osc.frequency.setValueAtTime(preset.from, start);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, preset.to), start + dur);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(preset.gain, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + dur + 0.02);
        if (i === 0) this._playNoise(start, dur * 0.5, 0.05);
      });
    }

    _playNoise(start, dur, gainValue) {
      if (!this._noiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 0.3);
        const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        this._noiseBuffer = buffer;
      }
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      gain.gain.setValueAtTime(gainValue, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.buffer = this._noiseBuffer;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(start);
      src.stop(start + dur);
    }

    startBgm() {
      if (!this.ctx || this.bgmPlaying) return;
      this.bgmPlaying = true;
      this.step = 0;
      this._nextNoteAt = this.ctx.currentTime + 0.15;
      this._bgmTimer = setInterval(() => this._scheduleBgm(), 120);
      this._scheduleBgm();
    }

    stopBgm() {
      this.bgmPlaying = false;
      clearInterval(this._bgmTimer);
      this._bgmTimer = 0;
    }

    _scheduleBgm() {
      if (!this.ctx || !this.bgmPlaying) return;
      const stepDur = 0.28;
      while (this._nextNoteAt < this.ctx.currentTime + 0.4) {
        this._noteAt(this._nextNoteAt, this.step);
        this._nextNoteAt += stepDur;
        this.step = (this.step + 1) % BGM_NOTES.length;
      }
    }

    _noteAt(when, index) {
      const lead = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.value = BGM_NOTES[index];
      leadGain.gain.setValueAtTime(0.0001, when);
      leadGain.gain.exponentialRampToValueAtTime(0.5, when + 0.02);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.26);
      lead.connect(leadGain);
      leadGain.connect(this.bgmGain);
      lead.start(when);
      lead.stop(when + 0.3);

      if (index % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.value = BGM_BASS[index];
        bassGain.gain.setValueAtTime(0.0001, when);
        bassGain.gain.exponentialRampToValueAtTime(0.6, when + 0.03);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
        bass.connect(bassGain);
        bassGain.connect(this.bgmGain);
        bass.start(when);
        bass.stop(when + 0.55);
      }
    }
  }

  GW.AudioBus = AudioBus;
})();
