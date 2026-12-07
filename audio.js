/**
 * GM CAR PARKING SIMULATOR — Web Audio API Procedural Sound Engine
 * Zero external audio dependencies: generates engine RPM harmonics, gear shifts,
 * tire screeches, dual-tone horn, brakes, collision impacts, and ambient city audio.
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.engineGain = null;
      this.osc1 = null;
      this.osc2 = null;
      this.engineFilter = null;
      this.tireGain = null;
      this.ambientGain = null;
      this.noiseBuffer = null;
      this.hornActive = false;
      this.hornNodes = null;
      this.volume = 0.75;
      this.initialized = false;
      this.engineType = 'i4';
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for tires, shifts & ambient wind
      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      // Engine Oscillators + Lowpass Filter
      this.osc1 = this.ctx.createOscillator();
      this.osc2 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc2.type = 'triangle';
      this.osc1.frequency.value = 55;
      this.osc2.frequency.value = 110;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 260;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.osc1.connect(this.engineFilter);
      this.osc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.osc1.start();
      this.osc2.start();

      // Tire Screech Loop
      const tireNoise = this.ctx.createBufferSource();
      tireNoise.buffer = this.noiseBuffer;
      tireNoise.loop = true;
      const tireFilter = this.ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.value = 1650;
      tireFilter.Q.value = 4.5;
      this.tireGain = this.ctx.createGain();
      this.tireGain.gain.value = 0;
      tireNoise.connect(tireFilter);
      tireFilter.connect(this.tireGain);
      this.tireGain.connect(this.masterGain);
      tireNoise.start();

      // Ambient City Soundscape
      const ambNoise = this.ctx.createBufferSource();
      ambNoise.buffer = this.noiseBuffer;
      ambNoise.loop = true;
      const ambFilter = this.ctx.createBiquadFilter();
      ambFilter.type = 'lowpass';
      ambFilter.frequency.value = 180;
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.035;
      ambNoise.connect(ambFilter);
      ambFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);
      ambNoise.start();

      this.initialized = true;
    }

    setVolume(val01) {
      this.volume = Math.max(0, Math.min(1, val01));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
      }
    }

    setEngineProfile(engineType) {
      this.engineType = engineType || 'i4';
      if (!this.initialized) return;
      if (this.engineType === 'ev_hybrid') {
        this.osc1.type = 'sine';
        this.osc2.type = 'triangle';
      } else if (this.engineType.includes('v8')) {
        this.osc1.type = 'sawtooth';
        this.osc2.type = 'sawtooth';
      } else {
        this.osc1.type = 'sawtooth';
        this.osc2.type = 'triangle';
      }
    }

    updateDriving(active, rpm = 850, throttle = 0, slipRatio = 0, speedKmh = 0, braking = false) {
      if (!this.initialized) return;
      const now = this.ctx.currentTime;

      if (!active) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        this.tireGain.gain.setTargetAtTime(0, now, 0.05);
        return;
      }

      const isEV = this.engineType === 'ev_hybrid';
      const isV8 = this.engineType.includes('v8');
      const baseHz = isEV ? 95 : (isV8 ? 38 : 50);
      const rpmRatio = Math.max(0.1, rpm / 7000);
      const freq = baseHz + rpmRatio * (isEV ? 420 : 185);

      this.osc1.frequency.setTargetAtTime(freq, now, 0.04);
      this.osc2.frequency.setTargetAtTime(isV8 ? freq * 1.5 : freq * 2.0, now, 0.04);
      this.engineFilter.frequency.setTargetAtTime(190 + rpmRatio * 950 + throttle * 420, now, 0.05);
      this.engineGain.gain.setTargetAtTime((isEV ? 0.06 : 0.11) + throttle * 0.08, now, 0.06);

      // Tire screech on drift/slip or hard braking at speed
      const brakeScreech = (braking && speedKmh > 35) ? 0.25 : 0;
      const screechLevel = Math.min(0.18, Math.max(0, (slipRatio - 0.28) * 0.24 + brakeScreech));
      this.tireGain.gain.setTargetAtTime(screechLevel, now, 0.04);
    }

    playShift() {
      if (!this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playImpact(intensity = 0.5) {
      if (!this.initialized || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.min(0.45, intensity * 0.45), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.25);
    }

    setHorn(on) {
      if (!this.initialized) return;
      if (on && !this.hornActive) {
        this.hornActive = true;
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o1.type = 'sawtooth';
        o2.type = 'sawtooth';
        o1.frequency.value = 392; // G4
        o2.frequency.value = 493.88; // B4
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 1400;
        g.gain.value = 0.14;
        o1.connect(flt);
        o2.connect(flt);
        flt.connect(g);
        g.connect(this.masterGain);
        o1.start();
        o2.start();
        this.hornNodes = { o1, o2, g };
      } else if (!on && this.hornActive) {
        this.hornActive = false;
        if (this.hornNodes) {
          this.hornNodes.o1.stop();
          this.hornNodes.o2.stop();
          this.hornNodes = null;
        }
      }
    }
  }

  window.GMSim.SoundEngine = SoundEngine;
})();
