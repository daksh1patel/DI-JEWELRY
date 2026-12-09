import { Plus } from 'lucide-react'

export default function ProductGrid({ products, onPreview }) {
  if (!products.length) {
    return <div className="empty-state">No jewellery photographs are available in this collection.</div>
  }

  return (
    <div className="product-grid">
      {products.map((product, index) => (
        <article className="product-card" key={product.id}>
          <button type="button" className="product-image-button" onClick={() => onPreview(index)} aria-label={`Preview ${product.name}`}>
            <img src={product.image} alt={product.name} loading="lazy" />
            <span className="preview-icon"><Plus size={18} /></span>
          </button>
          <div className="product-meta">
            <h3>{product.name}</h3>
            <p>{product.category}</p>
            {product.description && <p className="product-description">{product.description}</p>}
          </div>
        </article>
      ))}
    </div>
  )
}
