import { motion } from 'framer-motion'

const genres = [
  { name: 'UK Garage', size: 'lg', hot: true },
  { name: 'Dubstep', size: 'lg', hot: true },
  { name: 'Speed Garage', size: 'lg', hot: true },
  { name: 'House', size: 'lg', hot: true },
  { name: '2-Step', size: 'md' },
  { name: 'Grime', size: 'md' },
  { name: 'Bassline', size: 'md' },
  { name: 'Deep House', size: 'md' },
  { name: 'Brostep', size: 'sm' },
  { name: 'Future Garage', size: 'sm' },
  { name: 'UK Bass', size: 'sm' },
  { name: 'Tech House', size: 'sm' },
  { name: 'Jungle', size: 'sm' },
  { name: 'Drum & Bass', size: 'md' },
]

const sizeMap = {
  lg: 'text-base px-5 py-3 font-semibold',
  md: 'text-sm px-4 py-2.5',
  sm: 'text-xs px-3 py-2 text-gray-500',
}


export default function Genres() {
  return (
    <section id="genres" className="relative py-16 md:py-32 bg-charcoal noise-bg overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_50%_100%,rgba(0,112,255,0.06)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-10 md:mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            className="section-label"
          >
            — Genres & Style
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="section-title mt-4"
          >
            The Sound Spectrum
          </motion.h2>
        </div>

        {/* Tag cloud */}
        <div className="flex flex-wrap justify-center gap-3">
          {genres.map(({ name, size, hot }, i) => (
            <motion.span
              key={name}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              className={`
                ${sizeMap[size]}
                font-mono uppercase tracking-wider rounded
                border transition-all duration-300 cursor-default
                ${hot
                  ? 'border-[#0070FF66] text-electric-blue hover:border-cyan-neon hover:text-cyan-neon hover:shadow-[0_0_16px_rgba(0,243,255,0.4)]'
                  : 'border-[#ffffff0D] text-gray-500 hover:border-[#0070FF44] hover:text-electric-blue hover:shadow-[0_0_12px_rgba(0,112,255,0.3)]'
                }
              `}
            >
              {name}
            </motion.span>
          ))}
        </div>
      </div>
    </section>
  )
}
