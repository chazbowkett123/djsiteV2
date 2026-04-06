/**
 * AudioVisualizerBridge — v3
 *
 * Core improvement over v2: 60fps audio-feature updates via wall-clock interpolation.
 *
 * ─── Why this matters ────────────────────────────────────────────────────────
 * The SC Widget fires PLAY_PROGRESS at ~5fps (every ~200ms). Previous versions
 * ran Meyda only at that rate — features were frozen between updates, causing
 * visible "steps" in the visualisation rather than smooth, continuous motion.
 *
 * ─── Three-stage pipeline ────────────────────────────────────────────────────
 *
 *  Stage 1 — Pre-analysis (runs once at track load, ~15ms)
 *    Meyda.extract() is called for every sample in the SC waveform array,
 *    building a complete feature timeline { rmsArr, zcrArr, centroidArr, sharpArr }.
 *    Using WIN=32 (max temporal resolution given waveform sample rate ~5.8 Hz).
 *
 *  Stage 2 — BPM detection (autocorrelation on onset strength, falls back to 130)
 *    Onset strength = positive RMS delta. Autocorrelation finds the dominant
 *    periodicity. Works best on shorter tracks; longer tracks get a sensible default.
 *
 *  Stage 3 — 60fps wall-clock interpolation (runs every frame in tick())
 *    Records Three.js elapsed time + relative position at each SC update.
 *    Between updates, advances the playhead estimate using deltaTime / trackDuration,
 *    then looks up the nearest pre-computed features. Result: features update every
 *    frame (~16ms) instead of every SC tick (~200ms).
 *
 *  Beat-phase modulation
 *    Once BPM + first-beat offset are known, a decaying exponential pulse fires at
 *    each beat. The pulse magnitude is scaled by the current bass level so it only
 *    accentuates real musical energy — it doesn't invent beats that aren't there.
 *
 * ─── Meyda feature → visual band mapping ────────────────────────────────────
 *  rms               → bass, energy  (loudness)
 *  spectralCentroid  → high          (perceptual brightness)
 *  zcr               → snare         (noise / percussion character)
 *  perceptualSharpness → high blend  (Zwicker acuteness)
 *  beat phase pulse  → kick          (tempo-locked rhythmic accent)
 */

import { createContext, useContext, useRef } from 'react'
import Meyda from 'meyda'

const Ctx = createContext(null)

// ── Constants ─────────────────────────────────────────────────────────────────
const MEYDA_BUFFER   = 64    // runtime window (onProgress)
const PRE_WIN        = 32    // pre-analysis window (power of 2, ≥ 16)
const IDLE = { kick: 0, snare: 0, bass: 0.05, mid: 0.04, high: 0, energy: 0.1 }

// ── Dynamic-range expansion ───────────────────────────────────────────────────
// x^power suppresses quiet sections and amplifies loud ones.
// e.g. with scale=2.5, power=1.6:
//   rms=0.10 → 0.098  (verse: stays very quiet)
//   rms=0.28 → 0.562  (buildup: clearly rising)
//   rms=0.42 → 1.000  (drop: hits full)
const expand = (raw, scale = 2.5, power = 1.6) =>
  Math.min(1, Math.pow(Math.min(1, raw * scale), power))

// ── Stage 1: Full-waveform pre-analysis ──────────────────────────────────────
/**
 * Runs Meyda on every sample of the SC waveform at load time.
 * Produces parallel Float32Arrays for O(1) lookup during playback.
 * Takes ~15ms for a typical 1750-sample waveform.
 */
function preAnalyzeWaveform(samples) {
  const N     = samples.length
  const count = Math.max(1, N - PRE_WIN + 1)

  const rmsArr      = new Float32Array(count)
  const zcrArr      = new Float32Array(count)
  const centroidArr = new Float32Array(count)
  const sharpArr    = new Float32Array(count)

  Meyda.bufferSize = PRE_WIN
  const slice = new Float32Array(PRE_WIN)

  for (let i = 0; i < count; i++) {
    for (let j = 0; j < PRE_WIN; j++) {
      slice[j] = samples[Math.min(N - 1, i + j)] - 0.5  // centre bipolar
    }
    let raw = null
    try { raw = Meyda.extract(['rms', 'zcr', 'spectralCentroid', 'perceptualSharpness'], slice) }
    catch { /* leave zeros */ }

    rmsArr[i]      = Math.min(1, (raw?.rms                ?? 0) * 2)
    zcrArr[i]      = Math.min(1, (raw?.zcr                ?? 0) / PRE_WIN)
    centroidArr[i] = Math.min(1, (raw?.spectralCentroid   ?? 0) / (PRE_WIN / 2))
    sharpArr[i]    = Math.min(1, (raw?.perceptualSharpness ?? 0) / 3)
  }

  // Restore runtime buffer size
  Meyda.bufferSize = MEYDA_BUFFER

  return { rmsArr, zcrArr, centroidArr, sharpArr, count }
}

/**
 * Lerp-interpolated feature lookup at any fractional waveform position.
 * @param {object} tl  - timeline from preAnalyzeWaveform
 * @param {number} rel - relative position 0–1
 */
function lookupTimeline(tl, rel) {
  const fi  = rel * (tl.count - 1)
  const lo  = Math.floor(fi)
  const hi  = Math.min(tl.count - 1, lo + 1)
  const t   = fi - lo

  const lerp = (a, b) => a + (b - a) * t
  return {
    rms:      lerp(tl.rmsArr[lo],      tl.rmsArr[hi]),
    zcr:      lerp(tl.zcrArr[lo],      tl.zcrArr[hi]),
    centroid: lerp(tl.centroidArr[lo], tl.centroidArr[hi]),
    sharpness:lerp(tl.sharpArr[lo],    tl.sharpArr[hi]),
  }
}

// ── Stage 2: BPM detection ────────────────────────────────────────────────────
/**
 * Autocorrelation on onset-strength to find dominant beat periodicity.
 * Falls back to 130 BPM if the waveform is too coarse for reliable detection.
 *
 * NOTE: SC waveforms are ~5.8 samples/sec for a 5-min track. This limits
 * BPM resolution. Shorter tracks (< 90s) get much better results.
 */
function detectBPM(rmsArr, samplesTotal, durationMs) {
  if (!rmsArr?.length || !durationMs) return { bpm: 130, beatOffsetFrac: 0 }

  const fps = samplesTotal / (durationMs / 1000)   // waveform frames per second

  // Onset strength: positive RMS derivative
  const onset = new Float32Array(rmsArr.length)
  for (let i = 1; i < rmsArr.length; i++) {
    onset[i] = Math.max(0, rmsArr[i] - rmsArr[i - 1])
  }

  // Lag range (frames) for 90–175 BPM
  const minLag = Math.max(1, Math.round(fps * 60 / 175))
  const maxLag = Math.round(fps * 60 / 90)

  // Need at least 3 distinct lag values for meaningful autocorrelation
  if (maxLag < minLag + 2) {
    // Waveform too coarse — use energy-peak median instead
    const mean = onset.reduce((s, v) => s + v, 0) / onset.length
    const peaks = []
    for (let i = 1; i < onset.length - 1; i++) {
      if (onset[i] > mean * 1.8 && onset[i] >= onset[i - 1] && onset[i] >= onset[i + 1]) {
        peaks.push(i)
      }
    }
    if (peaks.length >= 4) {
      const diffs = []
      for (let i = 1; i < peaks.length; i++) diffs.push(peaks[i] - peaks[i - 1])
      diffs.sort((a, b) => a - b)
      const median = diffs[Math.floor(diffs.length / 2)]
      if (median > 0) {
        let bpm = Math.round(60 / (median / fps))
        while (bpm < 90)  bpm *= 2
        while (bpm > 175) bpm /= 2
        const beatOffsetFrac = peaks[0] / rmsArr.length
        return { bpm, beatOffsetFrac }
      }
    }
    return { bpm: 130, beatOffsetFrac: 0 }
  }

  // Full autocorrelation
  let bestLag = minLag, bestCorr = -Infinity
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0
    const len = onset.length - lag
    for (let i = 0; i < len; i++) corr += onset[i] * onset[i + lag]
    if (corr > bestCorr) { bestCorr = corr; bestLag = lag }
  }

  let bpm = Math.round(60 / (bestLag / fps))
  while (bpm < 90)  bpm *= 2
  while (bpm > 175) bpm /= 2

  // First notable onset = beat offset
  const meanOnset = onset.reduce((s, v) => s + v, 0) / onset.length
  const firstBeat = onset.findIndex(v => v > meanOnset * 2)
  const beatOffsetFrac = Math.max(0, firstBeat) / rmsArr.length

  return { bpm, beatOffsetFrac }
}

// ── Procedural beat engine (Tier 2 fallback) ──────────────────────────────────
function buildBeatEngine(bpm = 138) {
  const beatDur = 60 / bpm
  const barDur  = beatDur * 4
  const env     = (d, s) => Math.exp(-d * s)

  return (t) => {
    const bar        = t % barDur
    const kickTimes  = [0, beatDur * 2, beatDur * 2.5]
    const snareTimes = [beatDur, beatDur * 3]

    let kick = 0
    for (const kh of kickTimes) {
      const d = Math.min(Math.abs(bar - kh), barDur - Math.abs(bar - kh))
      kick = Math.max(kick, env(d * 10, 10))
    }
    let snare = 0
    for (const sh of snareTimes) snare = Math.max(snare, env(Math.abs(bar - sh) * 12, 12))

    const hihatPhase = (t % (beatDur / 2)) / (beatDur / 2)
    const hihat = env(hihatPhase * 6, 6) * 0.7

    return {
      kick,
      snare,
      bass:   0.2 + kick * 0.8,
      mid:    0.15 + snare * 0.6 + Math.sin(t * 2.1) * 0.1,
      high:   hihat + Math.abs(Math.sin(t * 8.7)) * 0.15,
      energy: 0.4 + Math.sin(t * 0.35) * 0.25 + Math.sin(t * 0.11) * 0.15,
    }
  }
}

// ── Waveform fetch ─────────────────────────────────────────────────────────────
async function fetchWaveformSamples(waveformUrl) {
  try {
    const jsonUrl = waveformUrl
      .replace('w1.sndcdn.com', 'wave.sndcdn.com')
      .replace('w2.sndcdn.com', 'wave.sndcdn.com')
      .replace('_m.png', '_m.json')
    const res  = await fetch(jsonUrl)
    if (!res.ok) return null
    const data = await res.json()
    if (!data.samples?.length) return null
    const arr = new Float32Array(data.samples.length)
    for (let i = 0; i < data.samples.length; i++) arr[i] = data.samples[i] / 100
    return arr
  } catch { return null }
}

// ── Provider ───────────────────────────────────────────────────────────────────
export function AudioVisualizerProvider({ children }) {
  const audioDataRef = useRef({ ...IDLE, playing: false })
  const targetRef    = useRef({ ...IDLE })

  // Pre-analysis timeline (built at track load)
  const timelineRef  = useRef(null)
  // BPM state (detected at track load)
  const bpmRef       = useRef(130)
  const beatOffsetRef = useRef(0)   // fractional position of first beat (0–1)

  // Wall-clock interpolation state (updated at each SC tick)
  const lastScRealTime = useRef(0)    // performance.now() ms at last SC update
  const lastScRelPos   = useRef(0)    // relativePosition at last SC update
  const prevRmsRef     = useRef(0)    // for flux detection

  const beatTick        = useRef(buildBeatEngine(138))
  const waveformRef     = useRef(null)
  const trackDurationMs = useRef(0)
  const usingWaveform   = useRef(false)

  const connectWidget = (widget) => {
    const SC = window.SC
    if (!SC || !widget) return

    const onPlay = () => {
      audioDataRef.current.playing = true
      widget.getDuration((dur) => { trackDurationMs.current = dur })
      widget.getCurrentSound(async (sound) => {
        if (!sound?.waveform_url) return
        const samples = await fetchWaveformSamples(sound.waveform_url)
        if (!samples) return

        waveformRef.current   = samples
        usingWaveform.current = true

        // Stage 1: pre-analyse full waveform
        const tl = preAnalyzeWaveform(samples)
        timelineRef.current = tl

        // Stage 2: detect BPM
        const { bpm, beatOffsetFrac } = detectBPM(
          tl.rmsArr, samples.length, trackDurationMs.current
        )
        bpmRef.current      = bpm
        beatOffsetRef.current = beatOffsetFrac
      })
    }

    const onPause  = () => { audioDataRef.current.playing = false }
    const onFinish = () => {
      audioDataRef.current.playing = false
      usingWaveform.current = false
      timelineRef.current   = null
    }

    // SC fires PLAY_PROGRESS at ~5fps — stamp real wall time + position for interpolation
    const onProgress = ({ relativePosition }) => {
      if (!usingWaveform.current) return
      lastScRelPos.current  = relativePosition
      lastScRealTime.current = performance.now()
    }

    widget.bind(SC.Widget.Events.PLAY,          onPlay)
    widget.bind(SC.Widget.Events.PAUSE,         onPause)
    widget.bind(SC.Widget.Events.FINISH,        onFinish)
    widget.bind(SC.Widget.Events.PLAY_PROGRESS, onProgress)
  }

  // ── tick() — called every frame (60fps) by Three.js AudioBridge ──────────────
  const tick = (elapsedSeconds) => {
    const ad = audioDataRef.current

    // ── Paused: decay toward idle ──────────────────────────────────────────────
    if (!ad.playing) {
      const d = 0.06
      ad.kick   += (IDLE.kick   - ad.kick)   * d
      ad.snare  += (IDLE.snare  - ad.snare)  * d
      ad.bass   += (IDLE.bass   - ad.bass)   * d
      ad.mid    += (IDLE.mid    - ad.mid)    * d
      ad.high   += (IDLE.high   - ad.high)   * d
      ad.energy += (IDLE.energy - ad.energy) * d
      return
    }

    // ── Waveform mode ──────────────────────────────────────────────────────────
    if (usingWaveform.current && timelineRef.current) {

      // Stage 3: wall-clock interpolation
      // Advance playhead using real elapsed time since the last SC position update.
      // SC fires at ~5fps (every ~200ms); this gives us smooth 60fps position.
      const durationSec   = trackDurationMs.current / 1000
      const dtMs          = performance.now() - lastScRealTime.current
      const dtSinceLastSC = durationSec > 0 ? (dtMs / 1000) / durationSec : 0
      const interpRelPos  = Math.min(1, Math.max(0,
        lastScRelPos.current + dtSinceLastSC
      ))

      // Look up pre-computed features at interpolated position
      const f = lookupTimeline(timelineRef.current, interpRelPos)

      // Compute flux from this frame's RMS vs previous frame
      const flux = Math.max(0, f.rms - prevRmsRef.current)
      prevRmsRef.current = f.rms

      // ── Beat-phase pulse ────────────────────────────────────────────────────
      // Use detected BPM to fire a decaying pulse at each beat.
      // Pulse magnitude is scaled by current bass — so it only accentuates
      // real musical energy, never inventing beats during quiet sections.
      const beatPeriod  = 60 / bpmRef.current            // seconds per beat
      const trackPosSec = interpRelPos * durationSec
      const beatOffset  = beatOffsetRef.current * durationSec

      // Phase within current beat: 0 = beat start, 1 = next beat
      const beatPhase   = ((trackPosSec - beatOffset) % beatPeriod) / beatPeriod
      const cleanPhase  = (beatPhase < 0 ? beatPhase + 1 : beatPhase)

      // Sharp attack, decays over ~30% of the beat period
      const beatPulse   = Math.pow(Math.max(0, 1 - cleanPhase * 3.5), 2.5)
      // Snare at half-beat (2 & 4 in 4/4)
      const halfPhase   = Math.abs(cleanPhase - 0.5)
      const snarePulse  = Math.pow(Math.max(0, 1 - halfPhase * 5), 2.0)

      // ── Map features → target bands ────────────────────────────────────────
      const t = targetRef.current

      t.bass  = expand(f.rms, 2.5, 1.6)

      const midCW = 1 - Math.abs(f.centroid - 0.45) * 1.8
      t.mid   = Math.min(1, expand(f.rms, 2.0, 1.4) + Math.max(0, midCW) * 0.35)

      t.high  = Math.min(1, f.centroid * 1.6 + f.sharpness * 1.0 + f.zcr * 0.6)

      // Kick: blend of Meyda flux (actual transient) + beat-phase pulse (tempo grid)
      // Flux catches real hits; beat pulse fills in at the right musical timing
      const meydaKick = flux > 0.08
        ? Math.min(1, (flux - 0.08) * 8)
        : (f.rms > 0.60 ? Math.min(1, (f.rms - 0.60) * 6) : 0)
      t.kick  = Math.min(1, meydaKick + beatPulse * t.bass * 0.7)

      t.snare = Math.min(1,
        (f.zcr > 0.25 ? (f.zcr - 0.25) * 4.0 : 0) +
        snarePulse * t.high * 0.5
      )

      t.energy = Math.min(1, expand(f.rms, 2.2, 1.4) + f.sharpness * 0.35)

      // ── Lerp audioDataRef toward targets ───────────────────────────────────
      ad.kick   = t.kick > ad.kick ? t.kick : ad.kick + (t.kick - ad.kick) * 0.18
      ad.snare  += (t.snare  - ad.snare)  * 0.20
      ad.bass   += (t.bass   - ad.bass)   * 0.08
      ad.mid    += (t.mid    - ad.mid)    * 0.14
      ad.high   += (t.high   - ad.high)   * 0.22
      ad.energy += (t.energy - ad.energy) * 0.10
      return
    }

    // ── Procedural fallback ────────────────────────────────────────────────────
    const vals = beatTick.current(elapsedSeconds)
    ad.kick   = vals.kick
    ad.snare  = vals.snare
    ad.bass   = vals.bass
    ad.mid    = vals.mid
    ad.high   = vals.high
    ad.energy = vals.energy
  }

  return (
    <Ctx.Provider value={{ audioDataRef, tick, connectWidget }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAudioData() {
  return useContext(Ctx)
}
