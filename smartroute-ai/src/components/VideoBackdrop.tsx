import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

export function VideoBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduce = useReducedMotion()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (reduce) {
      video.pause()
      return
    }
    void video.play().catch(() => setFailed(true))
  }, [reduce])

  return (
    <div className="sr-video" aria-hidden="true">
      {!failed && (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          poster="/media/city-night-poster.jpg"
          preload="metadata"
          onError={() => setFailed(true)}
        >
          <source src="/media/city-night.mp4" type="video/mp4" />
        </video>
      )}
      <div
        className="sr-poster"
        style={{
          display: failed || reduce ? 'block' : 'none',
          background:
            'url(/media/city-night-poster.jpg) center/cover no-repeat, #071018',
        }}
      />
      <div className="sr-shade" />
      <div className="sr-particles">
        {[
          ['12%', '70%'],
          ['28%', '40%'],
          ['70%', '62%'],
          ['84%', '30%'],
          ['48%', '78%'],
          ['62%', '18%'],
        ].map(([left, top], index) => (
          <span key={left} style={{ left, top, animationDelay: `${index * 0.8}s` }} />
        ))}
      </div>
    </div>
  )
}
