import { useEffect, useRef, useState } from 'react'
import styles from './landing.module.css'

const frames = Object.entries(
  import.meta.glob('../../assets/landing/door_frame_*.png', { eager: true, import: 'default' })
)
  .sort(([a], [b]) => parseInt(a.match(/(\d+)\.png$/)[1]) - parseInt(b.match(/(\d+)\.png$/)[1]))
  .map(([, src]) => src)
  
const DURATION = 3200 

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const FORWARD_KEYS = ['ArrowDown', 'PageDown', ' ', 'Enter']
const BACK_KEYS = ['ArrowUp', 'PageUp', 'Home']

export default function Landing() {
  const [progress, setProgress] = useState(0) // 0 = outside, 1 = inside
  const enterRef = useRef(null)

  useEffect(() => {
    const root = document.documentElement
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let current = 0
    let playing = false
    let raf = 0
    let touchY = 0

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
          lock(target === 0)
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
      if (direction < 0 && window.scrollY <= 0) {
        play(0)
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

    enterRef.current = () => play(1)
    lock(true)
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(raf)
      lock(false)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const frame = Math.min(frames.length - 1, Math.floor(clamp(progress / 0.5) * frames.length))

  const walk = clamp((progress - 0.15) / 0.85)
  const scale = 8 ** (walk * walk)
  const glow = clamp((walk - 0.75) / 0.25)

  return (
    <section className={styles.landing}>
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
          className={`${styles.hint} button_2`}
          style={{ opacity: progress > 0 ? 0 : 1 }}
          disabled={progress > 0}
          onClick={() => enterRef.current?.()}
        >
          scroll to come in
        </button>
      </div>
    </section>
  )
}