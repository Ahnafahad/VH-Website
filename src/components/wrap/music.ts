'use client';

/**
 * Story soundtrack, composed live with Web Audio — original and royalty-free by
 * construction (no samples, no third-party recordings). Pads + arpeggio +
 * soft bass through a generated reverb. If /wrap/music.mp3 exists it's played
 * instead, so a licensed track can be dropped in without code changes.
 *
 * Browsers only allow audio after a user gesture: call start() from a tap.
 */

type Preset = 'bth' | 'lexi';

interface Song { bpm: number; chords: number[][]; bass: number[]; pluck: OscillatorType; brightness: number }

// MIDI note numbers. bth: D major, I–vi–IV–V (warm, hopeful). lexi: A minor, i–VI–III–v (night, focused).
const SONGS: Record<Preset, Song> = {
  bth:  { bpm: 82, chords: [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69]], bass: [38, 35, 43, 45], pluck: 'triangle', brightness: 1600 },
  lexi: { bpm: 72, chords: [[57, 60, 64, 71], [53, 57, 60, 64], [48, 52, 55, 59], [52, 55, 59, 62]], bass: [33, 29, 36, 40], pluck: 'sine', brightness: 1100 },
};

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class StoryMusic {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextBeat = 0;
  private beat = 0;
  private file: HTMLAudioElement | null = null;
  private song: Song;
  playing = false;

  constructor(private preset: Preset) { this.song = SONGS[preset]; }

  async start(): Promise<boolean> {
    if (this.playing) return true;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = this.ctx ?? new AC();
      await this.ctx.resume();
      this.build();
      if (await this.tryFile()) {
        this.master!.gain.setValueAtTime(0.5, this.ctx.currentTime); // for sfx
        this.playing = true;
        return true;
      }
      this.nextBeat = this.ctx.currentTime + 0.1;
      this.beat = 0;
      this.timer = setInterval(() => this.schedule(), 100);
      this.master!.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master!.gain.setValueAtTime(0, this.ctx.currentTime);
      this.master!.gain.linearRampToValueAtTime(0.5, this.ctx.currentTime + 3);
      this.playing = true;
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    this.playing = false;
    if (this.file) { this.file.pause(); this.file = null; }
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx && this.master) this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
  }

  /** Dip the music under a reveal. */
  duck() {
    if (this.file) { this.file.volume = 0.25; setTimeout(() => { if (this.file) this.file.volume = 0.6; }, 1600); return; }
    if (!this.ctx || !this.master || !this.playing) return;
    const t = this.ctx.currentTime, g = this.master.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.22, t + 0.15); g.linearRampToValueAtTime(0.5, t + 1.8);
  }

  /** Short UI sounds — only while sound is on. */
  sfx(kind: 'tick' | 'reveal' | 'success') {
    if (!this.ctx || !this.bus || !this.playing) return;
    const t = this.ctx.currentTime;
    const notes = kind === 'tick' ? [88] : kind === 'reveal' ? [81, 88] : [76, 81, 85, 88];
    notes.forEach((n, i) => this.bell(hz(n), t + i * 0.09, kind === 'tick' ? 0.05 : 0.12, kind === 'tick' ? 0.25 : 1.6));
  }

  private async tryFile(): Promise<boolean> {
    try {
      const head = await fetch('/wrap/music.mp3', { method: 'HEAD' });
      if (!head.ok) return false;
      this.file = new Audio('/wrap/music.mp3');
      this.file.loop = true; this.file.volume = 0.6;
      await this.file.play();
      return true;
    } catch { this.file = null; return false; }
  }

  private build() {
    const ctx = this.ctx!;
    if (this.master) return;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    // Generated stereo impulse → soft hall.
    const len = ctx.sampleRate * 3;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    const verb = ctx.createConvolver(); verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.55;
    this.bus = ctx.createGain(); this.bus.gain.value = 1;
    this.bus.connect(this.master);
    this.bus.connect(verb).connect(wet).connect(this.master);
  }

  private schedule() {
    const ctx = this.ctx!;
    const spb = 60 / this.song.bpm;
    while (this.nextBeat < ctx.currentTime + 0.4) {
      const t = this.nextBeat, b = this.beat;
      const chordIdx = Math.floor(b / 8) % this.song.chords.length; // a chord every 2 bars
      const chord = this.song.chords[chordIdx];
      if (b % 8 === 0) {
        chord.forEach(n => this.pad(hz(n), t, spb * 8));
        this.bassNote(hz(this.song.bass[chordIdx]), t, spb * 8);
      }
      // Arpeggio in eighths, with gentle variation.
      for (const half of [0, 0.5]) {
        const step = (b * 2 + half * 2) % 8;
        if (Math.random() < 0.82) {
          const n = chord[[0, 2, 1, 3, 2, 1, 3, 2][step]] + 12;
          this.pluck(hz(n), t + half * spb, 0.07 + Math.random() * 0.03);
        }
      }
      this.nextBeat += spb;
      this.beat++;
    }
  }

  private pad(f: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = this.song.brightness * 0.55;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 1.4);
    g.gain.setValueAtTime(0.045, t + dur - 0.6);
    g.gain.linearRampToValueAtTime(0, t + dur + 1.2);
    lp.connect(g).connect(this.bus!);
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 1.3);
    }
  }

  private pluck(f: number, t: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = this.song.brightness * 1.6;
    o.type = this.song.pluck; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
    o.connect(lp).connect(g).connect(this.bus!); o.start(t); o.stop(t + 1);
  }

  private bassNote(f: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.02, t + dur * 0.9); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.bus!); o.start(t); o.stop(t + dur + 0.05);
  }

  private bell(f: number, t: number, vol: number, decay: number) {
    const ctx = this.ctx!;
    for (const [mult, v] of [[1, 1], [2.76, 0.3], [5.4, 0.12]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * mult;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0005, t + decay);
      o.connect(g).connect(this.bus!); o.start(t); o.stop(t + decay + 0.05);
    }
  }
}
