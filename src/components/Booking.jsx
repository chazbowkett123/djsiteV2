import { useState } from 'react'
import { motion } from 'framer-motion'
import { Send, Mail, User, MessageSquare, Briefcase, ChevronDown } from 'lucide-react'

const eventTypes = ['Club Night', 'Festival', 'Private Event', 'Corporate', 'Radio Show', 'Other']

export default function Booking() {
  const [form, setForm] = useState({ name: '', email: '', type: '', date: '', venue: '', message: '' })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(false)
    try {
      const res = await fetch('https://formspree.io/f/mvzvdgdd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        setSent(true)
        setForm({ name: '', email: '', type: '', date: '', venue: '', message: '' })
        setTimeout(() => setSent(false), 5000)
      } else {
        setError(true)
      }
    } catch {
      setError(true)
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = `
    w-full bg-black/40 border border-[#ffffff0D] rounded-lg px-4 py-3
    font-sans text-sm text-gray-300 placeholder-gray-700
    focus:outline-none focus:border-[#0070FF66] focus:bg-black/60
    hover:border-[#ffffff14] transition-all duration-300
  `

  return (
    <footer id="booking" className="relative py-16 md:py-32 bg-charcoal noise-bg overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#0070FF44] to-transparent" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-[radial-gradient(ellipse_at_top,rgba(0,112,255,0.15),transparent)] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-10 md:mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            className="section-label"
          >
            — Booking Inquiry
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ delay: 0.1 }}
            className="section-title mt-4 mb-4"
          >
            Let's Create Something
            <span className="block text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(90deg, #0070FF, #00F3FF)' }}>
              Unforgettable
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ delay: 0.2 }}
            className="text-gray-500 font-sans text-sm max-w-md mx-auto"
          >
            For bookings, press requests, and collaborations — reach out below and
            we'll get back to you within 24 hours.
          </motion.p>
        </div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="glass rounded-2xl border border-[#0070FF1A] p-5 md:p-12 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="flex items-center gap-2 font-mono text-[11px] text-gray-600 uppercase tracking-widest">
                <User size={10} className="text-electric-blue" /> Name
              </label>
              <input name="name" value={form.name} onChange={handleChange} required placeholder="Your full name" className={inputClass} />
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 font-mono text-[11px] text-gray-600 uppercase tracking-widest">
                <Mail size={10} className="text-electric-blue" /> Email
              </label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required placeholder="your@email.com" className={inputClass} />
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 font-mono text-[11px] text-gray-600 uppercase tracking-widest">
                <Briefcase size={10} className="text-electric-blue" /> Event Type
              </label>
              <div className="relative">
                <select name="type" value={form.type} onChange={handleChange} className={`${inputClass} appearance-none pr-8`}>
                  <option value="" disabled>Select event type</option>
                  {eventTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 font-mono text-[11px] text-gray-600 uppercase tracking-widest">
                <MessageSquare size={10} className="text-electric-blue" /> Event Date
              </label>
              <input type="date" name="date" value={form.date} onChange={handleChange} className={`${inputClass} [color-scheme:dark]`} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 font-mono text-[11px] text-gray-600 uppercase tracking-widest">Venue / Location</label>
            <input name="venue" value={form.venue} onChange={handleChange} placeholder="Club name, city, country" className={inputClass} />
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 font-mono text-[11px] text-gray-600 uppercase tracking-widest">
              <MessageSquare size={10} className="text-electric-blue" /> Message
            </label>
            <textarea name="message" value={form.message} onChange={handleChange} rows={5} placeholder="Tell me about the event, expected crowd size, time slot, and any other relevant details..." className={`${inputClass} resize-none`} />
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="font-mono text-xs text-gray-700">
              {error
                ? <span className="text-red-400">Something went wrong — please try again.</span>
                : <>Response within <span className="text-electric-blue">24 hours</span></>
              }
            </p>
            <motion.button
              type="submit"
              disabled={submitting || sent}
              whileHover={{ scale: submitting ? 1 : 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="btn-primary text-white flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {sent
                ? <>Sent! <span className="text-cyan-neon">✓</span></>
                : submitting
                ? <>Sending…</>
                : <><Send size={14} /> Send Inquiry</>
              }
            </motion.button>
          </div>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ delay: 0.4 }}
          className="mt-10 md:mt-16 pt-8 border-t border-[#ffffff06] flex flex-col md:flex-row items-center justify-between gap-4 text-center"
        >
          <span className="font-display font-bold text-lg tracking-widest uppercase text-white">
            CHAZ<span className="text-electric-blue"> B</span>
          </span>
          <span className="font-mono text-xs text-gray-700">
            © {new Date().getFullYear()} CHAZ B. All rights reserved.
          </span>
          <a href="mailto:charlie.bowkett@gmail.com" className="font-mono text-xs text-gray-600 hover:text-cyan-neon transition-colors duration-300">
            charlie.bowkett@gmail.com
          </a>
        </motion.div>
      </div>
    </footer>
  )
}
