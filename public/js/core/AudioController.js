/**
 * AudioController — Native Web Audio API Sound Synthesizer
 * Generates immediate, latency-free feedback tones without external MP3 asset bloat.
 */

class AudioController {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  /**
   * Shared oscillator helper to synthesize shaped Web Audio tones cleanly.
   */
  _playTone({
    type = 'sine',
    freqStart,
    freqEnd = null,
    delay = 0,
    duration = 0.2,
    gainPeak = 0.25,
    filterFreq = null
  }) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const startTime = this.ctx.currentTime + delay;
    const stopTime = startTime + duration;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), stopTime);
    }

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.001, stopTime);

    if (filterFreq) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(stopTime + 0.01);
  }

  /**
   * Correct Answer: Bright ascending major chime (D5 -> F#5 -> A5 -> D6)
   */
  playSuccess() {
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      this._playTone({
        type: idx === notes.length - 1 ? 'triangle' : 'sine',
        freqStart: freq,
        delay: idx * 0.065,
        duration: idx === notes.length - 1 ? 0.38 : 0.2,
        gainPeak: 0.3
      });
    });
  }

  /**
   * Incorrect Answer: Noticeable two-pulse descending game buzzer
   */
  playError() {
    this._playTone({
      type: 'sawtooth',
      freqStart: 310,
      freqEnd: 220,
      delay: 0,
      duration: 0.18,
      gainPeak: 0.28,
      filterFreq: 950
    });
    this._playTone({
      type: 'sawtooth',
      freqStart: 245,
      freqEnd: 150,
      delay: 0.16,
      duration: 0.3,
      gainPeak: 0.3,
      filterFreq: 850
    });
  }

  /**
   * Time Expired: Distinct 3-step descending alarm
   */
  playTimeout() {
    const tones = [523.25, 392.0, 261.63];
    tones.forEach((freq, idx) => {
      this._playTone({
        type: 'square',
        freqStart: freq,
        freqEnd: freq * 0.88,
        delay: idx * 0.12,
        duration: 0.14,
        gainPeak: 0.22,
        filterFreq: 1200
      });
    });
  }

  /**
   * Timer Tick: Audible clock tick every second, escalating to an urgent warning beep in final 5s
   */
  playTick(isUrgent = false) {
    if (isUrgent) {
      this._playTone({
        type: 'triangle',
        freqStart: 1320,
        freqEnd: 1050,
        delay: 0,
        duration: 0.09,
        gainPeak: 0.26
      });
      this._playTone({
        type: 'sine',
        freqStart: 1567.98,
        delay: 0.08,
        duration: 0.09,
        gainPeak: 0.22
      });
      return;
    }

    this._playTone({
      type: 'triangle',
      freqStart: 960,
      freqEnd: 540,
      delay: 0,
      duration: 0.045,
      gainPeak: 0.14
    });
  }

  /**
   * Streak / Level Up: Celebratory 5-note ascending fanfare
   */
  playStreakBonus() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      this._playTone({
        type: idx >= 3 ? 'triangle' : 'sine',
        freqStart: freq,
        delay: idx * 0.06,
        duration: idx === notes.length - 1 ? 0.42 : 0.22,
        gainPeak: 0.3
      });
    });
  }
}

// Global Singleton
window.audioController = new AudioController();
