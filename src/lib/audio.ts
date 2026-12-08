// Original synthesized demo music + processing chain for educational listening demos.
// Nothing here models a real product; it only illustrates concepts.
import { BANDS } from '../content/signatures'

export type NoiseMode = 'none' | 'open' | 'passive' | 'anc' | 'transparency'
export type Params = {
  eq: Record<string, number>
  solo: string | null
  spread: number // 0 = everything centered, 1 = wide panning
  width: number // stereo width multiplier (mid/side)
  reverb: number // 0..1 wet
  vocal: number // dB offset for the vocal stem
  congestion: number // 0..1 (blur: lowpass + compression + mono)
  noise: NoiseMode
  noiseLevel: number // 0..1
  music: number // 0..1 music level
}
export const DEFAULT_PARAMS: Params = { eq: { sub: 0, mid: 0, low: 0, upper: 0, treble: 0 }, solo: null, spread: 0.6, width: 1, reverb: 0.12, vocal: 0, congestion: 0, noise: 'none', noiseLevel: 0.6, music: 1 }

const BPM = 96
const STEP = 60 / BPM / 4 // 16th note
// Am – F – C – G, 4 bars of 16 steps
const ROOTS = [45, 41, 48, 43] // MIDI bass roots (A2 F2 C3 G2) dropped an octave below
const CHORDS = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]]
const MELODY: (number | null)[] = [ // one note per 8th, 32 slots (4 bars)
  69, null, 72, 71, 69, null, 67, null, 65, null, 67, 69, 72, null, null, null,
  67, null, 69, 71, 72, null, 74, 72, 71, null, 69, null, 67, null, null, null,
]
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

class Engine {
  ctx: AudioContext | null = null
  private master!: GainNode
  private limiter!: DynamicsCompressorNode
  analyser!: AnalyserNode
  private eqNodes: Record<string, BiquadFilterNode> = {}
  private solo!: BiquadFilterNode
  private soloBypass!: GainNode
  private soloWet!: GainNode
  private blurLP!: BiquadFilterNode
  private blurComp!: DynamicsCompressorNode
  private musicBus!: GainNode
  private vocalBus!: GainNode
  private stems: Record<string, StereoPannerNode> = {}
  private sideGain!: GainNode
  private midGain!: GainNode
  private revSend!: GainNode
  private rumbleGain!: GainNode
  private babbleGain!: GainNode
  private noiseOut!: GainNode
  private noiseBuf!: AudioBuffer
  private timer: number | null = null
  private nextTime = 0
  private step = 0
  playing = false
  p: Params = structuredClone(DEFAULT_PARAMS)
  private listeners = new Set<() => void>()

  onChange(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  private emit() { this.listeners.forEach(f => f()) }

  private init() {
    if (this.ctx) return
    const ctx = new AudioContext()
    this.ctx = ctx
    // noise buffer (white) shared by percussion and ambience
    const len = ctx.sampleRate * 2
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1

    this.musicBus = ctx.createGain()
    this.vocalBus = ctx.createGain()
    this.vocalBus.connect(this.musicBus)
    // stem panners
    for (const k of ['kick', 'bass', 'snare', 'padL', 'padR', 'vocal', 'hat', 'shaker']) {
      const pn = ctx.createStereoPanner()
      pn.connect(k === 'vocal' ? this.vocalBus : this.musicBus)
      this.stems[k] = pn
    }
    // blur (congestion)
    this.blurLP = ctx.createBiquadFilter(); this.blurLP.type = 'lowpass'; this.blurLP.frequency.value = 20000; this.blurLP.Q.value = 0.5
    this.blurComp = ctx.createDynamicsCompressor(); this.blurComp.threshold.value = 0; this.blurComp.ratio.value = 1
    this.musicBus.connect(this.blurLP); this.blurLP.connect(this.blurComp)
    // EQ chain
    let prev: AudioNode = this.blurComp
    for (const b of BANDS) {
      const f = ctx.createBiquadFilter()
      f.type = b.key === 'sub' ? 'lowshelf' : b.key === 'treble' ? 'highshelf' : 'peaking'
      f.frequency.value = b.key === 'sub' ? 70 : b.key === 'treble' ? 4500 : b.center
      f.Q.value = 0.8
      prev.connect(f); prev = f; this.eqNodes[b.key] = f
    }
    // solo (band listen)
    this.solo = ctx.createBiquadFilter(); this.solo.type = 'bandpass'; this.solo.Q.value = 1.2
    this.soloBypass = ctx.createGain(); this.soloWet = ctx.createGain(); this.soloWet.gain.value = 0
    prev.connect(this.soloBypass); prev.connect(this.solo); this.solo.connect(this.soloWet)
    const postSolo = ctx.createGain(); this.soloBypass.connect(postSolo); this.soloWet.connect(postSolo)
    // mid/side width
    const split = ctx.createChannelSplitter(2); const merge = ctx.createChannelMerger(2)
    postSolo.connect(split)
    const L = ctx.createGain(), R = ctx.createGain(); split.connect(L, 0); split.connect(R, 1)
    const mid = ctx.createGain(); mid.gain.value = 0.5; L.connect(mid); R.connect(mid)
    const side = ctx.createGain(); side.gain.value = 0.5; const Rneg = ctx.createGain(); Rneg.gain.value = -1
    L.connect(side); R.connect(Rneg); Rneg.connect(side)
    this.midGain = ctx.createGain(); this.sideGain = ctx.createGain(); mid.connect(this.midGain); side.connect(this.sideGain)
    const sideNeg = ctx.createGain(); sideNeg.gain.value = -1; this.sideGain.connect(sideNeg)
    this.midGain.connect(merge, 0, 0); this.sideGain.connect(merge, 0, 0)
    this.midGain.connect(merge, 0, 1); sideNeg.connect(merge, 0, 1)
    // reverb
    const conv = ctx.createConvolver(); conv.buffer = this.makeIR(2.2)
    this.revSend = ctx.createGain(); merge.connect(this.revSend); this.revSend.connect(conv)
    this.master = ctx.createGain(); this.master.gain.value = 0.55
    merge.connect(this.master); conv.connect(this.master)
    // ambience noise (for ANC demo): rumble (low) + babble (mid)
    this.noiseOut = ctx.createGain(); this.noiseOut.gain.value = 0
    this.rumbleGain = ctx.createGain(); this.babbleGain = ctx.createGain()
    this.rumbleGain.connect(this.noiseOut); this.babbleGain.connect(this.noiseOut)
    this.noiseOut.connect(this.master)
    this.startAmbience()
    // limiter + analyser
    this.limiter = ctx.createDynamicsCompressor(); this.limiter.threshold.value = -6; this.limiter.ratio.value = 12; this.limiter.attack.value = 0.003
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 4096; this.analyser.smoothingTimeConstant = 0.82
    this.master.connect(this.limiter); this.limiter.connect(this.analyser); this.analyser.connect(ctx.destination)
    this.applyAll(true)
  }

  private makeIR(seconds: number) {
    const ctx = this.ctx!; const len = Math.floor(ctx.sampleRate * seconds)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) }
    return ir
  }

  private startAmbience() {
    const ctx = this.ctx!
    // rumble: noise -> lowpass 180 Hz (engine / AC hum) + 50 Hz hum
    const n1 = ctx.createBufferSource(); n1.buffer = this.noiseBuf; n1.loop = true
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; lp.Q.value = 0.7
    const rg = ctx.createGain(); rg.gain.value = 2.2
    n1.connect(lp); lp.connect(rg); rg.connect(this.rumbleGain); n1.start()
    const hum = ctx.createOscillator(); hum.frequency.value = 55; const hg = ctx.createGain(); hg.gain.value = 0.25
    hum.connect(hg); hg.connect(this.rumbleGain); hum.start()
    // babble: noise -> bandpass speech range, amplitude-modulated like distant chatter
    const n2 = ctx.createBufferSource(); n2.buffer = this.noiseBuf; n2.loop = true; n2.playbackRate.value = 0.93
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6
    const am = ctx.createGain(); am.gain.value = 0.5
    const lfo = ctx.createOscillator(); lfo.frequency.value = 3.1; const lfoG = ctx.createGain(); lfoG.gain.value = 0.35
    lfo.connect(lfoG); lfoG.connect(am.gain); lfo.start()
    n2.connect(bp); bp.connect(am); am.connect(this.babbleGain); n2.start()
  }

  private ramp(param: AudioParam, v: number, t = 0.08, now = false) {
    const ctx = this.ctx!; if (now) param.setValueAtTime(v, ctx.currentTime); else param.setTargetAtTime(v, ctx.currentTime, t)
  }

  set(next: Partial<Params>) {
    this.p = { ...this.p, ...next, eq: { ...this.p.eq, ...(next.eq || {}) } }
    if (this.ctx) this.applyAll()
    this.emit()
  }

  private applyAll(now = false) {
    const p = this.p
    for (const b of BANDS) this.ramp(this.eqNodes[b.key].gain, p.eq[b.key] ?? 0, 0.08, now)
    // solo
    const band = BANDS.find(b => b.key === p.solo)
    if (band) { this.solo.frequency.value = Math.sqrt(band.from * band.to); this.solo.Q.value = band.key === 'treble' ? 0.6 : 1.1 }
    this.ramp(this.soloWet.gain, band ? 2.2 : 0, 0.05, now); this.ramp(this.soloBypass.gain, band ? 0 : 1, 0.05, now)
    // stereo spread of stems
    const s = p.spread
    const pans: Record<string, number> = { kick: 0, bass: 0, snare: 0.05 * s, padL: -0.85 * s, padR: 0.85 * s, vocal: 0, hat: 0.6 * s, shaker: -0.7 * s }
    for (const [k, v] of Object.entries(pans)) this.ramp(this.stems[k].pan, v, 0.08, now)
    this.ramp(this.midGain.gain, 1, 0.08, now); this.ramp(this.sideGain.gain, p.width, 0.08, now)
    this.ramp(this.revSend.gain, p.reverb * 0.9, 0.1, now)
    this.ramp(this.vocalBus.gain, Math.pow(10, p.vocal / 20), 0.08, now)
    // congestion
    this.ramp(this.blurLP.frequency, 20000 - p.congestion * 17200, 0.1, now)
    this.blurComp.threshold.value = -p.congestion * 30; this.blurComp.ratio.value = 1 + p.congestion * 11
    this.ramp(this.musicBus.gain, p.music, 0.1, now)
    // ambience by mode (dB reductions illustrate typical behaviour, not a product)
    const lvl = p.noiseLevel
    const table: Record<NoiseMode, [number, number]> = { none: [0, 0], open: [1, 1], transparency: [0.95, 1.05], passive: [0.55, 0.22], anc: [0.04, 0.12] }
    const [r, b] = table[p.noise]
    this.ramp(this.rumbleGain.gain, r, 0.25, now); this.ramp(this.babbleGain.gain, b, 0.25, now)
    this.ramp(this.noiseOut.gain, p.noise === 'none' ? 0 : lvl * 0.9, 0.25, now)
  }

  async start() {
    this.init()
    const ctx = this.ctx!
    if (ctx.state === 'suspended') await ctx.resume()
    if (this.playing) return
    this.playing = true; this.step = 0; this.nextTime = ctx.currentTime + 0.08
    this.timer = window.setInterval(() => this.schedule(), 25)
    this.emit()
  }
  stop() {
    if (this.timer != null) clearInterval(this.timer)
    this.timer = null; this.playing = false
    if (this.ctx) this.ramp(this.noiseOut.gain, 0, 0.05)
    this.emit()
  }
  toggle() { return this.playing ? this.stop() : this.start() }

  private schedule() {
    const ctx = this.ctx!
    while (this.nextTime < ctx.currentTime + 0.12) { this.playStep(this.step, this.nextTime); this.nextTime += STEP; this.step = (this.step + 1) % 64 }
    if (this.p.noise !== 'none') this.ramp(this.noiseOut.gain, this.p.noiseLevel * 0.9, 0.25)
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d)
  }

  private playStep(i: number, t: number) {
    const ctx = this.ctx!
    const bar = Math.floor(i / 16), s = i % 16
    // kick on 1, 2.5 (syncopation), 3
    if (s === 0 || s === 8 || (s === 10 && bar % 2 === 1)) {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14)
      this.env(g, t, 0.004, 1.1, 0.42); o.connect(g); g.connect(this.stems.kick); o.start(t); o.stop(t + 0.5)
    }
    // snare on 2 and 4
    if (s === 4 || s === 12) {
      const n = ctx.createBufferSource(); n.buffer = this.noiseBuf
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8
      const g = ctx.createGain(); this.env(g, t, 0.002, 0.5, 0.17)
      n.connect(bp); bp.connect(g); g.connect(this.stems.snare); n.start(t, Math.random()); n.stop(t + 0.25)
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 185; const og = ctx.createGain(); this.env(og, t, 0.002, 0.35, 0.09)
      o.connect(og); og.connect(this.stems.snare); o.start(t); o.stop(t + 0.15)
    }
    // hats every 8th, open hat on the "and" of 4
    if (s % 2 === 0) {
      const n = ctx.createBufferSource(); n.buffer = this.noiseBuf
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500
      const g = ctx.createGain(); const open = s === 14
      this.env(g, t, 0.001, s % 4 === 2 ? 0.22 : 0.13, open ? 0.22 : 0.045)
      n.connect(hp); hp.connect(g); g.connect(this.stems.hat); n.start(t, Math.random()); n.stop(t + 0.3)
    }
    // shaker 16ths (quiet air)
    if (s % 2 === 1) {
      const n = ctx.createBufferSource(); n.buffer = this.noiseBuf
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 10000
      const g = ctx.createGain(); this.env(g, t, 0.006, 0.06, 0.05)
      n.connect(hp); hp.connect(g); g.connect(this.stems.shaker); n.start(t, Math.random()); n.stop(t + 0.1)
    }
    // bass: root on 8ths with octave pop
    if (s % 2 === 0) {
      const m = ROOTS[bar] - 12 + (s === 6 || s === 14 ? 12 : 0)
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m)
      const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = mtof(m)
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + 0.2)
      const g = ctx.createGain(); this.env(g, t, 0.005, 0.32, 0.26)
      o.connect(lp); sub.connect(lp); lp.connect(g); g.connect(this.stems.bass)
      o.start(t); sub.start(t); o.stop(t + 0.32); sub.stop(t + 0.32)
    }
    // pad chord at bar start, two detuned voices panned L/R
    if (s === 0) {
      for (const side of ['padL', 'padR'] as const) {
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + STEP * 16)
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400
        lp.connect(g); g.connect(this.stems[side])
        for (const m of CHORDS[bar]) {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m - 12) * (side === 'padL' ? 0.997 : 1.003)
          o.connect(lp); o.start(t); o.stop(t + STEP * 16 + 0.05)
        }
      }
    }
    // vocal-like lead: saw through vowel formants, with vibrato
    if (s % 2 === 0) {
      const note = MELODY[(bar * 8 + s / 2) % 32]
      if (note != null) {
        let len = 1; while (len < 4 && MELODY[(bar * 8 + s / 2 + len) % 32] == null && (s / 2 + len) < 8) len++
        const dur = STEP * 2 * len
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(note - 12)
        const vib = ctx.createOscillator(); vib.frequency.value = 5.2; const vg = ctx.createGain(); vg.gain.value = 3
        vib.connect(vg); vg.connect(o.frequency)
        const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.5, t + 0.05); out.gain.setValueAtTime(0.5, t + dur * 0.8); out.gain.linearRampToValueAtTime(0.0001, t + dur)
        for (const [f, q, a] of [[730, 9, 1], [1090, 10, 0.55], [2440, 12, 0.35]] as const) {
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q
          const ag = ctx.createGain(); ag.gain.value = a * 2.2; o.connect(bp); bp.connect(ag); ag.connect(out)
        }
        out.connect(this.stems.vocal)
        o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05)
      }
    }
  }
}

export const engine = new Engine()
