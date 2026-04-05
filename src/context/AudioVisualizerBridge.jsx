/**
 * AudioVisualizerBridge
 *
 * Unified audio manager. Two-tier approach:
 *
 * Tier 1 (active):  SC Widget PLAY_PROGRESS gives us current playback position.
 *                   We fetch the track's waveform JSON from SoundCloud's CDN and
 *                   scrub through its amplitude samples in real-time — giving us
 *                   genuine waveform-synced visuals without needing audio API access.
 *
 * Tier 2 (fallback): If waveform fetch fails (CORS), a procedural UKG beat engine
 *                    driven at 138 BPM takes over automatically.
 */

import { createContext, useContext, useRef } from 'react'

const Ctx = createContext(null)

// ── Beat engine ──────────────────────────────────────────────────────────────
// Models a UKG / House pattern at 138 BPM.  Returns { kick, snare, bass, mid, high, energy }
function buildBeatEngine(bpm = 138) {
  const beatDur = 60 / bpm
  const barDur  = beatDur * 4
  const exp     = (diff, sharpness) => Math.exp(-diff * sharpness)

  return function tick(t) {
    const bar = t % barDur

    // Kick: beats 1 (0s) and 3 (2×beatDur), plus upbeat ghost at 2.5×beatDur
    const kickTimes = [0, beatDur * 2, beatDur * 2.5]
    let kick = 0
    for (const kh of kickTimes) {
      const d = Math.min(Math.abs(bar - kh), barDur - Math.abs(bar - kh))
      kick = Math.max(kick, exp(d * 10, 10))
    }

    // Snare: beats 2 & 4
    const snareTimes = [beatDur, beatDur * 3]
    let snare = 0
    for (const sh of snareTimes) {
      const d = Math.abs(bar - sh)
      snare = Math.max(snare, exp(d * 12, 12))
    }

    // Hi-hat: every 1/8th note
    const hihatPhase = (t % (beatDur / 2)) / (beatDur / 2)
    const hihat = exp(hihatPhase * 6, 6) * 0.7

    const bass   = 0.2 + kick * 0.8
    const mid    = 0.15 + snare * 0.6 + Math.sin(t * 2.1) * 0.1
    const high   = hihat + Math.abs(Math.sin(t * 8.7)) * 0.15
    const energy = 0.4 + Math.sin(t * 0.35) * 0.25 + Math.sin(t * 0.11) * 0.15

    return { kick, snare, bass, mid, high, energy }
  }
}

// ── Waveform scrubber ────────────────────────────────────────────────────────
// Given a SoundCloud waveform_url (e.g. https://w1.sndcdn.com/HASH_m.png),
// derive the JSON endpoint, fetch it, and return a Float32Array of 0‥1 samples.
async function fetchWaveformSamples(waveformUrl) {
  try {
    // SC CDN: swap host + extension
    const jsonUrl = waveformUrl
      .replace('w1.sndcdn.com', 'wave.sndcdn.com')
      .replace('w2.sndcdn.com', 'wave.sndcdn.com')
      .replace('_m.png', '_m.json')

    const res  = await fetch(jsonUrl)
    if (!res.ok) return null
    const data = await res.json()
    // samples is an array of integers 0–100
    const raw = data.samples
    if (!raw?.length) return null
    const arr = new Float32Array(raw.length)
    for (let i = 0; i < raw.length; i++) arr[i] = raw[i] / 100
    return arr
  } catch {
    return null
  }
}

// ── Provider ─────────────────────────────────────────────────────────────────
// Idle values — what the visuals decay to when paused
const IDLE = { kick: 0, snare: 0, bass: 0.05, mid: 0.04, high: 0, energy: 0.1 }

export function AudioVisualizerProvider({ children }) {
  /**
   * audioDataRef — read every frame inside Three.js useFrame.
   * Never triggers re-renders.
   *
   * targetRef — written by SC PLAY_PROGRESS (~5fps). tick() lerps
   * audioDataRef toward targetRef every frame so visuals run at 60fps
   * rather than jumping in 200ms steps.
   */
  const audioDataRef = useRef({ ...IDLE, playing: false })
  const targetRef    = useRef({ ...IDLE })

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
        if (samples) {
          waveformRef.current   = samples
          usingWaveform.current = true
        }
      })
    }

    const onPause  = () => { audioDataRef.current.playing = false }
    const onFinish = () => {
      audioDataRef.current.playing = false
      usingWaveform.current = false
    }

    const onProgress = ({ relativePosition }) => {
      if (!usingWaveform.current || !waveformRef.current) return
      const samples = waveformRef.current
      const idx     = Math.floor(relativePosition * (samples.length - 1))
      const amp     = samples[Math.max(0, Math.min(idx, samples.length - 1))]

      // Derive frequency bands from neighbouring samples
      const win = 8
      let lo = 0, hi = 0
      for (let i = Math.max(0, idx - win); i <= Math.min(samples.length - 1, idx + win); i++) {
        const diff = Math.abs(i - idx) / win
        lo += samples[i] * (1 - diff * 0.5)
        hi += Math.abs(samples[i] - (i > 0 ? samples[i - 1] : samples[i])) * 4
      }
      lo /= win * 2
      hi  = Math.min(1, hi / (win * 2))

      // Write to targetRef — tick() will lerp audioDataRef toward these each frame
      const t  = targetRef.current
      t.bass   = Math.min(1, lo * 2.4)   // was 1.6 — low-end needs more presence
      t.mid    = Math.min(1, amp * 1.6)  // was 1.2
      t.high   = Math.min(1, hi * 3.2)   // was 2.0 — treble most underrepresented
      t.kick   = amp > 0.65 ? Math.min(1, (amp - 0.65) * 5) : 0  // lower threshold, harder hit
      t.snare  = hi > 0.3   ? Math.min(1, (hi  - 0.30) * 4) : 0  // lower threshold too
      t.energy = Math.min(1, amp * 1.6)
    }

    widget.bind(SC.Widget.Events.PLAY,          onPlay)
    widget.bind(SC.Widget.Events.PAUSE,         onPause)
    widget.bind(SC.Widget.Events.FINISH,        onFinish)
    widget.bind(SC.Widget.Events.PLAY_PROGRESS, onProgress)
  }

  // Called every frame from Three.js AudioBridge
  const tick = (elapsedSeconds) => {
    const ad = audioDataRef.current

    if (!ad.playing) {
      // Paused: decay everything to idle so the scene goes quiet
      const decay = 0.06
      ad.kick   += (IDLE.kick   - ad.kick)   * decay
      ad.snare  += (IDLE.snare  - ad.snare)  * decay
      ad.bass   += (IDLE.bass   - ad.bass)   * decay
      ad.mid    += (IDLE.mid    - ad.mid)    * decay
      ad.high   += (IDLE.high   - ad.high)   * decay
      ad.energy += (IDLE.energy - ad.energy) * decay
      return
    }

    if (usingWaveform.current) {
      // Waveform mode: lerp audioDataRef toward the latest target from onProgress
      // Different rates per band reflect how each frequency band is perceived
      const t = targetRef.current
      // Kick: instant attack (snap up), slower decay — transient must feel sharp
      ad.kick   = t.kick > ad.kick ? t.kick : ad.kick + (t.kick - ad.kick) * 0.18
      ad.snare  += (t.snare  - ad.snare)  * 0.18
      ad.bass   += (t.bass   - ad.bass)   * 0.08   // slow — bass feels heavy
      ad.mid    += (t.mid    - ad.mid)    * 0.14
      ad.high   += (t.high   - ad.high)   * 0.22   // fast — treble is percussive
      ad.energy += (t.energy - ad.energy) * 0.10
      return
    }

    // Procedural fallback (no waveform): run beat engine at full frame rate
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
