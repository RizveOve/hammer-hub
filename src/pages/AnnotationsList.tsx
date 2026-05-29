import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Search, Filter, ChevronDown, Trash2, Eye } from 'lucide-react'
import { projects, defectColors, type DefectType, type Severity } from '@/data/mockData'
import ProjectSidebar from '@/components/ProjectSidebar'
import { SeverityBadge } from '@/components/StatusBadge'
import { ToastContainer, type ToastMessage } from '@/components/Toast'
import { useId } from 'react'

const defectTypes: DefectType[] = [
  'Water Staining',
  'Spall',
  'Crack',
  'Efflorescence',
  'Corrosion',
  'Vegetation Growth',
]

const severities: Severity[] = ['Low', 'Medium', 'High', 'Critical']

export default function AnnotationsList() {
  const { id } = useParams<{ id: string }>()
  const project = projects.find((p) => p.id === id)
  const baseId = useId()

  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterSeverity, setFilterSeverity] = useState<string>('all')
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  if (!project) return <div className="p-10">Project not found.</div>

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [
      ...prev,
      { id: `${baseId}-${Date.now()}`, message, type },
    ])
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const filtered = project.annotations.filter((ann) => {
    if (search && !ann.type.toLowerCase().includes(search.toLowerCase()) && !ann.notes.toLowerCase().includes(search.toLowerCase())) return false
    if (filterType !== 'all' && ann.type !== filterType) return false
    if (filterSeverity !== 'all' && ann.severity !== filterSeverity) return false
    return true
  })

  const imageMap = new Map(project.images.map((img) => [img.id, img]))

  function handleExport() {
    const csv = [
      'ID,Type,Confidence,Area (m²),Altitude,Floor,Facade,Severity,Date',
      ...filtered.map((a) => {
        const img = imageMap.get(a.imageId)
        return `${a.id},${a.type},${a.confidence}%,${a.area},${img?.altitude ?? '-'}m,F${a.floor},${a.facadeSide},${a.severity},${a.date}`
      }),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.name}-annotations.csv`
    a.click()
    addToast('CSV exported successfully', 'success')
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />

      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
        {/* Sub-header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Annotations</h2>
            <p className="text-sm text-gray-500">
              {filtered.length} of {project.annotations.length} annotations
            </p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#2aa8a0' }}
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-1 max-w-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
            <Search size={14} className="text-gray-400" />
            <input
              type="text"
              placeholder="Search annotations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-gray-400" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-400"
            >
              <option value="all">All Types</option>
              {defectTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-400"
            >
              <option value="all">All Severities</option>
              {severities.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100 sticky top-0">
              <tr>
                {[
                  'Image',
                  'Type',
                  'Confidence',
                  'Area',
                  'Altitude',
                  'Floor / Facade',
                  'Severity',
                  'Date',
                  'Actions',
                ].map((col) => (
                  <th
                    key={col}
                    className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                  >
                    <span className="flex items-center gap-1">
                      {col}
                      {['Type', 'Confidence', 'Severity'].includes(col) && (
                        <ChevronDown size={11} />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((ann) => {
                const img = imageMap.get(ann.imageId)
                const color = defectColors[ann.type]
                return (
                  <tr key={ann.id} className="bg-white hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="w-14 h-10 rounded overflow-hidden bg-gray-100">
                        {img && (
                          <img
                            src={img.url}
                            alt=""
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-gray-800">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                        {ann.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${ann.confidence}%`, backgroundColor: color }}
                          />
                        </div>
                        <span className="text-xs text-gray-600 font-medium">{ann.confidence}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{ann.area} m²</td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{img?.altitude ?? '-'}m</td>
                    <td className="px-4 py-2.5">
                      <span className="text-sm text-gray-600">
                        F{ann.floor} · {ann.facadeSide}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <SeverityBadge severity={ann.severity} />
                    </td>
                    <td className="px-4 py-2.5 text-sm text-gray-500">{ann.date}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          className="p-1.5 rounded text-gray-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                          title="View in inspector"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => addToast(`Annotation ${ann.id} deleted`, 'info')}
                          className="p-1.5 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="py-16 text-center text-gray-400">
              <p className="text-base font-medium">No annotations match your filters</p>
              <p className="text-sm mt-1">Try adjusting the search or filters above</p>
            </div>
          )}
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
