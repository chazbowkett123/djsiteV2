import { motion } from 'framer-motion'
import { Calendar } from 'lucide-react'

export default function Shows() {
  return (
    <section id="shows" className="relative py-16 md:py-32 bg-charcoal noise-bg overflow-hidden">
      <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-[radial-gradient(ellipse_60%_60%_at_100%_100%,rgba(0,112,255,0.05)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-6">
        <div className="mb-10 md:mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            className="section-label"
          >
            — Live
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ delay: 0.1 }}
            className="section-title mt-4"
          >
            Upcoming Shows
          </motion.h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ delay: 0.2 }}
          className="glass rounded-xl border border-[#0070FF1A] px-4 md:px-8 py-8 md:py-12 flex flex-col items-center gap-4 text-center"
        >
          <Calendar size={28} className="text-electric-blue opacity-40" />
          <p className="font-mono text-sm text-gray-600 uppercase tracking-widest">
            Dates coming soon
          </p>
          <p className="font-sans text-xs text-gray-700 max-w-xs">
            Check back soon for upcoming show dates, or{' '}
            <button
              onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
              className="text-electric-blue hover:text-cyan-neon underline underline-offset-4 transition-colors duration-300"
            >
              send a booking inquiry
            </button>
            .
          </p>
        </motion.div>
      </div>
    </section>
  )
}
