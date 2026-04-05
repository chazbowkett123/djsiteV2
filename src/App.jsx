import { AudioVisualizerProvider } from './context/AudioVisualizerBridge'
import Nav from './components/Nav'
import Hero from './components/Hero'
import About from './components/About'
import Genres from './components/Genres'
import Media from './components/Media'
import Shows from './components/Shows'
import Links from './components/Links'
import Booking from './components/Booking'
import MiniPlayer from './components/MiniPlayer'

export default function App() {
  return (
    <AudioVisualizerProvider>
      <div className="bg-black text-white min-h-screen">
        <Nav />
        <main>
          <Hero />
          <About />
          <Genres />
          <Media />
          <Shows />
          <Links />
        </main>
        <Booking />
        <MiniPlayer />
      </div>
    </AudioVisualizerProvider>
  )
}
