import { useEffect, useRef, useState } from 'react'
import styles from './landing.module.css'
import { REVEAL_MS } from './hero/hero.jsx'

const frames = Object.entries(
  import.meta.glob('../../assets/landing/door_frame_*.png', { eager: true, import: 'default' })
)
  .sort(([a], [b]) => parseInt(a.match(/(\d+)\.png$/)[1]) - parseInt(b.match(/(\d+)\.png$/)[1]))
  .map(([, src]) => src)
  
const DURATION = 3200 

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const FORWARD_KEYS = ['ArrowDown', 'PageDown', ' ', 'Enter']
const BACK_KEYS = ['ArrowUp', 'PageUp', 'Home']

// onEnter runs once you're through the door, onLeave when you head back out
export default function Landing({ onEnter, onLeave }) {
  const [progress, setProgress] = useState(0) // 0 = outside, 1 = inside
  const enterRef = useRef(null)
  const sectionRef = useRef(null)
  const callbacks = useRef({})

  useEffect(() => {
    callbacks.current = { onEnter, onLeave }
  })

  useEffect(() => {
    const root = document.documentElement
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let current = 0
    let playing = false
    let raf = 0
    let touchY = 0
    let timer = 0

    // Where the café starts on the page
    const heroTop = () => sectionRef.current.offsetHeight

    // Always start outside, even after a reload
    history.scrollRestoration = 'manual'
    window.scrollTo({ top: 0, behavior: 'instant' })

    const lock = (locked) => { root.style.overflow = locked ? 'hidden' : '' }

    const play = (target) => {
      if (playing || current === target) return
      playing = true
      lock(true)
      const from = current
      const duration = reducedMotion.matches ? 0 : DURATION
      let start
      const step = (now) => {
        start ??= now
        const t = duration ? clamp((now - start) / duration) : 1
        current = from + (target - from) * t
        setProgress(current)
        if (t < 1) {
          raf = requestAnimationFrame(step)
        } else {
          playing = false
          if (target === 1) {
            // The screen is solid light now, so jumping down to the café can't be seen
            window.scrollTo({ top: heroTop(), behavior: 'instant' })
            lock(false)
            callbacks.current.onEnter?.()
          }
        }
      }
      raf = requestAnimationFrame(step)
    }

    const handle = (direction) => {
      if (playing) return true
      if (current === 0) {
        if (direction > 0) play(1)
        return true
      }
      if (direction < 0 && window.scrollY <= heroTop() + 1) {
        // Let the café fade back to light, then jump up and walk back out
        playing = true
        lock(true)
        callbacks.current.onLeave?.()
        const delay = reducedMotion.matches ? 0 : REVEAL_MS
        timer = setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'instant' })
          playing = false
          play(0)
        }, delay)
        return true
      }
      return false
    }

    const onWheel = (e) => {
      if (e.ctrlKey || !e.deltaY) return 
      if (handle(e.deltaY)) e.preventDefault()
    }
    const onTouchStart = (e) => { touchY = e.touches[0].clientY }
    const onTouchMove = (e) => {
      if (e.touches.length > 1) return
      const swipe = touchY - e.touches[0].clientY
      if (Math.abs(swipe) < 8) return
      if (handle(swipe) && e.cancelable) e.preventDefault()
    }
    const onKeyDown = (e) => {
      if (e.target.closest?.('a, button, input, textarea, select')) return
      const direction = FORWARD_KEYS.includes(e.key) ? 1 : BACK_KEYS.includes(e.key) ? -1 : 0
      if (direction && handle(direction)) e.preventDefault()
    }

    // Keep the café lined up with the screen if the window is resized
    const onResize = () => {
      if (current === 1 && !playing && window.scrollY < heroTop()) {
        window.scrollTo({ top: heroTop(), behavior: 'instant' })
      }
    }

    enterRef.current = () => play(1)
    lock(true)
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      lock(false)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const frame = Math.min(frames.length - 1, Math.floor(clamp(progress / 0.5) * frames.length))

  const walk = clamp((progress - 0.15) / 0.85)
  const scale = 8 ** (walk * walk)
  const glow = clamp((walk - 0.75) / 0.25)

  return (
    <section ref={sectionRef} className={styles.landing}>
      <div className={styles.scene}>
        <div className={styles.stage}>
          <div className={styles.zoom} style={{ transform: `scale(${scale})` }}>
            {frames.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={i === 0 ? 'Pixel art storefront of Vanny Coffee at dusk' : ''}
                className={styles.frame}
                style={{ opacity: i === frame ? 1 : 0 }}
                draggable="false"
              />
            ))}
          </div>
        </div>

        <div className={styles.glow} style={{ opacity: glow }} />

        <button
          type="button"
          className={styles.hint}
          style={{ opacity: progress > 0 ? 0 : 1 }}
          disabled={progress > 0}
          onClick={() => enterRef.current?.()}
        >
          <span className={styles.hintText}>scroll to come in</span>
            <svg className={styles.arrow} viewBox="0 0 7 4" aria-hidden="true" shapeRendering="crispEdges">
                <path d="M0 0h1v1H0zM6 0h1v1H6zM1 1h1v1H1zM5 1h1v1H5zM2 2h1v1H2zM4 2h1v1H4zM3 3h1v1H3z" />
            </svg>
        </button>
      </div>
    </section>
  )
}