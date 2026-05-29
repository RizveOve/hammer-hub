import { useState, useCallback, useId, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  Bot,
  Cpu,
  Share2,
  FileText,
  MousePointer,
  Hand,
  Square,
  Pentagon,
  Ruler,
  ZoomIn,
  ZoomOut,
  Tag,
  Camera,
  Settings,
  Maximize2,
  CheckSquare,
  X,
  ChevronDown,
  Trash2,
  Download,
} from 'lucide-react'
import { defectColors, type Annotation, type FacadeSide } from '@/data/mockData'
import { useProjects } from '@/contexts/ProjectsContext'
import ProjectSidebar from '@/components/ProjectSidebar'
import { SeverityBadge } from '@/components/StatusBadge'
import { ToastContainer, type ToastMessage } from '@/components/Toast'
import Modal from '@/components/Modal'

// ─── Dropdown filter chip ──────────────────────────────────────────────────────
function FilterChip({
  label,
  active,
  options,
  onSelect,
  onClear,
  openKey,
  openDropdown,
  setOpenDropdown,
}: {
  label: string
  active?: boolean
  options: { label: string; value: string }[]
  onSelect: (value: string) => void
  onClear?: () => void
  openKey: string
  openDropdown: string | null
  setOpenDropdown: (k: string | null) => void
}) {
  const isOpen = openDropdown === openKey
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen, setOpenDropdown])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpenDropdown(isOpen ? null : openKey)}
        className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
          active
            ? 'border-teal-400/60 bg-teal-400/10 text-teal-300'
            : 'text-white/60 border-white/10 hover:bg-white/5 hover:text-white/80'
        }`}
      >
        {label}
        {active && onClear && (
          <span
            className="ml-0.5 hover:text-white"
            onClick={(e) => { e.stopPropagation(); onClear() }}
          >
            <X size={9} />
          </span>
        )}
        {!active && <ChevronDown size={9} className={isOpen ? 'rotate-180' : ''} />}
      </button>

      {isOpen && (
        <div
          className="absolute top-full left-0 mt-1 z-50 rounded-lg shadow-xl overflow-hidden min-w-36"
          style={{ backgroundColor: '#1a3a4a', border: '1px solid #254d62' }}
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { onSelect(opt.value); setOpenDropdown(null) }}
              className="w-full text-left px-3 py-2 text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────
type ActiveFilter = 'all' | 'annotated'

const ALT_RANGES: { label: string; value: string; min: number; max: number }[] = [
  { label: 'All Altitudes', value: 'all', min: 0, max: 9999 },
  { label: '0 – 40 m', value: '0-40', min: 0, max: 40 },
  { label: '40 – 70 m', value: '40-70', min: 40, max: 70 },
  { label: '70 m +', value: '70+', min: 70, max: 9999 },
]

const CONFIDENCE_OPTS = [
  { label: 'Any Confidence', value: '0' },
  { label: '70 %+', value: '70' },
  { label: '80 %+', value: '80' },
  { label: '90 %+', value: '90' },
]

const FACADE_OPTS: { label: string; value: string }[] = [
  { label: 'All Sides', value: 'all' },
  { label: 'North', value: 'North' },
  { label: 'South', value: 'South' },
  { label: 'East', value: 'East' },
  { label: 'West', value: 'West' },
  { label: 'Roof', value: 'Roof' },
]

export default function InspectionViewer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { findProject } = useProjects()
  const project = findProject(id!)
  const baseId = useId()

  // ── viewer state ────────────────────────────────────────────────────────────
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [selectedAnnotation, setSelectedAnnotation] = useState<Annotation | null>(null)
  const [activeTool, setActiveTool] = useState<string>('select')
  const [zoom, setZoom] = useState(1)
  const [checkedImages, setCheckedImages] = useState<Set<string>>(new Set())

  // ── filter state ────────────────────────────────────────────────────────────
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all')
  const [filterFacade, setFilterFacade] = useState<string>('all')
  const [filterAltRange, setFilterAltRange] = useState<string>('all')
  const [filterMinConfidence, setFilterMinConfidence] = useState<number>(0)
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)

  // ── modal / toast state ────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [showAiModal, setShowAiModal] = useState(false)
  const [showProcessModal, setShowProcessModal] = useState(false)
  const [aiProgress, setAiProgress] = useState(0)
  const [processProgress, setProcessProgress] = useState(0)
  const [aiDone, setAiDone] = useState(false)
  const [processDone, setProcessDone] = useState(false)

  if (!project) return <div className="p-10 text-gray-500">Project not found.</div>

  // ── derived: unique tags from all annotations ─────────────────────────────
  const allTags = Array.from(new Set(project.annotations.flatMap((a) => a.tags)))
  const tagOpts = [
    { label: 'All Tags', value: 'all' },
    ...allTags.map((t) => ({ label: t, value: t })),
  ]

  // ── filtered images ───────────────────────────────────────────────────────
  const altRange = ALT_RANGES.find((r) => r.value === filterAltRange) ?? ALT_RANGES[0]

  const filteredImages = project.images.filter((img) => {
    if (activeFilter === 'annotated' && img.annotationIds.length === 0) return false

    if (filterFacade !== 'all' && img.facadeSide !== (filterFacade as FacadeSide)) return false

    if (filterAltRange !== 'all') {
      if (img.altitude < altRange.min || img.altitude > altRange.max) return false
    }

    if (filterMinConfidence > 0) {
      const imgAnns = project.annotations.filter((a) => a.imageId === img.id)
      if (!imgAnns.some((a) => a.confidence >= filterMinConfidence)) return false
    }

    if (tagFilter && tagFilter !== 'all') {
      const hasTag = project.annotations.some(
        (a) => a.imageId === img.id && a.tags.some((t) => t.includes(tagFilter))
      )
      if (!hasTag) return false
    }

    return true
  })

  const safeIdx = Math.min(selectedImageIdx, Math.max(0, filteredImages.length - 1))
  const currentImage = filteredImages[safeIdx] ?? project.images[0]
  const currentAnnotations = project.annotations.filter((a) => a.imageId === currentImage?.id)

  const totalAnnotated = project.images.filter((i) => i.annotationIds.length > 0).length
  const totalAnnotations = project.annotations.length

  const hasActiveFilters =
    activeFilter !== 'all' ||
    filterFacade !== 'all' ||
    filterAltRange !== 'all' ||
    filterMinConfidence > 0 ||
    !!tagFilter

  // ── helpers ───────────────────────────────────────────────────────────────
  function clearAllFilters() {
    setActiveFilter('all')
    setFilterFacade('all')
    setFilterAltRange('all')
    setFilterMinConfidence(0)
    setTagFilter(null)
    setSelectedImageIdx(0)
  }

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [...prev, { id: `${baseId}-${Date.now()}`, message, type }])
  }

  function dismissToast(tid: string) {
    setToasts((prev) => prev.filter((t) => t.id !== tid))
  }

  function startAiProcessing() {
    setAiProgress(0); setAiDone(false); setShowAiModal(true)
    const iv = setInterval(() => {
      setAiProgress((p) => { if (p >= 100) { clearInterval(iv); setAiDone(true); return 100 } return p + 4 })
    }, 80)
  }

  function startProcessing() {
    setProcessProgress(0); setProcessDone(false); setShowProcessModal(true)
    const iv = setInterval(() => {
      setProcessProgress((p) => { if (p >= 100) { clearInterval(iv); setProcessDone(true); return 100 } return p + 2 })
    }, 100)
  }

  function toggleCheck(imgId: string, e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation()
    setCheckedImages((prev) => { const s = new Set(prev); s.has(imgId) ? s.delete(imgId) : s.add(imgId); return s })
  }

  function selectAllFiltered() {
    setCheckedImages(new Set(filteredImages.map((i) => i.id)))
  }

  function clearChecked() { setCheckedImages(new Set()) }

  const handleAnnotationClick = useCallback((ann: Annotation, e: React.MouseEvent) => {
    e.stopPropagation(); setSelectedAnnotation(ann)
  }, [])

  const tools = [
    { id: 'select', icon: MousePointer, label: 'Select' },
    { id: 'pan', icon: Hand, label: 'Pan' },
    { id: 'box', icon: Square, label: 'Draw Box' },
    { id: 'polygon', icon: Pentagon, label: 'Draw Polygon' },
    { id: 'measure', icon: Ruler, label: 'Measure' },
    { id: 'zoom-tool', icon: ZoomIn, label: 'Zoom' },
    { id: 'tag', icon: Tag, label: 'Tag' },
    { id: 'camera', icon: Camera, label: 'Camera' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ]

  // cursor driven by active tool
  const toolCursor: Record<string, string> = {
    select: 'default', pan: 'grab', box: 'crosshair',
    polygon: 'crosshair', measure: 'crosshair', 'zoom-tool': 'zoom-in',
    tag: 'cell', camera: 'default', settings: 'default',
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      {/* TOP BAR */}
      <div
        className="flex items-center justify-between px-4 h-12 shrink-0 border-b"
        style={{ backgroundColor: '#1a3a4a', borderColor: '#254d62' }}
      >
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm transition-colors"
        >
          <ChevronLeft size={16} />
          Back to All Projects
        </button>

        <h1 className="text-sm font-semibold text-white absolute left-1/2 -translate-x-1/2 truncate max-w-xs">
          {project.name}
        </h1>

        <div className="flex items-center gap-2">
          <button
            onClick={startAiProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#7c3aed' }}
          >
            <Bot size={14} /> AI
          </button>
          <button
            onClick={startProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#254d62' }}
          >
            <Cpu size={14} /> Process Images
          </button>
          <button
            onClick={() => navigate(`/project/${id}/share`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white/80 border border-white/20 hover:bg-white/10 transition-colors"
          >
            <Share2 size={13} /> Share
          </button>
          <button
            onClick={() => navigate(`/project/${id}/report`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white/80 border border-white/20 hover:bg-white/10 transition-colors"
          >
            <FileText size={13} /> Report
          </button>
        </div>
      </div>

      {/* MAIN BODY */}
      <div className="flex flex-1 overflow-hidden">
        <ProjectSidebar projectId={id!} />

        <div className="flex flex-col flex-1 overflow-hidden relative">
          {/* IMAGE VIEWER */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden"
            style={{
              backgroundColor: '#111920',
              minHeight: '60%',
              cursor: toolCursor[activeTool] ?? 'default',
            }}
            onClick={() => setSelectedAnnotation(null)}
          >
            {currentImage && (
              <>
                <img
                  src={currentImage.url}
                  alt={currentImage.filename}
                  className="max-h-full max-w-full object-contain transition-transform duration-150"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  draggable={false}
                />

                {/* SVG annotation overlay */}
                <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: 'none' }}>
                  {currentAnnotations.map((ann) => {
                    const color = defectColors[ann.type]
                    const isSelected = selectedAnnotation?.id === ann.id
                    return (
                      <g
                        key={ann.id}
                        style={{ pointerEvents: 'all', cursor: 'pointer' }}
                        onClick={(e) => handleAnnotationClick(ann, e)}
                      >
                        <rect
                          x={`${ann.bbox.x}%`} y={`${ann.bbox.y}%`}
                          width={`${ann.bbox.w}%`} height={`${ann.bbox.h}%`}
                          fill={color} fillOpacity={isSelected ? 0.35 : 0.15}
                          stroke={color} strokeWidth={isSelected ? 2.5 : 1.5} rx={2}
                        />
                        <foreignObject
                          x={`${ann.bbox.x}%`} y={`${ann.bbox.y - 5}%`}
                          width="160" height="22" style={{ overflow: 'visible' }}
                        >
                          <div style={{
                            backgroundColor: color, color: 'white',
                            fontSize: 10, fontWeight: 600,
                            padding: '2px 6px', borderRadius: 3,
                            whiteSpace: 'nowrap', display: 'inline-block',
                          }}>
                            {ann.type} {ann.confidence}%
                          </div>
                        </foreignObject>
                      </g>
                    )
                  })}
                </svg>
              </>
            )}

            {/* Annotation toolbar */}
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5 px-2 py-1.5 rounded-lg shadow-lg"
              style={{ backgroundColor: '#1a3a4a', border: '1px solid #254d62' }}
            >
              {tools.map(({ id: toolId, icon: Icon, label }) => (
                <button
                  key={toolId}
                  title={label}
                  onClick={() => setActiveTool(toolId)}
                  className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
                    activeTool === toolId ? 'text-white' : 'text-white/50 hover:text-white/80 hover:bg-white/10'
                  }`}
                  style={activeTool === toolId ? { backgroundColor: '#2aa8a0' } : {}}
                >
                  <Icon size={13} />
                </button>
              ))}
            </div>

            {/* Top-right controls */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                onClick={() => navigate(`/project/${id}`)}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold text-white border transition-colors hover:opacity-80"
                style={{ backgroundColor: '#2aa8a0', borderColor: '#2aa8a0' }}
                title="Switch to 3D Model View"
              >
                3D
              </button>
              <button
                onClick={() => setZoom((z) => Math.min(4, parseFloat((z + 0.25).toFixed(2))))}
                title="Zoom In"
                className="w-7 h-7 flex items-center justify-center rounded text-white/60 hover:text-white transition-colors"
                style={{ backgroundColor: '#1a3a4a' }}
              >
                <ZoomIn size={13} />
              </button>
              <button
                onClick={() => setZoom((z) => Math.max(0.25, parseFloat((z - 0.25).toFixed(2))))}
                title="Zoom Out"
                className="w-7 h-7 flex items-center justify-center rounded text-white/60 hover:text-white transition-colors"
                style={{ backgroundColor: '#1a3a4a' }}
              >
                <ZoomOut size={13} />
              </button>
              <button
                onClick={() => setZoom(1)}
                title="Reset Zoom"
                className="w-7 h-7 flex items-center justify-center rounded text-white/60 hover:text-white transition-colors text-[10px] font-bold"
                style={{ backgroundColor: '#1a3a4a' }}
              >
                {zoom !== 1 ? `${zoom}×` : <Maximize2 size={13} />}
              </button>
            </div>

            {/* Status bar */}
            <div
              className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 py-1 text-xs"
              style={{ backgroundColor: 'rgba(15,31,43,0.9)', color: '#8aa0b0' }}
            >
              <span>{currentImage?.filename} — Zoom: {zoom}× — Tool: {activeTool}</span>
              <span>
                {filteredImages.length} shown · {totalAnnotated} annotated · {totalAnnotations} annotations
              </span>
            </div>
          </div>

          {/* FILTER BAR */}
          <div
            className="flex items-center justify-between px-3 py-2 border-t border-b gap-2 shrink-0 flex-wrap"
            style={{ backgroundColor: '#162633', borderColor: '#1a3a4a' }}
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Select All / Clear */}
              <button
                onClick={hasActiveFilters ? clearAllFilters : selectAllFiltered}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                  hasActiveFilters
                    ? 'border-orange-400/50 text-orange-300 bg-orange-400/10 hover:bg-orange-400/20'
                    : 'text-white/60 border-white/10 hover:bg-white/5'
                }`}
              >
                {hasActiveFilters ? <><X size={10} /> Clear Filters</> : <><CheckSquare size={11} /> Select All</>}
              </button>

              {/* Annotated toggle */}
              <button
                onClick={() => {
                  setActiveFilter(activeFilter === 'annotated' ? 'all' : 'annotated')
                  setSelectedImageIdx(0)
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                  activeFilter === 'annotated'
                    ? 'border-teal-400/50 bg-teal-400/10 text-teal-300'
                    : 'text-white/60 border-white/10 hover:bg-white/5'
                }`}
              >
                📌 Annotated
              </button>

              {/* Image Type / Facade */}
              <FilterChip
                label={filterFacade !== 'all' ? `Side: ${filterFacade}` : '🖼 Image Type'}
                active={filterFacade !== 'all'}
                options={FACADE_OPTS}
                onSelect={(v) => { setFilterFacade(v); setSelectedImageIdx(0) }}
                onClear={() => { setFilterFacade('all'); setSelectedImageIdx(0) }}
                openKey="facade"
                openDropdown={openDropdown}
                setOpenDropdown={setOpenDropdown}
              />

              {/* AI Confidence */}
              <FilterChip
                label={filterMinConfidence > 0 ? `AI ≥ ${filterMinConfidence}%` : '🤖 AI Confidence'}
                active={filterMinConfidence > 0}
                options={CONFIDENCE_OPTS}
                onSelect={(v) => { setFilterMinConfidence(Number(v)); setSelectedImageIdx(0) }}
                onClear={() => { setFilterMinConfidence(0); setSelectedImageIdx(0) }}
                openKey="confidence"
                openDropdown={openDropdown}
                setOpenDropdown={setOpenDropdown}
              />

              {/* Altitude */}
              <FilterChip
                label={filterAltRange !== 'all' ? `Alt: ${altRange.label}` : '📏 Altitude'}
                active={filterAltRange !== 'all'}
                options={ALT_RANGES.map((r) => ({ label: r.label, value: r.value }))}
                onSelect={(v) => { setFilterAltRange(v); setSelectedImageIdx(0) }}
                onClear={() => { setFilterAltRange('all'); setSelectedImageIdx(0) }}
                openKey="altitude"
                openDropdown={openDropdown}
                setOpenDropdown={setOpenDropdown}
              />

              {/* Tag */}
              <FilterChip
                label={tagFilter ? `🏷 ${tagFilter}` : '🏷 Tag'}
                active={!!tagFilter}
                options={tagOpts}
                onSelect={(v) => { setTagFilter(v === 'all' ? null : v); setSelectedImageIdx(0) }}
                onClear={() => { setTagFilter(null); setSelectedImageIdx(0) }}
                openKey="tag"
                openDropdown={openDropdown}
                setOpenDropdown={setOpenDropdown}
              />
            </div>

            <div className="text-xs shrink-0">
              <span
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium"
                style={{ backgroundColor: '#1a3a4a', color: '#2aa8a0' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                {project.status} · {filteredImages.length} images shown
              </span>
            </div>
          </div>

          {/* BULK ACTION BAR — appears when images are checked */}
          {checkedImages.size > 0 && (
            <div
              className="flex items-center justify-between px-4 py-2 shrink-0 border-b fade-in"
              style={{ backgroundColor: '#1a3a4a', borderColor: '#254d62' }}
            >
              <span className="text-xs text-white font-semibold">
                {checkedImages.size} image{checkedImages.size !== 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => addToast(`Exported ${checkedImages.size} images`, 'success')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-white/80 border border-white/20 hover:bg-white/10 transition-colors"
                >
                  <Download size={12} /> Export
                </button>
                <button
                  onClick={() => {
                    addToast(`${checkedImages.size} images deleted`, 'info')
                    clearChecked()
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-red-400 border border-red-400/30 hover:bg-red-400/10 transition-colors"
                >
                  <Trash2 size={12} /> Delete
                </button>
                <button
                  onClick={clearChecked}
                  className="text-white/40 hover:text-white transition-colors ml-1"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* THUMBNAIL STRIP */}
          <div
            className="shrink-0 overflow-x-auto thumbnail-strip"
            style={{ backgroundColor: '#0f1f2b', maxHeight: '180px' }}
          >
            {filteredImages.length === 0 ? (
              <div className="flex items-center justify-center h-20 text-xs text-white/30">
                No images match the current filters
              </div>
            ) : (
              <div className="flex flex-wrap gap-1 p-2" style={{ minWidth: 'max-content' }}>
                {filteredImages.map((img, idx) => {
                  const isSelected = img.id === currentImage?.id
                  const hasAnnotations = img.annotationIds.length > 0
                  const isChecked = checkedImages.has(img.id)

                  return (
                    <div
                      key={img.id}
                      className="relative shrink-0 cursor-pointer rounded overflow-hidden transition-all"
                      style={{
                        width: 80, height: 60,
                        border: isSelected ? '2px solid #2aa8a0' : '2px solid transparent',
                      }}
                      onClick={() => { setSelectedImageIdx(idx); setSelectedAnnotation(null) }}
                    >
                      <img
                        src={img.url}
                        alt={img.filename}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {hasAnnotations && (
                        <div className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-orange-400 border border-white/50" />
                      )}
                      <div
                        className={`absolute top-1 left-1 w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                          isChecked ? 'border-teal-400 bg-teal-400' : 'border-white/50 bg-black/30'
                        }`}
                        onClick={(e) => toggleCheck(img.id, e)}
                      >
                        {isChecked && <span className="text-white text-[8px] font-bold">✓</span>}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL — Annotation Detail */}
        {selectedAnnotation && (
          <div
            className="w-72 shrink-0 flex flex-col border-l slide-in-right overflow-y-auto"
            style={{ backgroundColor: '#162633', borderColor: '#1a3a4a' }}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#1a3a4a' }}>
              <h3 className="text-sm font-semibold text-white">Annotation Detail</h3>
              <button onClick={() => setSelectedAnnotation(null)} className="text-white/40 hover:text-white transition-colors">
                <X size={14} />
              </button>
            </div>

            <div className="mx-4 mt-4 rounded overflow-hidden" style={{ height: 120, backgroundColor: '#0f1f2b' }}>
              <img
                src={currentImage?.url} alt="Defect crop"
                className="w-full h-full object-cover"
                style={{
                  objectPosition: `${selectedAnnotation.bbox.x + selectedAnnotation.bbox.w / 2}% ${selectedAnnotation.bbox.y + selectedAnnotation.bbox.h / 2}%`,
                  transform: 'scale(2)',
                }}
              />
            </div>

            <div className="px-4 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: defectColors[selectedAnnotation.type] }}>
                  {selectedAnnotation.type}
                </span>
                <SeverityBadge severity={selectedAnnotation.severity} />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Confidence', value: `${selectedAnnotation.confidence}%` },
                  { label: 'Area', value: `${selectedAnnotation.area} m²` },
                  { label: 'Floor', value: `F${selectedAnnotation.floor}` },
                  { label: 'Facade', value: selectedAnnotation.facadeSide },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded p-2" style={{ backgroundColor: '#1a3a4a' }}>
                    <div className="text-[10px] text-white/40 uppercase tracking-wide mb-0.5">{label}</div>
                    <div className="text-sm font-semibold text-white">{value}</div>
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs text-white/50 uppercase tracking-wide block mb-1">Notes</label>
                <textarea
                  defaultValue={selectedAnnotation.notes}
                  rows={3}
                  className="w-full px-3 py-2 text-xs text-white/80 rounded resize-none focus:outline-none"
                  style={{ backgroundColor: '#1a3a4a', border: '1px solid #254d62' }}
                  onFocus={(e) => (e.target.style.borderColor = '#2aa8a0')}
                  onBlur={(e) => (e.target.style.borderColor = '#254d62')}
                />
              </div>

              <div>
                <label className="text-xs text-white/50 uppercase tracking-wide block mb-1">Tags</label>
                <div className="flex flex-wrap gap-1">
                  {selectedAnnotation.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full text-xs text-white cursor-pointer hover:opacity-80"
                      style={{ backgroundColor: '#2aa8a0' }}
                      onClick={() => { setTagFilter(tag); setSelectedAnnotation(null) }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => navigate(`/project/${id}/annotations`)}
                  className="flex-1 py-2 rounded text-xs font-semibold text-white/70 border border-white/20 hover:bg-white/10 transition-colors"
                >
                  View in Table
                </button>
                <button
                  onClick={() => { setSelectedAnnotation(null); addToast('Annotation deleted', 'info') }}
                  className="flex-1 py-2 rounded text-xs font-semibold text-red-400 border border-red-400/30 hover:bg-red-400/10 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI Modal */}
      <Modal open={showAiModal} onClose={() => { if (aiDone) setShowAiModal(false) }} title="AI Defect Detection">
        <div className="space-y-4">
          {!aiDone ? (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: '#7c3aed20' }}>
                  <Bot size={20} style={{ color: '#7c3aed' }} className="animate-pulse" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">AI Processing...</p>
                  <p className="text-xs text-gray-500">Analyzing {project.imageCount.toLocaleString()} images with YOLOv8</p>
                </div>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-200" style={{ width: `${aiProgress}%`, backgroundColor: '#7c3aed' }} />
              </div>
              <p className="text-xs text-center text-gray-500">{aiProgress}% complete</p>
            </>
          ) : (
            <>
              <div className="text-center py-2">
                <div className="text-3xl mb-3">✅</div>
                <h3 className="font-semibold text-gray-900 mb-1">AI Analysis Complete</h3>
                <p className="text-sm text-gray-600">7 new defects found across 4 images</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[{ label: 'Water Staining', count: 3, color: '#f97316' }, { label: 'Cracks', count: 2, color: '#ef4444' }, { label: 'Spalls', count: 2, color: '#dc2626' }].map(({ label, count, color }) => (
                  <div key={label} className="text-center p-2 bg-gray-50 rounded-lg">
                    <div className="text-xl font-bold" style={{ color }}>{count}</div>
                    <div className="text-xs text-gray-500">{label}</div>
                  </div>
                ))}
              </div>
              <button onClick={() => setShowAiModal(false)} className="w-full py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: '#7c3aed' }}>
                View Results
              </button>
            </>
          )}
        </div>
      </Modal>

      {/* Process Modal */}
      <Modal open={showProcessModal} onClose={() => { if (processDone) setShowProcessModal(false) }} title="Processing Images">
        <div className="space-y-4">
          {!processDone ? (
            <>
              <div className="space-y-3">
                {[
                  { label: 'Importing images', done: processProgress > 20 },
                  { label: 'Running alignment', done: processProgress > 45 },
                  { label: 'Generating point cloud', done: processProgress > 70 },
                  { label: 'Building 3D model', done: processProgress > 90 },
                ].map(({ label, done }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${done ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                      {done ? '✓' : '○'}
                    </div>
                    <span className={`text-sm ${done ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
                  </div>
                ))}
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-200" style={{ width: `${processProgress}%`, backgroundColor: '#2aa8a0' }} />
              </div>
              <p className="text-xs text-center text-gray-500">Processing {project.imageCount.toLocaleString()} images... {processProgress}%</p>
            </>
          ) : (
            <>
              <div className="text-center py-2">
                <div className="text-3xl mb-3">🎉</div>
                <h3 className="font-semibold text-gray-900 mb-1">Processing Complete!</h3>
                <p className="text-sm text-gray-600">3D model generated successfully</p>
              </div>
              <button onClick={() => { setShowProcessModal(false); navigate(`/project/${id}`) }} className="w-full py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: '#2aa8a0' }}>
                View 3D Model
              </button>
            </>
          )}
        </div>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
