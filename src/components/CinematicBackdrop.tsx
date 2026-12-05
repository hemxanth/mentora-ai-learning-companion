import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

/**
 * Atmosphere loop: Pexels video 13721791 by Amar Preciado (free to use).
 * Graded in CSS so the footage stays behind the interface.
 */
export function CinematicBackdrop() {
    const videoRef = useRef<HTMLVideoElement>(null)
    const reduce = useReducedMotion()
    const [failed, setFailed] = useState(false)
    const [shift, setShift] = useState({ x: 0, y: 0 })

    useEffect(() => {
        const video = videoRef.current
        if (!video || reduce || failed) return
        const play = () => {
            void video.play().catch(() => setFailed(true))
        }
        play()
        video.addEventListener('canplay', play)
        return () => video.removeEventListener('canplay', play)
    }, [reduce, failed])

    useEffect(() => {
        if (reduce) return
        const fine = window.matchMedia('(pointer: fine)').matches
        if (!fine) return
        let frame = 0
        const onMove = (event: PointerEvent) => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => {
                const x = (event.clientX / window.innerWidth - 0.5) * 18
                const y = (event.clientY / window.innerHeight - 0.5) * 12
                setShift({ x, y })
            })
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('pointermove', onMove)
        }
    }, [reduce])

    const showVideo = !failed && !reduce

    return (
        <div className="cine-root" aria-hidden="true">
            <div
                className="cine-motion"
                style={{
                    transform: reduce
                        ? undefined
                        : `translate3d(${shift.x}px, ${shift.y}px, 0) scale(1.08)`,
                }}
            >
                {showVideo ? (
                    <video
                        ref={videoRef}
                        className="cine-video"
                        autoPlay
                        muted
                        loop
                        playsInline
                        poster="/media/atmosphere-poster.jpg"
                        preload="metadata"
                        onError={() => setFailed(true)}
                    >
                        <source src="/media/atmosphere.mp4" type="video/mp4" />
                    </video>
                ) : (
                    <div
                        className="cine-fallback"
                        style={{
                            backgroundImage: 'url(/media/atmosphere-poster.jpg)',
                        }}
                    />
                )}
            </div>
            <div className="cine-grade" />
            <div className="cine-vignette" />
            <div className="cine-grid" />
            <div className="cine-flare" />
            <div className="cine-dust">
                {DUST.map((particle, index) => (
                    <span
                        key={particle.left}
                        style={{
                            left: particle.left,
                            top: particle.top,
                            animationDelay: `${index * 1.15}s`,
                            animationDuration: `${14 + (index % 5) * 2}s`,
                        }}
                    />
                ))}
            </div>
        </div>
    )
}

const DUST = [
    { left: '8%', top: '72%' },
    { left: '18%', top: '34%' },
    { left: '31%', top: '81%' },
    { left: '46%', top: '22%' },
    { left: '58%', top: '64%' },
    { left: '71%', top: '28%' },
    { left: '82%', top: '76%' },
    { left: '91%', top: '42%' },
]
