import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Instagram, ExternalLink, Users, Play } from 'lucide-react'

function TikTokIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z" />
    </svg>
  )
}

function SpotifyIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
    </svg>
  )
}

function AppleMusicIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026C4.786.07 4.043.15 3.34.428 2.004.958 1.04 1.88.475 3.208a5.23 5.23 0 00-.39 1.57c-.06.542-.08 1.085-.084 1.63L0 6.5v11c.002.137.007.274.013.41.03.932.14 1.86.507 2.73.45 1.068 1.2 1.87 2.26 2.38a6.4 6.4 0 002.04.52c.47.05.94.07 1.41.073.12.003.24.005.36.005h11.83c.12 0 .24-.002.36-.005.47-.003.94-.023 1.41-.073a6.4 6.4 0 002.04-.52c1.06-.51 1.81-1.312 2.26-2.38.367-.87.477-1.798.507-2.73.006-.136.01-.273.013-.41V6.5c-.003-.125-.005-.25-.009-.376zM17.5 7.5H13V16c0 1.378-1.122 2.5-2.5 2.5S8 17.378 8 16s1.122-2.5 2.5-2.5c.568 0 1.088.19 1.5.506V5.5h5.5v2z" />
    </svg>
  )
}

function SoundCloudIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M11.56 8.87V17h8.76c1.33-.01 2.4-1.07 2.4-2.4 0-1.29-1.02-2.35-2.3-2.4.06-.27.1-.55.1-.83 0-2.17-1.76-3.93-3.93-3.93-1.27 0-2.39.58-3.13 1.49-.43-.31-.96-.5-1.53-.5-1.41 0-2.55 1.14-2.55 2.55 0 .17.02.33.05.48.11-.01.23-.02.35-.02.86 0 1.65.3 2.27.81L11.56 8.87zM0 15.27c0 .96.78 1.73 1.73 1.73s1.73-.78 1.73-1.73v-3.6c0-.96-.78-1.73-1.73-1.73S0 10.71 0 11.67v3.6zm4.27 1.37c0 .96.78 1.73 1.73 1.73.96 0 1.73-.78 1.73-1.73V9.63c0-.96-.78-1.73-1.73-1.73-.96 0-1.73.78-1.73 1.73v7.01zm3.46.37c0 .96.78 1.73 1.73 1.73.96 0 1.73-.78 1.73-1.73V9.29c0-.96-.78-1.73-1.73-1.73-.96 0-1.73.78-1.73 1.73v7.72z" />
    </svg>
  )
}

// TikTok embed loader — loads the official TikTok embed script once
function TikTokEmbed() {
  const ref = useRef(null)

  useEffect(() => {
    // Load TikTok embed script if not already loaded
    if (!document.querySelector('script[src="https://www.tiktok.com/embed.js"]')) {
      const script = document.createElement('script')
      script.src = 'https://www.tiktok.com/embed.js'
      script.async = true
      document.body.appendChild(script)
    } else {
      // Re-process existing embeds if script already loaded
      if (window.tiktok) window.tiktok.reload()
    }
  }, [])

  return (
    <div ref={ref} className="flex justify-center">
      <blockquote
        className="tiktok-embed"
        cite="https://www.tiktok.com/@dj_chazb"
        data-unique-id="dj_chazb"
        data-embed-type="creator"
        style={{ maxWidth: '780px', minWidth: '288px', width: '100%' }}
      >
        <section>
          <a target="_blank" rel="noopener noreferrer" href="https://www.tiktok.com/@dj_chazb">
            @dj_chazb
          </a>
        </section>
      </blockquote>
    </div>
  )
}


export default function Links() {
  return (
    <section id="links" className="relative py-16 md:py-32 bg-black noise-bg overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_50%,rgba(0,112,255,0.05)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-6">
        <div className="text-center mb-10 md:mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            className="section-label"
          >
            — Connect
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ delay: 0.1 }}
            className="section-title mt-4"
          >
            Find Me Online
          </motion.h2>
        </div>

        {/* Featured: Instagram + TikTok — large cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          {/* Instagram */}
          <motion.a
            href="https://www.instagram.com/dj_chazb/"
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
            className="group relative rounded-2xl overflow-hidden border border-[#ffffff08] hover:border-[#E1306C44] transition-all duration-300"
            onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 40px rgba(225,48,108,0.25)' }}
            onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none' }}
          >
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#833ab420] via-[#fd179420] to-[#fcb04520] group-hover:from-[#833ab430] group-hover:via-[#fd179430] group-hover:to-[#fcb04530] transition-all duration-500" />
            <div className="relative p-5 md:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)', boxShadow: '0 0 20px rgba(225,48,108,0.4)' }}>
                  <Instagram size={26} className="text-white" />
                </div>
                <ExternalLink size={14} className="text-gray-600 group-hover:text-[#E1306C] transition-colors duration-300 mt-1" />
              </div>
              <div className="mb-2">
                <span className="font-display font-bold text-2xl text-white">Instagram</span>
              </div>
              <div className="font-mono text-sm mb-4" style={{ color: '#fd1d1dCC' }}>@dj_chazb</div>
              <p className="font-sans text-sm text-gray-500 mb-6 leading-relaxed">
                Behind the scenes, tour life, studio sessions and more.
              </p>
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-mono text-xs font-semibold text-white uppercase tracking-wider transition-all duration-300 group-hover:scale-105"
                style={{ background: 'linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)' }}>
                <Users size={12} /> Follow on Instagram
              </div>
            </div>
          </motion.a>

          {/* TikTok */}
          <motion.a
            href="https://www.tiktok.com/@dj_chazb"
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="group relative rounded-2xl overflow-hidden border border-[#ffffff08] hover:border-[#00F2EA44] transition-all duration-300"
            onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 40px rgba(0,242,234,0.2)' }}
            onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none' }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#00F2EA15] via-[#010101] to-[#EE1D5215] group-hover:from-[#00F2EA22] group-hover:to-[#EE1D5222] transition-all duration-500" />
            <div className="relative p-5 md:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-black border border-[#00F2EA33]"
                  style={{ boxShadow: '0 0 20px rgba(0,242,234,0.3)' }}>
                  <TikTokIcon size={26} />
                </div>
                <ExternalLink size={14} className="text-gray-600 group-hover:text-[#00F2EA] transition-colors duration-300 mt-1" />
              </div>
              <div className="mb-2">
                <span className="font-display font-bold text-2xl text-white">TikTok</span>
              </div>
              <div className="font-mono text-sm mb-4 text-[#00F2EACC]">@dj_chazb</div>
              <p className="font-sans text-sm text-gray-500 mb-6 leading-relaxed">
                Clips, set previews, DJ tips and viral moments.
              </p>
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all duration-300 group-hover:scale-105 bg-black border border-[#00F2EA44] text-[#00F2EA]"
                style={{ boxShadow: '0 0 12px rgba(0,242,234,0.2)' }}>
                <Play size={12} fill="currentColor" /> Follow on TikTok
              </div>
            </div>
          </motion.a>
        </div>

        {/* TikTok profile embed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="glass rounded-2xl border border-[#00F2EA1A] overflow-hidden mb-10 p-3 md:p-4"
        >
          <div className="flex items-center gap-2 mb-4 px-2">
            <TikTokIcon size={14} />
            <span className="font-mono text-xs text-gray-600 uppercase tracking-widest">Latest from TikTok</span>
          </div>
          <TikTokEmbed />
        </motion.div>

      </div>
    </section>
  )
}
