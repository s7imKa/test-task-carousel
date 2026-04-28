import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react'
import './ImageCarousel.css'

export type CarouselImage = {
  id: string
  author: string
  url: string
}

type ImageCarouselProps = {
  images: CarouselImage[]
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

function ImageCarousel({ images }: ImageCarouselProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null)
  const resetFrameRef = useRef<number | null>(null)
  const [viewportWidth, setViewportWidth] = useState(0)
  const [visibleCount, setVisibleCount] = useState(1)
  const [activeIndex, setActiveIndex] = useState(() => images.length)
  const [isWrapping, setIsWrapping] = useState(false)
  const [selectedUrls, setSelectedUrls] = useState<string[]>([])

  useEffect(() => {
    const carousel = carouselRef.current

    if (!carousel) {
      return
    }

    const updateSize = () => {
      const width = carousel.clientWidth
      const nextVisibleCount = width < 640 ? 1 : clamp(Math.floor(width / 250), 2, 6)

      setViewportWidth(width)
      setVisibleCount(images.length > 0 ? Math.min(nextVisibleCount, images.length) : 1)
    }

    updateSize()

    const observer = new ResizeObserver(updateSize)
    observer.observe(carousel)

    return () => observer.disconnect()
  }, [images.length])

  useEffect(() => {
    if (resetFrameRef.current !== null) {
      cancelAnimationFrame(resetFrameRef.current)
    }

    if (images.length === 0) {
      setActiveIndex(0)
      return
    }

    setActiveIndex(images.length)
    setIsWrapping(false)

    return () => {
      if (resetFrameRef.current !== null) {
        cancelAnimationFrame(resetFrameRef.current)
      }
    }
  }, [images.length])

  const ringImages = useMemo(() => {
    if (images.length === 0) {
      return []
    }

    return [...images, ...images, ...images]
  }, [images])

  const slideWidth = visibleCount > 0 ? viewportWidth / visibleCount : 0
  const trackOffset = activeIndex * slideWidth * -1

  const toggleSelection = (url: string) => {
    setSelectedUrls((currentUrls) =>
      currentUrls.includes(url)
        ? currentUrls.filter((selectedUrl) => selectedUrl !== url)
        : [...currentUrls, url],
    )
  }

  const handleMove = (direction: 1 | -1) => {
    if (images.length === 0 || slideWidth === 0) {
      return
    }

    setActiveIndex((currentIndex) => currentIndex + direction)
  }

  const handleTransitionEnd = () => {
    if (images.length === 0) {
      return
    }

    let nextIndex = activeIndex

    if (activeIndex >= images.length * 2) {
      nextIndex = activeIndex - images.length
    } else if (activeIndex < images.length) {
      nextIndex = activeIndex + images.length
    }

    if (nextIndex === activeIndex) {
      return
    }

    setIsWrapping(true)
    setActiveIndex(nextIndex)

    resetFrameRef.current = requestAnimationFrame(() => {
      setIsWrapping(false)
      resetFrameRef.current = null
    })
  }

  const canMove = images.length > 0 && slideWidth > 0

  return (
    <section className="carousel-card">
      <div className="carousel-card__topbar">
        <div>
          <p className="carousel-card__label">Explore the strip</p>
          <h2 className="carousel-card__title">Pick a frame, then slide through the rest.</h2>
        </div>

        <div className="carousel-card__meta">
          <span>{images.length} images</span>
          <span>{visibleCount} visible</span>
        </div>
      </div>

      <div className="carousel" ref={carouselRef}>
        <div className="carousel__window">
          <div
            className={`carousel__track${isWrapping ? ' carousel__track--instant' : ''}`}
            onTransitionEnd={handleTransitionEnd}
            style={{ transform: `translateX(${trackOffset}px)` }}
          >
            {ringImages.map((image, index) => {
              const isSelected = selectedUrls.includes(image.url)

              return (
                <button
                  key={`${image.id}-${index}`}
                  className={`carousel__slide${isSelected ? ' carousel__slide--selected' : ''}`}
                  type="button"
                  onClick={() => toggleSelection(image.url)}
                  style={{ flexBasis: `${slideWidth}px` }}
                  aria-pressed={isSelected}
                  aria-label={`Select image by ${image.author}`}
                >
                  <span className="carousel__image-shell">
                    <img
                      src={image.url}
                      alt={`Shot by ${image.author}`}
                      className="carousel__image"
                      loading="lazy"
                      onError={(event: SyntheticEvent<HTMLImageElement>) => {
                        const img = event.currentTarget
                        img.onerror = null
                        img.src =
                          'data:image/svg+xml;utf8,' +
                          encodeURIComponent(
                            "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect width='100%' height='100%' fill='%23111b2e'/><text x='50%' y='50%' fill='%23f8fafc' font-size='20' font-family='Arial' dominant-baseline='middle' text-anchor='middle'>Image unavailable</text></svg>",
                          )
                      }}
                    />
                  </span>
                  <span className="carousel__badge">{isSelected ? 'Selected' : image.author}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="carousel__controls">
          <button type="button" className="carousel__button" onClick={() => handleMove(-1)} disabled={!canMove}>
            Prev
          </button>
          <button
            type="button"
            className="carousel__button carousel__button--primary"
            onClick={() => handleMove(1)}
            disabled={!canMove}
          >
            Next
          </button>
        </div>
      </div>

      <section className="selected-panel" aria-live="polite">
        <div className="selected-panel__head">
          <h3>Selected image URLs</h3>
          <p>{selectedUrls.length} selected</p>
        </div>

        {selectedUrls.length > 0 ? (
          <ul className="selected-list">
            {selectedUrls.map((url) => (
              <li key={url} className="selected-list__item">
                <span className="selected-list__dot" aria-hidden="true" />
                <a href={url} target="_blank" rel="noreferrer">
                  {url}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="selected-panel__empty">Choose one or more images to collect their URLs here.</p>
        )}
      </section>
    </section>
  )
}

export default ImageCarousel
