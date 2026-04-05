// NavLogo — CSS-only version.
// The full 3D logo lives in the hero canvas. Duplicating a WebGL canvas in the
// nav caused context loss on lower-end GPUs and the preview environment.
// A styled text mark keeps the brand readable at small sizes without the cost.
export default function NavLogo({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-0 cursor-pointer group"
      aria-label="CHAZ B — scroll to top"
    >
      <span
        className="font-display font-black tracking-tight leading-none select-none"
        style={{
          fontSize: '2rem',
          background: 'linear-gradient(135deg, #ffffff 40%, #0070FF 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 8px rgba(0,112,255,0.5))',
          transition: 'filter 0.3s ease',
        }}
      >
        CHAZ
      </span>
      <span
        className="font-display font-black tracking-tight leading-none select-none"
        style={{
          fontSize: '2rem',
          background: 'linear-gradient(135deg, #0070FF 0%, #00F3FF 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 8px rgba(0,243,255,0.5))',
          transition: 'filter 0.3s ease',
          marginLeft: '0.35rem',
        }}
      >
        B
      </span>
    </button>
  )
}
