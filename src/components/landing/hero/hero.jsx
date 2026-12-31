import { useEffect, useState } from 'react'
import styles from './hero.module.css'

const loadFrames = (glob) =>
  Object.entries(glob)
    .sort(([a], [b]) => parseInt(a.match(/(\d+)\.png$/)[1]) - parseInt(b.match(/(\d+)\.png$/)[1]))
    .map(([, src]) => src)

const backFrames = loadFrames(
  import.meta.glob('../../../assets/hero/cafe_back_*.png', { eager: true, import: 'default' })
)
const frontFrames = loadFrames(
  import.meta.glob('../../../assets/hero/counter_front_*.png', { eager: true, import: 'default' })
)

const FRAME_MS = 140 
export const REVEAL_MS = 700 

export default function Hero({ revealed }) {
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    if (!revealed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setFrame((f) => (f + 1) % backFrames.length), FRAME_MS)
    return () => clearInterval(id)
  }, [revealed])

  const layer = (list, alt) =>
    list.map((src, i) => (
      <img
        key={src}
        src={src}
        alt={i === 0 ? alt : ''}
        className={styles.frame}
        style={{ opacity: i === frame ? 1 : 0 }}
        draggable="false"
      />
    ))

  return (
    <section className={styles.hero}>
      <div className={styles.stage}>
        <div className={styles.layer}>
          {layer(backFrames, 'Inside Vanny Coffee: a brick wall with a chalkboard menu, shelves of mugs and an espresso machine')}
        </div>

        {/*character goes here*/}
        <div className={styles.character} />

        <div className={styles.layer}>{layer(frontFrames, '')}</div>
      </div>

      <div
        className={styles.glow}
        style={{ opacity: revealed ? 0 : 1, transitionDuration: `${REVEAL_MS}ms` }}
      />
    </section>
  )
}
