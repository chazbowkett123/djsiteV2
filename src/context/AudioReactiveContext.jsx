import { createContext, useContext, useRef } from 'react'

// Shared ref — updated every frame, read in Three.js useFrame without causing re-renders
const AudioReactiveContext = createContext(null)

/**
 * Procedural beat engine modelled on UKG / House rhythm patterns (~138 BPM).
 * Call tick(elapsedSeconds) each frame to update values.
 */
export function createBeatEngine(bpm = 138) {
  const beatDur = 60 / bpm       // seconds per beat
  const barDur  = beatDur * 4    // seconds per 4/4 bar

  return {
    bpm,
    tick(t) {
      const barPos  = (t % barDur)  / barDur   // 0..1 over the bar
      const beatPos = (t % beatDur) / beatDur  // 0..1 over one beat

      // Sharp exponential decay gives a convincing transient "hit"
      const hit = (phase) => Math.exp(-phase * 14)

      // UKG kick pattern: 1 and 3 (with slight upbeat on 2.5)
      const bar = (t % barDur)
      const kickHits = [0, beatDur * 2, beatDur * 2.5]
      let kick = 0
      for (const kh of kickHits) {
        const diff = Math.min(Math.abs(bar - kh), barDur - Math.abs(bar - kh))
        kick = Math.max(kick, hit(diff * 10))
      }

      // Snare on 2 & 4
      const snareHits = [beatDur, beatDur * 3]
      let snare = 0
      for (const sh of snareHits) {
        const diff = Math.abs(bar - sh)
        snare = Math.max(snare, hit(diff * 12))
      }

      // Bass: sustained low rumble that spikes with kick
      const bass = 0.25 + kick * 0.75

      // Hi-hat: 1/8th note pulse
      const hihatPhase = (t % (beatDur / 2)) / (beatDur / 2)
      const hihat = hit(hihatPhase * 6) * 0.6

      // Overall energy envelope (slow swell)
      const energy = 0.5 + Math.sin(t * 0.4) * 0.3 + Math.sin(t * 0.13) * 0.2

      return { kick, snare, bass, hihat, energy, beatPos, barPos }
    },
  }
}

export function AudioReactiveProvider({ children }) {
  const dataRef = useRef({
    kick: 0, snare: 0, bass: 0, hihat: 0, energy: 0.5,
    beatPos: 0, barPos: 0, playing: false, trackTitle: null,
  })
  const engineRef = useRef(createBeatEngine(138))

  // Called every frame from the Three.js canvas
  const tick = (elapsedSeconds) => {
    if (!dataRef.current.playing) return
    const vals = engineRef.current.tick(elapsedSeconds)
    Object.assign(dataRef.current, vals)
  }

  return (
    <AudioReactiveContext.Provider value={{ dataRef, tick, engineRef }}>
      {children}
    </AudioReactiveContext.Provider>
  )
}

export function useAudioReactive() {
  return useContext(AudioReactiveContext)
}
