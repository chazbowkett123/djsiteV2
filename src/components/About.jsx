import { motion } from 'framer-motion'

const fadeUp = { hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0 } }

export default function About() {
  return (
    <section id="about" className="relative py-16 md:py-32 bg-black noise-bg overflow-hidden">
      <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(ellipse_60%_60%_at_100%_50%,rgba(0,112,255,0.05)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6">
        <motion.span
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="section-label"
        >
          — About
        </motion.span>

        <motion.h2
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="section-title mt-4 mb-6"
        >
          The Sound of
          <span className="block text-transparent bg-clip-text"
            style={{ backgroundImage: 'linear-gradient(90deg, #0070FF, #00F3FF)' }}>
            CHAZ B
          </span>
        </motion.h2>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="space-y-5 text-gray-400 leading-relaxed text-base md:text-lg"
        >
          <p>
            CHAZ B is a DJ rooted in the sounds that shaped UK club culture —
            UK Garage, Dubstep, Speed Garage, and House. Drawing from the raw energy
            of underground raves and the smooth groove of late-night sessions, every
            set is a carefully curated journey through rhythm and bass.
          </p>
          <p>
            From the choppy two-step of UKG to the sub-heavy weight of Dubstep,
            CHAZ B moves between tempos and textures with precision, keeping dance
            floors locked in from first drop to last record.
          </p>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="flex flex-col sm:flex-row gap-4 mt-10"
        >
          <button
            onClick={() => document.getElementById('media')?.scrollIntoView({ behavior: 'smooth' })}
            className="btn-primary text-white"
          >
            Watch Sets
          </button>
          <button
            onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
            className="btn-outline"
          >
            Book a Show
          </button>
        </motion.div>

        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 1, delay: 0.5 }}
          className="mt-24 h-px origin-left"
          style={{ background: 'linear-gradient(90deg, #0070FF44, transparent)' }}
        />
      </div>
    </section>
  )
}
