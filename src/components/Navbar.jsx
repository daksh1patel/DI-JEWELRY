import { useState } from 'react'
import { Menu, X } from 'lucide-react'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const links = [
    ['Home', 'home'],
    ['About Us', 'about'],
    ['Collections', 'collections'],
    ['Gallery', 'gallery'],
    ['Contact', 'contact'],
  ]

  return (
    <header className="navbar">
      <a className="brand" href="#home" aria-label="Disha Imitation and DI JEWELRY home">
        <img src="/images/logos/disha-logo.jpeg" alt="" />
        <span><strong>DISHA</strong><small>IMITATION</small></span>
      </a>
      <button className="menu-button" type="button" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        {links.map(([label, id]) => (
          <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>
        ))}
      </nav>
    </header>
  )
}
