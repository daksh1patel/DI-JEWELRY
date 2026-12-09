import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ArrowDown, MapPin, Phone, MessageCircle } from 'lucide-react'
import { FaFacebookF, FaInstagram, FaPhone, FaWhatsapp } from 'react-icons/fa6'
import Navbar from './components/Navbar'
import ProductGrid from './components/ProductGrid'
import Lightbox from './components/Lightbox'
import { categories, products } from './data/products'
import { listPublishedProducts, subscribeToPublishedProducts } from './lib/products'
import { isSupabaseConfigured } from './lib/supabase'
import './App.css'

const AdminApp = lazy(() => import('./admin/AdminApp'))

function PublicSite() {
  const [activeCategory, setActiveCategory] = useState('All Collections')
  const [lightboxIndex, setLightboxIndex] = useState(-1)
  const [catalogProducts, setCatalogProducts] = useState([])
  const [catalogError, setCatalogError] = useState('')
  const [lightboxImages, setLightboxImages] = useState(isSupabaseConfigured ? [] : products)

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let active = true
    let unsubscribe

    const refresh = async () => {
      try {
        const nextProducts = await listPublishedProducts()
        if (active) {
          setCatalogProducts(nextProducts)
          setCatalogError('')
        }
      } catch (error) {
        if (active) {
          setCatalogProducts([])
          setCatalogError(error.message)
        }
      }
    }

    refresh()
    subscribeToPublishedProducts(refresh).then((removeSubscription) => {
      if (active) unsubscribe = removeSubscription
      else removeSubscription()
    }).catch((error) => {
      if (active) setCatalogError(`Live catalogue updates are unavailable: ${error.message}`)
    })
    const refreshTimer = window.setInterval(refresh, 30000)

    return () => {
      active = false
      window.clearInterval(refreshTimer)
      unsubscribe?.()
    }
  }, [])

  const visibleProducts = useMemo(() => {
    const supabaseNames = new Set(catalogProducts.map((product) => product.name.trim().toLocaleLowerCase()))
    const bundledOnly = products.filter((product) => !supabaseNames.has(product.name.trim().toLocaleLowerCase()))
    return [...catalogProducts, ...bundledOnly]
  }, [catalogProducts])
  const filteredProducts = useMemo(() => activeCategory === 'All Collections'
    ? visibleProducts
    : visibleProducts.filter((product) => product.category === activeCategory), [activeCategory, visibleProducts])
  const editorialImages = visibleProducts.slice(0, 8)

  return (
    <>
      <Navbar />
      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <p className="eyebrow">Disha Imitation <span /> DI JEWELRY</p>
            <h1>Discover Elegance<br />in Every Design</h1>
            <p className="hero-subtitle">Explore Our Exclusive Imitation Jewellery Collection</p>
            <p className="hero-experience"><strong>20</strong><span>Years of Trust &amp; Elegance</span></p>
            <a className="hero-button" href="#collections">Explore Collection <ArrowDown size={17} /></a>
          </div>
          <div className="hero-monogram" aria-hidden="true"><span>DI</span><small>JEWELS</small></div>
          <div className="hero-brand-lockup">
            <img src="/images/logos/disha-logo.jpeg" alt="DI JEWELRY" />
            <div><strong>DISHA IMITATION</strong><span>DI JEWELRY</span></div>
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="section-index">01</div>
          <div className="about-heading"><p className="eyebrow dark">Our Story</p><h2>Two brands.<br />One exquisite vision.</h2></div>
          <div className="about-copy">
            <div className="brand-copy">
              <img src="/images/logos/disha-logo.jpeg" alt="Disha Imitation logo" />
              <div><h3>DISHA IMITATION</h3><p>Disha Imitation presents a distinctive collection of contemporary and traditional imitation jewellery, curated for everyday elegance and special occasions.</p></div>
            </div>
            <div className="brand-copy">
              <img src="/images/logos/di-logo.jpeg" alt="DI JEWELRY logo" />
              <div><h3>DI JEWELRY</h3><p>DI JEWELRY showcases carefully selected designs that bring refined detail, versatile style and graceful finishing to the art of accessorising.</p></div>
            </div>
          </div>
        </section>

        <section className="experience-section" aria-labelledby="experience-title">
          <div className="experience-years"><strong>20</strong><span>Years</span></div>
          <div className="experience-copy">
            <p className="eyebrow dark">A legacy of elegance</p>
            <h2 id="experience-title">20 Years of Trust &amp; Elegance</h2>
            <h3>Celebrating Two Decades of Beautiful Jewellery</h3>
            <p>For 20 years, we have been sharing our passion for beautiful imitation jewellery designs. Our journey is built on trust, quality, style and lasting customer relationships. Discover elegant designs with DISHA IMITATION &amp; DI JEWELRY.</p>
          </div>
        </section>

        <section className="collections-section" id="collections">
          <aside className="collection-sidebar">
            <p className="eyebrow gold">Collections</p>
            <h2>Explore the<br />Selection</h2>
            <div className="category-list" aria-label="Jewellery categories">
              {categories.map((category, index) => (
                <button type="button" key={category} className={activeCategory === category ? 'active' : ''} onClick={() => setActiveCategory(category)}>
                  <span>{String(index).padStart(2, '0')}</span>{category}
                </button>
              ))}
            </div>
          </aside>
          <div className="collection-main">
            <div className="collection-heading"><p>{activeCategory}</p><span>{String(filteredProducts.length).padStart(2, '0')} Designs</span></div>
            {catalogError && <p className="catalog-message catalog-message-error" role="status">The live collection is temporarily unavailable. Showing the bundled preview designs.</p>}
            <ProductGrid products={filteredProducts} onPreview={(index) => { setLightboxImages(filteredProducts); setLightboxIndex(index) }} />
          </div>
        </section>

        <section className="gallery-section" id="gallery">
          <header className="gallery-header">
            <div><p className="eyebrow dark">The Journal</p><h2>Details in Focus</h2></div>
            <p>An editorial view of form, detail and finish across the collection.</p>
          </header>
          {editorialImages.length ? (
            <div className="editorial-grid">
              {editorialImages.map((item, index) => (
                <button type="button" key={item.id} className={`editorial-item editorial-${index + 1}`} onClick={() => { setLightboxImages(editorialImages); setLightboxIndex(index) }} aria-label={`Preview ${item.name}`}>
                  <img src={item.image} alt={item.name} loading="lazy" /><span>{item.category}</span>
                </button>
              ))}
            </div>
          ) : <div className="empty-state light">Lifestyle and detail photographs can be added here when available.</div>}
        </section>

        <section className="social-section" aria-label="Social media">
          <div className="social-heading">
            <p className="eyebrow dark">Stay in touch</p>
            <h2>Follow Our Story</h2>
          </div>
          <div className="social-cards">
            <article className="social-card">
              <FaInstagram aria-hidden="true" />
              <h3>Follow Us on Instagram</h3>
              <p>Explore our latest jewellery designs and collections.</p>
              <a href="https://www.instagram.com/di_exclusive_jewelry/" target="_blank" rel="noreferrer">Follow on Instagram <span aria-hidden="true">↗</span></a>
            </article>
            <article className="social-card">
              <FaFacebookF aria-hidden="true" />
              <h3>Connect With Us on Facebook</h3>
              <p>Stay connected and discover our jewellery collections.</p>
              <a href="https://www.facebook.com/share/1Fm1CEPY4F/" target="_blank" rel="noreferrer">Visit Our Facebook <span aria-hidden="true">↗</span></a>
            </article>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-heading"><p className="eyebrow gold">Visit & Enquire</p><h2>Where elegance<br />meets you.</h2></div>
          <div className="contact-grid">
            <div className="contact-brand"><img src="/images/logos/disha-logo.jpeg" alt="Disha Imitation" /><h3>DISHA IMITATION</h3><p><MapPin size={18} />Shree Ranchhod Nagar Society No. 3,<br />Sant Kabir Main Road,<br />Rajkot - 360003.</p></div>
            <div className="contact-brand"><img src="/images/logos/di-logo.jpeg" alt="DI JEWELRY" /><h3>DI JEWELRY</h3><p><MapPin size={18} />2nd Floor, Shree Ram Imitation Market Building,<br />Shree Ranchhod Nagar Society No. 3,<br />Sant Kabir Main Road,<br />Rajkot - 360003.</p></div>
            <div className="contact-actions"><a href="tel:+917359391635"><Phone size={18} />+91 73593 91635</a><a href="https://wa.me/917359391635" target="_blank" rel="noreferrer"><MessageCircle size={18} />WhatsApp Us</a></div>
          </div>
        </section>

        <section className="location-section" aria-labelledby="location-title">
          <div className="location-copy">
            <p className="eyebrow dark">Rajkot, Gujarat</p>
            <h2 id="location-title">Find Us in Rajkot</h2>
            <p>Visit us and explore our beautiful imitation jewellery collections.</p>
            <address><MapPin size={19} />8R28+4H8, Rajkot, Gujarat, India</address>
            <a className="directions-link" href="https://www.google.com/maps/search/?api=1&query=8R28%2B4H8%20Rajkot%2C%20Gujarat" target="_blank" rel="noreferrer"><MapPin size={17} />Get Directions</a>
          </div>
          <div className="map-frame">
            <iframe title="Google Maps location: 8R28+4H8, Rajkot, Gujarat" src="https://www.google.com/maps?q=8R28%2B4H8%20Rajkot%2C%20Gujarat&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-brand"><img src="/images/logos/disha-logo.jpeg" alt="" /><span><strong>DISHA IMITATION</strong><strong>DI JEWELRY</strong></span></div>
        <p>Imitation Jewellery Showcase</p>
        <nav className="footer-links" aria-label="Social and contact links">
          <a href="https://www.instagram.com/di_exclusive_jewelry/" target="_blank" rel="noreferrer" aria-label="Instagram"><FaInstagram /></a>
          <a href="https://www.facebook.com/share/1Fm1CEPY4F/" target="_blank" rel="noreferrer" aria-label="Facebook"><FaFacebookF /></a>
          <a href="https://wa.me/917359391635" target="_blank" rel="noreferrer" aria-label="WhatsApp"><FaWhatsapp /></a>
          <a href="tel:+917359391635" aria-label="Call 7359391635"><FaPhone /></a>
          <a href="#home" className="back-to-top">Back to top</a>
        </nav>
      </footer>

      <Lightbox images={lightboxImages} index={lightboxIndex} onIndexChange={setLightboxIndex} onClose={() => setLightboxIndex(-1)} />
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicSite />} />
      <Route path="/admin/*" element={<Suspense fallback={<p className="catalog-message">Loading admin panel...</p>}><AdminApp /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
