import { motion } from 'framer-motion'
import { Radio, ExternalLink } from 'lucide-react'

const videos = [
  {
    title: 'CHAZ B — Live Set Vol. 1',
    youtubeId: '0YPMx6cgs-U',
    startSeconds: 468,
  },
  {
    title: 'CHAZ B — Live Set Vol. 2',
    youtubeId: '_WcYJ6bsMQ8',
    startSeconds: 6256,
  },
  {
    title: 'CHAZ B — Live Set Vol. 3',
    youtubeId: 'TvxvWUROME4',
    startSeconds: 1634,
  },
]

function VideoCard({ video, index }) {
  const embedUrl = `https://www.youtube.com/embed/${video.youtubeId}?start=${video.startSeconds}&rel=0&modestbranding=1`

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: index * 0.12 }}
      className="group glass-light rounded-xl overflow-hidden border border-[#ffffff06] hover:border-[#0070FF33] transition-all duration-300"
    >
      <div className="relative aspect-video">
        <iframe
          src={embedUrl}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
      <div className="px-4 py-3">
        <h3 className="font-display font-semibold text-sm text-gray-300 group-hover:text-white transition-colors duration-300">
          {video.title}
        </h3>
      </div>
    </motion.div>
  )
}

export default function Media() {
  return (
    <section id="media" className="relative py-16 md:py-32 bg-black noise-bg overflow-hidden">
      <div className="absolute top-0 left-0 w-1/3 h-full bg-[radial-gradient(ellipse_70%_50%_at_0%_50%,rgba(0,112,255,0.05)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-10 md:mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            className="section-label"
          >
            — Media
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ delay: 0.1 }}
            className="section-title mt-4"
          >
            Sets & Mixes
          </motion.h2>
        </div>

        {/* YouTube video grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10 md:mb-20">
          {videos.map((video, i) => <VideoCard key={video.youtubeId} video={video} index={i} />)}
        </div>

        {/* SoundCloud section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <Radio size={16} className="text-electric-blue" />
            <span className="section-label">SoundCloud</span>
            <a
              href="https://soundcloud.com/chazbowkett/tracks"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto flex items-center gap-1.5 font-mono text-xs text-gray-600 hover:text-cyan-neon transition-colors duration-300"
            >
              View all tracks <ExternalLink size={11} />
            </a>
          </div>

          <div className="glass rounded-xl border border-[#0070FF22] overflow-hidden">
            <iframe
              width="100%"
              height="300"
              scrolling="no"
              frameBorder="no"
              allow="autoplay"
              src="https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/chazbowkett/tracks&color=%230070ff&auto_play=false&hide_related=false&show_comments=false&show_user=true&show_reposts=false&show_teaser=true&visual=true"
              title="CHAZ B on SoundCloud"
              className="block md:!h-[450px]"
            />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
