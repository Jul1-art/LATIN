import type { Action, Flight } from './flight';

// Gesture-activated sound design. All envelopes are short, with a soft attack
// and an exponential tail. The score is streamed separately.
export class FlightSound {
  private ctx?: AudioContext;
  private bus?: GainNode;
  private hiss?: AudioBuffer;
  private enabled = false;
  enable(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.suspend();
      return;
    }
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
        this.bus = ctx.createGain();
        this.bus.connect(ctx.destination);
        this.hiss = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.72), ctx.sampleRate);
        const data = this.hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.bus) this.bus.gain.value = 0.245;
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch {
      /* The game is fully playable with no audio device. */
    }
  }
  private tone(from: number, to: number, gain: number, duration: number, delay = 0) {
    if (!this.ctx || !this.bus || !this.enabled) return;
    const ctx = this.ctx,
      t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp);
    amp.connect(this.bus);
    osc.start(t);
    osc.stop(t + duration + 0.018);
  }
  private rush(high: number, length: number) {
    if (!this.ctx || !this.bus || !this.hiss || !this.enabled) return;
    const ctx = this.ctx,
      t = ctx.currentTime;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain();
    source.buffer = this.hiss;
    filter.type = 'bandpass';
    filter.Q.value = 1.13;
    filter.frequency.setValueAtTime(280, t);
    filter.frequency.exponentialRampToValueAtTime(high, t + length * 0.47);
    filter.frequency.exponentialRampToValueAtTime(210, t + length);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(0.16, t + length * 0.26);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(this.bus);
    source.start(t);
    source.stop(t + length + 0.02);
  }
  // Keep pitches within Sidera's harmony and use moving air for a transfer.
  private chime(hz: number, level: number, length: number, delay = 0) {
    this.tone(hz, hz * 0.999, level, length, delay);
    this.tone(hz * 2.005, hz * 2, level * 0.21, length * 0.52, delay + 0.006);
  }
  ready() {
    this.chime(293.665, 0.115, 0.62);
  }
  cue() {
    this.chime(440, 0.064, 0.265);
  }
  play(action: Action, game: Flight) {
    switch (action) {
      case 'lastPass':
        this.chime(220, 0.105, 0.32);
        this.chime(220, 0.094, 0.32, 0.21);
        break;
      case 'launch':
        this.rush(game.precise ? 2450 : 1420, 0.43);
        break;
      case 'land': {
        this.tone(116, 60, 0.21, 0.31);
        const pitch = game.precise
          ? [293.665, 369.994, 440, 493.883, 587.33, 659.255][Math.min(5, game.streak)]
          : 293.665;
        this.chime(pitch, 0.147, 0.75);
        if (game.precise) this.chime(440, 0.068, 0.78, 0.092);
        break;
      }
      case 'rescue':
        this.chime(220, 0.125, 0.4);
        this.chime(293.665, 0.11, 0.51, 0.23);
        break;
      case 'warp':
        this.rush(3050, 0.68);
        this.chime(146.83, 0.2, 0.87);
        break;
      case 'miss':
        this.tone(147, 73.4, 0.19, 0.73);
        this.rush(880, 0.58);
        break;
      case 'over':
        if (!game.won) this.chime(110, 0.17, 0.83);
        break;
    }
  }
  suspend() {
    if (this.bus) this.bus.gain.value = 0;
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {});
  }
  dispose() {
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {});
    this.ctx = undefined;
  }
}
