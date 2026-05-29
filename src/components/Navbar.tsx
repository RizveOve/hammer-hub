import { Link, useLocation } from 'react-router-dom'
import { Hammer, Bell, ChevronDown } from 'lucide-react'

export default function Navbar() {
  const location = useLocation()

  const navLinks = [
    { label: 'Projects', to: '/' },
    { label: 'Missions', to: '/missions' },
    { label: 'Settings', to: '/settings' },
  ]

  return (
    <nav
      style={{ backgroundColor: '#1a3a4a' }}
      className="flex items-center justify-between px-6 h-14 shadow-lg z-50 relative"
    >
      <div className="flex items-center gap-8">
        <Link to="/" className="flex items-center gap-2 text-white font-bold text-lg">
          <div
            className="w-8 h-8 rounded flex items-center justify-center"
            style={{ backgroundColor: '#2aa8a0' }}
          >
            <Hammer size={18} className="text-white" />
          </div>
          <span className="tracking-tight">Hammer Hub</span>
        </Link>

        <div className="flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                location.pathname === link.to || (link.to !== '/' && location.pathname.startsWith(link.to))
                  ? 'text-white bg-white/10'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="text-white/60 hover:text-white transition-colors">
          <Bell size={18} />
        </button>
        <button
          className="flex items-center gap-2 px-3 py-1.5 rounded text-sm font-semibold text-white transition-colors"
          style={{ backgroundColor: '#2aa8a0' }}
        >
          Upgrade
        </button>
        <button className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
            style={{ backgroundColor: '#254d62' }}
          >
            R
          </div>
          <ChevronDown size={14} className="text-white/50" />
        </button>
      </div>
    </nav>
  )
}
