import { useState } from 'react'
import './App.css'
import Landing from './components/landing/landing.jsx'
import Hero from './components/landing/hero/hero.jsx'
import './styles/globals.css'

function App() {
  const [inside, setInside] = useState(false)

  return (
    <>
      <Landing onEnter={() => setInside(true)} onLeave={() => setInside(false)} />
      <Hero revealed={inside} />
    </>
  )
}

export default App
