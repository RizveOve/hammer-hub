import { Link, useLocation } from 'react-router-dom'
import {
  Box,
  Camera,
  ClipboardList,
  BarChart2,
  Map,
  Thermometer,
  FileText,
} from 'lucide-react'

interface Props {
  projectId: string
}

const navItems = [
  { icon: Box,           label: 'Overview (3D)',  path: '' },
  { icon: Camera,        label: 'Image Viewer',   path: '/images' },
  { icon: ClipboardList, label: 'Annotations',    path: '/annotations' },
  { icon: BarChart2,     label: 'Statistics',     path: '/statistics' },
  { icon: Map,           label: 'Map View',       path: '/map' },
  { icon: Thermometer,   label: 'Thermal',        path: '/thermal' },
  { icon: FileText,      label: 'Reports',        path: '/report' },
]

export default function ProjectSidebar({ projectId }: Props) {
  const location = useLocation()

  return (
    <div
      className="flex flex-col items-center py-3 gap-1 w-12 shrink-0"
      style={{ backgroundColor: '#0f1f2b', borderRight: '1px solid #1a3a4a' }}
    >
      {navItems.map(({ icon: Icon, label, path }) => {
        const to = `/project/${projectId}${path}`
        const isActive =
          path === ''
            ? location.pathname === `/project/${projectId}` ||
              location.pathname === `/project/${projectId}/model`
            : location.pathname.startsWith(to)

        return (
          <Link
            key={label}
            to={to}
            title={label}
            className={`w-9 h-9 flex items-center justify-center rounded transition-colors group relative ${
              isActive
                ? 'text-white'
                : 'text-white/40 hover:text-white/80 hover:bg-white/5'
            }`}
            style={isActive ? { backgroundColor: '#2aa8a0' } : {}}
          >
            <Icon size={16} />
            <span className="absolute left-full ml-2 px-2 py-1 rounded text-xs font-medium bg-gray-900 text-white whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
              {label}
            </span>
          </Link>
        )
      })}
    </div>
  )
}
