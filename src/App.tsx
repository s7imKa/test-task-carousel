import { useEffect, useState } from 'react'
import './App.css'
import ImageCarousel, { type CarouselImage } from './components/ImageCarousel'

type PicsumItem = {
  id: string
  author: string
}

function App() {
  const [images, setImages] = useState<CarouselImage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const loadImages = async () => {
      try {
        setIsLoading(true)
        setError(null)

        const response = await fetch('https://picsum.photos/v2/list?page=3&limit=18', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Failed to load images (${response.status})`)
        }

        const data: PicsumItem[] = await response.json()

        setImages(
          data.map((item) => ({
            id: item.id,
            author: item.author,
            url: `https://picsum.photos/id/${item.id}/1200/800?auto=format&fit=crop&w=1200&q=80`,
          })),
        )
      } catch (error_) {
        if (error_ instanceof DOMException && error_.name === 'AbortError') {
          return
        }

        setError(error_ instanceof Error ? error_.message : 'Something went wrong while loading images.')
      } finally {
        setIsLoading(false)
      }
    }

    loadImages()

    return () => controller.abort()
  }, [])

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Picsum playground</p>
          <h1>Image Carousel</h1>
          <p className="lead">
            Infinite scrolling, responsive visible counts, and one-click image selection.
          </p>
        </div>

        {isLoading ? (
          <div className="state-card">Loading fresh images...</div>
        ) : error ? (
          <div className="state-card state-card--error">{error}</div>
        ) : (
          <ImageCarousel images={images} />
        )}
      </section>
    </main>
  )
}

export default App
