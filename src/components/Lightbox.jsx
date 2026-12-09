import { useEffect } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

export default function Lightbox({ images, index, onIndexChange, onClose }) {
  useEffect(() => {
    if (index < 0) return

    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') onIndexChange((index - 1 + images.length) % images.length)
      if (event.key === 'ArrowRight') onIndexChange((index + 1) % images.length)
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKey)
    }
  }, [index, images.length, onClose, onIndexChange])

  if (index < 0) return null
  const item = images[index]

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image preview" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <button className="lightbox-close" type="button" aria-label="Close preview" onClick={onClose}><X size={22} /></button>
      <button className="lightbox-nav lightbox-prev" type="button" aria-label="Previous image" onClick={() => onIndexChange((index - 1 + images.length) % images.length)}><ChevronLeft size={28} /></button>
      <figure className="lightbox-figure">
        <img src={item.image} alt={item.name} />
        <figcaption>{item.name}<span>{item.category}</span></figcaption>
      </figure>
      <button className="lightbox-nav lightbox-next" type="button" aria-label="Next image" onClick={() => onIndexChange((index + 1) % images.length)}><ChevronRight size={28} /></button>
    </div>
  )
}
