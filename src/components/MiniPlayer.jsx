import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, Music, Volume2, ChevronDown, ChevronUp } from 'lucide-react'
import { useAudioData } from '../context/AudioVisualizerBridge'

const SC_EMBED_URL =
  'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/chazbowkett/tracks' +
  '&auto_play=false&hide_related=true&show_comments=false&show_user=false' +
  '&show_reposts=false&show_teaser=false&visual=false&buying=false' +
  '&liking=false&download=false&sharing=false&color=%230070ff'

export default function MiniPlayer() {
  const iframeRef  = useRef(null)
  const widgetRef  = useRef(null)
  const startedRef = useRef(false)

  const [ready,      setReady]      = useState(false)
  const [playing,    setPlaying]    = useState(false)
  const [trackTitle, setTrackTitle] = useState(null)
  const [minimised,  setMinimised]  = useState(false)
  const [prompted,   setPrompted]   = useState(false)  // "click to enable audio"

  const { connectWidget } = useAudioData()

  // Load SC Widget API then wire up events
  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://w.soundcloud.com/player/api.js'
    script.async = true
    script.onload = () => {
      if (!iframeRef.current || !window.SC) return
      const widget = window.SC.Widget(iframeRef.current)
      widgetRef.current = widget

      widget.bind(window.SC.Widget.Events.READY, () => {
        setReady(true)
        setPrompted(true)
        // Wire audio-reactive events into the bridge
        connectWidget(widget)
        // Pick a random track from the playlist
        widget.getSounds((sounds) => {
          if (!sounds?.length) return
          const idx = Math.floor(Math.random() * sounds.length)
          widget.skip(idx)
        })
      })

      widget.bind(window.SC.Widget.Events.PLAY, () => {
        setPlaying(true)
        widget.getCurrentSound((sound) => {
          if (sound?.title) setTrackTitle(sound.title)
        })
      })

      widget.bind(window.SC.Widget.Events.PAUSE, () => {
        setPlaying(false)
      })

      widget.bind(window.SC.Widget.Events.FINISH, () => {
        // Auto-advance to next track
        widget.next()
      })
    }
    document.body.appendChild(script)
    return () => { if (script.parentNode) document.body.removeChild(script) }
  }, [connectWidget])

  // Play on first interaction anywhere on the page
  useEffect(() => {
    const handleInteraction = () => {
      if (startedRef.current || !widgetRef.current) return
      startedRef.current = true
      widgetRef.current.play()
      setPrompted(false)
    }
    window.addEventListener('click',     handleInteraction, { once: true })
    window.addEventListener('keydown',   handleInteraction, { once: true })
    window.addEventListener('touchstart',handleInteraction, { once: true })
    return () => {
      window.removeEventListener('click',      handleInteraction)
      window.removeEventListener('keydown',    handleInteraction)
      window.removeEventListener('touchstart', handleInteraction)
    }
  }, [])

  const toggle = () => {
    if (!widgetRef.current) return
    if (playing) {
      widgetRef.current.pause()
    } else {
      startedRef.current = true
      setPrompted(false)
      widgetRef.current.play()
    }
  }

  // Animated waveform bars (driven by beat data)
  const WaveformBars = () => {
    const bars = 24
    return (
      <div className="flex items-center gap-px h-6">
        {[...Array(bars)].map((_, i) => {
          const base = 0.2 + Math.sin(i * 0.7) * 0.15
          return (
            <motion.div
              key={i}
              className="w-0.5 rounded-full"
              style={{ background: 'linear-gradient(180deg, #00F3FF, #0070FF)' }}
              animate={playing ? {
                height: ['20%', `${40 + Math.sin(i * 0.9) * 30}%`, '20%'],
              } : { height: '20%' }}
              transition={playing ? {
                duration: 0.4 + (i % 5) * 0.07,
                repeat: Infinity,
                repeatType: 'mirror',
                ease: 'easeInOut',
                delay: (i * 0.03) % 0.3,
              } : {}}
            />
          )
        })}
      </div>
    )
  }

  return (
    <>
      {/* Hidden SC iframe */}
      <iframe
        ref={iframeRef}
        src={SC_EMBED_URL}
        title="SoundCloud Player"
        className="absolute opacity-0 pointer-events-none w-px h-px"
        allow="autoplay"
        aria-hidden="true"
      />

      {/* "Click anywhere to play" prompt */}
      <AnimatePresence>
        {prompted && ready && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ delay: 1.5, duration: 0.5 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
          >
            <div className="glass px-5 py-2.5 rounded-full border border-[#0070FF33] flex items-center gap-2">
              <Volume2 size={13} className="text-electric-blue animate-pulse" />
              <span className="font-mono text-xs text-gray-400 tracking-widest uppercase whitespace-nowrap">
                Click anywhere to enable audio
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating mini-player */}
      <AnimatePresence>
        {ready && (
          <motion.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2, duration: 0.6, ease: 'easeOut' }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50"
            style={{ width: 'min(420px, calc(100vw - 32px))' }}
          >
            <div className="glass rounded-2xl border border-[#0070FF22] overflow-hidden shadow-[0_0_30px_rgba(0,112,255,0.15)]">
              {/* Main bar */}
              <div className="flex items-center gap-3 px-4 py-3">
                {/* Play/Pause */}
                <button
                  onClick={toggle}
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 hover:scale-110"
                  style={{
                    background: playing
                      ? 'linear-gradient(135deg, #0070FF, #00F3FF)'
                      : 'rgba(0,112,255,0.15)',
                    border: '1px solid rgba(0,112,255,0.4)',
                    boxShadow: playing ? '0 0 16px rgba(0,112,255,0.5)' : 'none',
                  }}
                >
                  {playing
                    ? <Pause size={14} fill="white" className="text-white" />
                    : <Play  size={14} fill="white" className="text-white ml-0.5" />
                  }
                </button>

                {/* Track info + waveform */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Music size={9} className="text-electric-blue shrink-0" />
                    <span className="font-mono text-[10px] text-electric-blue uppercase tracking-widest truncate">
                      {playing ? 'Now Playing' : 'SoundCloud'}
                    </span>
                  </div>
                  <p className="font-display text-xs font-semibold text-gray-300 truncate leading-tight">
                    {trackTitle ?? 'CHAZ B — Select a track'}
                  </p>
                </div>

                <div className="hidden sm:block">
                  <WaveformBars />
                </div>

                {/* Minimise toggle */}
                <button
                  onClick={() => setMinimised(m => !m)}
                  className="text-gray-600 hover:text-gray-400 transition-colors shrink-0 ml-1"
                >
                  {minimised ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
