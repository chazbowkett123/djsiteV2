import { useRef } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import HeroScene from './HeroScene'

export default function Hero() {
  // Ref to the vignette overlay div — HeroScene writes to its style.opacity each frame
  const vignetteRef = useRef(null)

  const scrollDown = () => {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative w-full h-screen min-h-[600px] overflow-hidden bg-black noise-bg">
      {/* Radial gradient backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_50%,rgba(0,112,255,0.08)_0%,transparent_70%)]" />

      {/* Scan-line effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
        <div
          className="absolute w-full h-px bg-gradient-to-r from-transparent via-cyan-neon to-transparent animate-scan-line"
          style={{ animationDuration: '5s' }}
        />
      </div>

      {/* 3D Canvas — full bleed */}
      <div className="absolute inset-0">
        <HeroScene vignetteRef={vignetteRef} />
      </div>

      {/*
        Audio-reactive vignette.
        The div itself is a radial gradient that darkens the screen edges.
        HeroScene sets opacity (0 = invisible vignette / bright, 1 = full dark edges).
        We invert the logic: opacity is the "pull-back" amount, so we use
        a CSS trick — we render TWO layers:
          1. A static dark vignette at full opacity (always present, subtle)
          2. A "counter-glow" layer whose opacity HeroScene drives upward on loud beats
      */}
      {/* Static dark vignette — always present */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 70% 70% at 50% 50%, transparent 30%, rgba(0,0,0,0.85) 100%)',
        }}
      />
      {/* Reactive glow layer — expands on bass/kick, driven by HeroScene */}
      <div
        ref={vignetteRef}
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(0,112,255,0.18) 0%, rgba(0,243,255,0.06) 45%, transparent 70%)',
          opacity: 0,
          transition: 'opacity 60ms linear',
        }}
      />

      {/* Content overlay */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-6 pointer-events-none">
        {/* Status pill */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="flex items-center gap-2 glass px-4 py-2 rounded-full mb-8 pointer-events-auto"
        >
          <span className="w-2 h-2 rounded-full bg-cyan-neon animate-pulse" />
          <span className="font-mono text-xs text-cyan-neon tracking-[0.2em] uppercase">
            Available for Bookings
          </span>
        </motion.div>

        {/* Genre tagline — sits at the bottom, clear of the 3D logo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut' }}
          className="mt-auto mb-20 md:mb-16"
        >
          <div className="flex flex-wrap justify-center items-center gap-x-3 gap-y-1 font-mono text-xs md:text-base text-gray-500 tracking-[0.2em] md:tracking-[0.4em] uppercase">
            <span>UKG</span>
            <span className="text-electric-blue hidden sm:inline">·</span>
            <span>Dubstep</span>
            <span className="text-electric-blue hidden sm:inline">·</span>
            <span>Speed Garage</span>
            <span className="text-electric-blue hidden sm:inline">·</span>
            <span>House</span>
          </div>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.button
        onClick={scrollDown}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 text-gray-600 hover:text-cyan-neon transition-colors duration-300 group"
      >
        <span className="font-mono text-[10px] tracking-[0.3em] uppercase">Scroll</span>
        <ChevronDown size={16} className="animate-bounce group-hover:text-cyan-neon" />
      </motion.button>

      {/* Corner decorations */}
      <div className="absolute top-20 left-6 w-8 h-8 md:w-16 md:h-16 border-l border-t border-[#0070FF33] pointer-events-none" />
      <div className="absolute top-20 right-6 w-8 h-8 md:w-16 md:h-16 border-r border-t border-[#0070FF33] pointer-events-none" />
      <div className="absolute bottom-20 left-6 w-8 h-8 md:w-16 md:h-16 border-l border-b border-[#0070FF33] pointer-events-none" />
      <div className="absolute bottom-20 right-6 w-8 h-8 md:w-16 md:h-16 border-r border-b border-[#0070FF33] pointer-events-none" />
    </section>
  )
}
