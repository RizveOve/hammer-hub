import { useState, useId, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Download, Search, Filter, ChevronDown, ChevronUp, Trash2, Eye, Box } from 'lucide-react'
import { defectColors, type DefectType, type Severity } from '@/data/mockData'
import { useProjects } from '@/contexts/ProjectsContext'
import ProjectSidebar from '@/components/ProjectSidebar'
import { SeverityBadge } from '@/components/StatusBadge'
import { ToastContainer, type ToastMessage } from '@/components/Toast'

// ── 3D annotation shape (mirrors Model3DViewer) ────────────────────────────────
interface ThreeDAnnotation {
  id: string
  position: { x: number; y: number; z: number }
  type: DefectType
  severity: Severity
  notes: string
  date: string
}

function ann3DKey(projectId: string) { return `hh-3d-ann-${projectId}` }

// ── Unified row type ──────────────────────────────────────────────────────────
type UnifiedRow =
  | { kind: '2d'; id: string; type: DefectType; severity: Severity; confidence: number; area: number; notes: string; date: string; imageId: string; floor: number; facadeSide: string }
  | { kind: '3d'; id: string; type: DefectType; severity: Severity; notes: string; date: string; position: { x: number; y: number; z: number } }

// ── Constants ─────────────────────────────────────────────────────────────────
const DEFECT_TYPES: DefectType[] = ['Water Staining', 'Spall', 'Crack', 'Efflorescence', 'Corrosion', 'Vegetation Growth']
const SEVERITIES: Severity[] = ['Low', 'Medium', 'High', 'Critical']
const SEVERITY_ORDER: Record<Severity, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 }
type SortCol = 'type' | 'confidence' | 'area' | 'altitude' | 'floor' | 'severity' | 'date' | null

export default function AnnotationsList() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { findProject } = useProjects()
  const project = findProject(id!)
  const baseId = useId()

  const [search, setSearch]               = useState('')
  const [filterType, setFilterType]       = useState<string>('all')
  const [filterSeverity, setFilterSeverity] = useState<string>('all')
  const [filterSource, setFilterSource]   = useState<'all' | '2d' | '3d'>('all')
  const [sortCol, setSortCol]             = useState<SortCol>('severity')
  const [sortDir, setSortDir]             = useState<'asc' | 'desc'>('desc')
  const [deleted2D, setDeleted2D]         = useState<Set<string>>(new Set())
  const [annotations3D, setAnnotations3D] = useState<ThreeDAnnotation[]>([])
  const [toasts, setToasts]              = useState<ToastMessage[]>([])

  // Load 3D annotations from localStorage
  useEffect(() => {
    if (!id) return
    try {
      const raw = localStorage.getItem(ann3DKey(id))
      if (raw) setAnnotations3D(JSON.parse(raw))
    } catch {}
  }, [id])

  if (!project) return <div className="p-10">Project not found.</div>

  const imageMap = new Map(project.images.map((img) => [img.id, img]))

  function addToast(msg: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [...prev, { id: `${baseId}-${Date.now()}`, message: msg, type }])
  }

  function delete2D(annId: string) {
    setDeleted2D((prev) => new Set([...prev, annId]))
    addToast('Annotation deleted', 'info')
  }

  function delete3D(annId: string) {
    const updated = annotations3D.filter((a) => a.id !== annId)
    setAnnotations3D(updated)
    if (id) localStorage.setItem(ann3DKey(id), JSON.stringify(updated))
    addToast('3D annotation deleted', 'info')
  }

  // ── Build unified rows ─────────────────────────────────────────────────────
  const rows2D: UnifiedRow[] = project.annotations
    .filter((a) => !deleted2D.has(a.id))
    .map((a) => ({
      kind: '2d',
      id: a.id, type: a.type, severity: a.severity,
      confidence: a.confidence, area: a.area,
      notes: a.notes, date: a.date,
      imageId: a.imageId, floor: a.floor, facadeSide: a.facadeSide,
    }))

  const rows3D: UnifiedRow[] = annotations3D.map((a) => ({
    kind: '3d',
    id: a.id, type: a.type, severity: a.severity,
    notes: a.notes, date: a.date, position: a.position,
  }))

  const allRows: UnifiedRow[] = [...rows2D, ...rows3D]
  const totalAnnotations = rows2D.length + rows3D.length

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filtered = allRows.filter((row) => {
    if (filterSource !== 'all' && row.kind !== filterSource) return false
    if (filterType !== 'all' && row.type !== filterType) return false
    if (filterSeverity !== 'all' && row.severity !== filterSeverity) return false
    if (search) {
      const q = search.toLowerCase()
      const inType = row.type.toLowerCase().includes(q)
      const inNotes = row.notes.toLowerCase().includes(q)
      if (!inType && !inNotes) return false
    }
    return true
  })

  // ── Sort ───────────────────────────────────────────────────────────────────
  const sorted = [...filtered].sort((a, b) => {
    if (!sortCol) return 0
    const dir = sortDir === 'asc' ? 1 : -1
    switch (sortCol) {
      case 'type':       return dir * a.type.localeCompare(b.type)
      case 'severity':   return dir * (SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
      case 'date':       return dir * a.date.localeCompare(b.date)
      case 'confidence': {
        const ca = a.kind === '2d' ? a.confidence : -1
        const cb = b.kind === '2d' ? b.confidence : -1
        return dir * (ca - cb)
      }
      case 'area': {
        const aa = a.kind === '2d' ? a.area : -1
        const ab = b.kind === '2d' ? b.area : -1
        return dir * (aa - ab)
      }
      case 'altitude': {
        const ia = a.kind === '2d' ? (imageMap.get(a.imageId)?.altitude ?? 0) : -1
        const ib = b.kind === '2d' ? (imageMap.get(b.imageId)?.altitude ?? 0) : -1
        return dir * (ia - ib)
      }
      case 'floor': {
        const fa = a.kind === '2d' ? a.floor : -1
        const fb = b.kind === '2d' ? b.floor : -1
        return dir * (fa - fb)
      }
      default: return 0
    }
  })

  function toggleSort(col: SortCol) {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortCol(col); setSortDir('desc') }
  }

  // ── Export CSV ─────────────────────────────────────────────────────────────
  function handleExport() {
    const header = 'ID,Source,Type,Confidence,Area (m²),Altitude,Floor,Facade,Severity,Date,Notes'
    const lines = sorted.map((row) => {
      if (row.kind === '2d') {
        const img = imageMap.get(row.imageId)
        return `${row.id},2D Image,${row.type},${row.confidence}%,${row.area},${img?.altitude ?? '—'}m,F${row.floor},${row.facadeSide},${row.severity},${row.date},"${row.notes}"`
      } else {
        const p = row.position
        return `${row.id},3D Model,${row.type},Manual,—,—,${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)},—,${row.severity},${row.date},"${row.notes}"`
      }
    })
    const csv = [header, ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${project.name}-annotations.csv`; a.click()
    addToast(`Exported ${sorted.length} annotations`, 'success')
  }

  function SortIcon({ col }: { col: SortCol }) {
    if (sortCol !== col) return <ChevronDown size={11} className="text-gray-300" />
    return sortDir === 'asc'
      ? <ChevronUp size={11} style={{ color: '#2aa8a0' }} />
      : <ChevronDown size={11} style={{ color: '#2aa8a0' }} />
  }

  const headers: { key: SortCol; label: string }[] = [
    { key: null,         label: 'Source' },
    { key: 'type',       label: 'Type' },
    { key: 'confidence', label: 'Confidence' },
    { key: 'area',       label: 'Area' },
    { key: 'altitude',   label: 'Altitude' },
    { key: 'floor',      label: 'Location' },
    { key: 'severity',   label: 'Severity' },
    { key: 'date',       label: 'Date' },
    { key: null,         label: 'Actions' },
  ]

  const hasFilters = search || filterType !== 'all' || filterSeverity !== 'all' || filterSource !== 'all'

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />

      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Annotations</h2>
            <p className="text-sm text-gray-500">
              <span className="mr-2">{sorted.length} of {totalAnnotations} shown</span>
              <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
                {rows2D.length} from images
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-gray-400 ml-2">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#2aa8a0' }} />
                {rows3D.length} from 3D model
              </span>
            </p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#2aa8a0' }}
          >
            <Download size={15} /> Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center gap-3 shrink-0 flex-wrap">
          {/* Search */}
          <div className="flex items-center gap-2 flex-1 min-w-48 max-w-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search type, notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <Filter size={14} className="text-gray-400" />

            {/* Source filter */}
            <select
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value as 'all' | '2d' | '3d')}
              className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-400"
            >
              <option value="all">All Sources</option>
              <option value="2d">2D Images</option>
              <option value="3d">3D Model</option>
            </select>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-400"
            >
              <option value="all">All Types</option>
              {DEFECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>

            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-400"
            >
              <option value="all">All Severities</option>
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {hasFilters && (
            <button
              onClick={() => { setSearch(''); setFilterType('all'); setFilterSeverity('all'); setFilterSource('all') }}
              className="text-xs text-gray-400 hover:text-gray-600 underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100 sticky top-0 z-10">
              <tr>
                {headers.map(({ key, label }) => (
                  <th
                    key={label}
                    className={`text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide select-none ${key ? 'cursor-pointer hover:text-gray-700' : ''}`}
                    onClick={() => key && toggleSort(key)}
                  >
                    <span className="flex items-center gap-1">
                      {label}
                      {key && <SortIcon col={key} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-50">
              {sorted.map((row) => {
                const color = defectColors[row.type] ?? '#6b7280'

                if (row.kind === '3d') {
                  const p = row.position
                  return (
                    <tr key={row.id} className="bg-white hover:bg-teal-50/30 transition-colors">
                      {/* Source */}
                      <td className="px-4 py-2.5">
                        <div
                          className="w-14 h-10 rounded flex items-center justify-center"
                          style={{ backgroundColor: '#e0f5f4', border: '1px dashed #2aa8a0' }}
                          title="Marked in 3D Model Viewer"
                        >
                          <Box size={16} style={{ color: '#2aa8a0' }} />
                        </div>
                      </td>
                      {/* Type */}
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                          <span className="text-sm font-medium text-gray-800">{row.type}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-teal-700 bg-teal-100">3D</span>
                        </div>
                      </td>
                      {/* Confidence */}
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-500">
                          Manual
                        </span>
                      </td>
                      {/* Area */}
                      <td className="px-4 py-2.5 text-sm text-gray-400">—</td>
                      {/* Altitude */}
                      <td className="px-4 py-2.5 text-sm text-gray-400">—</td>
                      {/* Location */}
                      <td className="px-4 py-2.5">
                        <span className="text-xs font-mono text-gray-500">
                          ({p.x.toFixed(1)}, {p.y.toFixed(1)}, {p.z.toFixed(1)})
                        </span>
                      </td>
                      {/* Severity */}
                      <td className="px-4 py-2.5"><SeverityBadge severity={row.severity} /></td>
                      {/* Date */}
                      <td className="px-4 py-2.5 text-sm text-gray-500">{row.date}</td>
                      {/* Actions */}
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => navigate(`/project/${id}`)}
                            className="p-1.5 rounded text-gray-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                            title="View in 3D Model"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            onClick={() => delete3D(row.id)}
                            className="p-1.5 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                }

                // ── 2D annotation row ────────────────────────────────────────
                const img = imageMap.get(row.imageId)
                return (
                  <tr key={row.id} className="bg-white hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="w-14 h-10 rounded overflow-hidden bg-gray-100">
                        {img && <img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" />}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-gray-800">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                        {row.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${row.confidence}%`, backgroundColor: color }} />
                        </div>
                        <span className="text-xs text-gray-600 font-medium">{row.confidence}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{row.area} m²</td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{img?.altitude ?? '—'}m</td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">F{row.floor} · {row.facadeSide}</td>
                    <td className="px-4 py-2.5"><SeverityBadge severity={row.severity} /></td>
                    <td className="px-4 py-2.5 text-sm text-gray-500">{row.date}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => navigate(`/project/${id}/images`)}
                          className="p-1.5 rounded text-gray-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                          title="Open in Image Viewer"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => delete2D(row.id)}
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

          {sorted.length === 0 && (
            <div className="py-16 text-center text-gray-400">
              {totalAnnotations === 0 ? (
                <>
                  <Box size={28} className="mx-auto mb-3 opacity-30" />
                  <p className="text-base font-medium">No annotations yet</p>
                  <p className="text-sm mt-1">
                    Mark defects in the{' '}
                    <button onClick={() => navigate(`/project/${id}/images`)} className="underline hover:text-teal-500">
                      Image Viewer
                    </button>
                    {' '}or{' '}
                    <button onClick={() => navigate(`/project/${id}`)} className="underline hover:text-teal-500">
                      3D Model
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base font-medium">No annotations match your filters</p>
                  <p className="text-sm mt-1">Try adjusting the search or filters above</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(tid) => setToasts((p) => p.filter((t) => t.id !== tid))} />
    </div>
  )
}
