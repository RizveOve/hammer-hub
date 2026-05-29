import { useState, useCallback, useId } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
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
} from 'lucide-react'
import { projects, defectColors, type Annotation } from '@/data/mockData'
import ProjectSidebar from '@/components/ProjectSidebar'
import { SeverityBadge } from '@/components/StatusBadge'
import { ToastContainer, type ToastMessage } from '@/components/Toast'
import Modal from '@/components/Modal'

type ActiveFilter = 'all' | 'annotated'

export default function InspectionViewer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const project = projects.find((p) => p.id === id)
  const baseId = useId()

  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [selectedAnnotation, setSelectedAnnotation] = useState<Annotation | null>(null)
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [showAiModal, setShowAiModal] = useState(false)
  const [showProcessModal, setShowProcessModal] = useState(false)
  const [aiProgress, setAiProgress] = useState(0)
  const [processProgress, setProcessProgress] = useState(0)
  const [aiDone, setAiDone] = useState(false)
  const [processDone, setProcessDone] = useState(false)
  const [activeTool, setActiveTool] = useState<string>('select')
  const [checkedImages, setCheckedImages] = useState<Set<string>>(new Set())

  if (!project) {
    return <div className="p-10 text-gray-500">Project not found.</div>
  }

  const filteredImages = project.images.filter((img) => {
    if (activeFilter === 'annotated' && img.annotationIds.length === 0) return false
    if (tagFilter) {
      const matchingAnns = project.annotations.filter(
        (a) => a.imageId === img.id && a.tags.some((t) => t.includes(tagFilter.toLowerCase()))
      )
      if (matchingAnns.length === 0) return false
    }
    return true
  })

  const currentImage = filteredImages[selectedImageIdx] ?? project.images[0]
  const currentAnnotations = project.annotations.filter(
    (a) => a.imageId === currentImage?.id
  )

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    const toast: ToastMessage = { id: `${baseId}-${Date.now()}`, message, type }
    setToasts((prev) => [...prev, toast])
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  function startAiProcessing() {
    setAiProgress(0)
    setAiDone(false)
    setShowAiModal(true)
    const interval = setInterval(() => {
      setAiProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          setAiDone(true)
          return 100
        }
        return prev + 4
      })
    }, 80)
  }

  function startProcessing() {
    setProcessProgress(0)
    setProcessDone(false)
    setShowProcessModal(true)
    const interval = setInterval(() => {
      setProcessProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          setProcessDone(true)
          return 100
        }
        return prev + 2
      })
    }, 100)
  }

  function toggleCheck(imgId: string, e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setCheckedImages((prev) => {
      const next = new Set(prev)
      if (next.has(imgId)) next.delete(imgId)
      else next.add(imgId)
      return next
    })
  }

  const tools = [
    { id: 'select', icon: MousePointer, label: 'Select' },
    { id: 'pan', icon: Hand, label: 'Pan' },
    { id: 'box', icon: Square, label: 'Draw Box' },
    { id: 'polygon', icon: Pentagon, label: 'Draw Polygon' },
    { id: 'measure', icon: Ruler, label: 'Measure' },
    { id: 'zoom', icon: ZoomIn, label: 'Zoom' },
    { id: 'tag', icon: Tag, label: 'Tag' },
    { id: 'camera', icon: Camera, label: 'Camera' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ]

  const handleAnnotationClick = useCallback(
    (ann: Annotation, e: React.MouseEvent) => {
      e.stopPropagation()
      setSelectedAnnotation(ann)
    },
    []
  )

  const totalAnnotated = project.images.filter((i) => i.annotationIds.length > 0).length
  const totalAnnotations = project.annotations.length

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
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white transition-colors hover:opacity-90"
            style={{ backgroundColor: '#7c3aed' }}
            title="Run AI Analysis"
          >
            <Bot size={14} />
            AI
          </button>
          <button
            onClick={startProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white transition-colors hover:opacity-90"
            style={{ backgroundColor: '#254d62' }}
          >
            <Cpu size={14} />
            Process Images
          </button>
          <button
            onClick={() => navigate(`/project/${id}/share`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white/80 border border-white/20 hover:bg-white/10 transition-colors"
          >
            <Share2 size={13} />
            Share
          </button>
          <button
            onClick={() => navigate(`/project/${id}/report`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white/80 border border-white/20 hover:bg-white/10 transition-colors"
          >
            <FileText size={13} />
            Report
          </button>
        </div>
      </div>

      {/* MAIN BODY */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT SIDEBAR */}
        <ProjectSidebar projectId={id!} />

        {/* CENTER CONTENT */}
        <div className="flex flex-col flex-1 overflow-hidden relative">
          {/* IMAGE VIEWER */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: '#111920', minHeight: '60%' }}
            onClick={() => setSelectedAnnotation(null)}
          >
            {currentImage && (
              <>
                <img
                  src={currentImage.url}
                  alt={currentImage.filename}
                  className="max-h-full max-w-full object-contain"
                  draggable={false}
                />

                {/* SVG Annotation Overlay */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ pointerEvents: 'none' }}
                >
                  {currentAnnotations.map((ann) => {
                    const color = defectColors[ann.type]
                    const x = `${ann.bbox.x}%`
                    const y = `${ann.bbox.y}%`
                    const w = `${ann.bbox.w}%`
                    const h = `${ann.bbox.h}%`
                    const isSelected = selectedAnnotation?.id === ann.id
                    return (
                      <g
                        key={ann.id}
                        style={{ pointerEvents: 'all', cursor: 'pointer' }}
                        onClick={(e) => handleAnnotationClick(ann, e)}
                      >
                        <rect
                          x={x}
                          y={y}
                          width={w}
                          height={h}
                          fill={color}
                          fillOpacity={isSelected ? 0.35 : 0.15}
                          stroke={color}
                          strokeWidth={isSelected ? 2.5 : 1.5}
                          rx={2}
                        />
                        <foreignObject
                          x={x}
                          y={`${ann.bbox.y - 5}%`}
                          width="150"
                          height="22"
                          style={{ overflow: 'visible' }}
                        >
                          <div
                            style={{
                              backgroundColor: color,
                              color: 'white',
                              fontSize: 10,
                              fontWeight: 600,
                              padding: '2px 6px',
                              borderRadius: 3,
                              whiteSpace: 'nowrap',
                              display: 'inline-block',
                            }}
                          >
                            {ann.type} {ann.confidence}%
                          </div>
                        </foreignObject>
                      </g>
                    )
                  })}
                </svg>
              </>
            )}

            {/* Toolbar floating top-center */}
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
                    activeTool === toolId
                      ? 'text-white'
                      : 'text-white/50 hover:text-white/80 hover:bg-white/10'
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
                onClick={() => navigate(`/project/${id}/model`)}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold text-white border transition-colors hover:opacity-80"
                style={{ backgroundColor: '#2aa8a0', borderColor: '#2aa8a0' }}
                title="Switch to 3D Model View"
              >
                2D
              </button>
              <button
                className="w-7 h-7 flex items-center justify-center rounded text-white/60 hover:text-white transition-colors"
                style={{ backgroundColor: '#1a3a4a' }}
              >
                <ZoomIn size={13} />
              </button>
              <button
                className="w-7 h-7 flex items-center justify-center rounded text-white/60 hover:text-white transition-colors"
                style={{ backgroundColor: '#1a3a4a' }}
              >
                <ZoomOut size={13} />
              </button>
              <button
                className="w-7 h-7 flex items-center justify-center rounded text-white/60 hover:text-white transition-colors"
                style={{ backgroundColor: '#1a3a4a' }}
              >
                <Maximize2 size={13} />
              </button>
            </div>

            {/* Status bar bottom */}
            <div
              className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 py-1 text-xs"
              style={{ backgroundColor: 'rgba(15,31,43,0.9)', color: '#8aa0b0' }}
            >
              <span>{currentImage?.filename} — To annotate: hold SHIFT, click and drag</span>
              <span>
                {project.imageCount.toLocaleString()} images, {totalAnnotated} annotated, {totalAnnotations} annotations
              </span>
            </div>
          </div>

          {/* FILTER BAR */}
          <div
            className="flex items-center justify-between px-3 py-2 border-t border-b gap-2 shrink-0 flex-wrap"
            style={{ backgroundColor: '#162633', borderColor: '#1a3a4a' }}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => { setActiveFilter('all'); setTagFilter(null) }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                  activeFilter === 'all' && !tagFilter
                    ? 'text-white border-white/30 bg-white/10'
                    : 'text-white/60 border-white/10 hover:bg-white/5'
                }`}
              >
                <CheckSquare size={11} />
                Select All
              </button>
              <button
                onClick={() => setActiveFilter(activeFilter === 'annotated' ? 'all' : 'annotated')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                  activeFilter === 'annotated'
                    ? 'border-teal-400/50 bg-teal-400/10'
                    : 'text-white/60 border-white/10 hover:bg-white/5'
                }`}
                style={activeFilter === 'annotated' ? { color: '#2aa8a0' } : {}}
              >
                📌 Annotated
              </button>
              {(['Image Type', 'AI Confidence', 'Filter by Altitude', 'Filter by Tag'] as const).map((label) => (
                <button
                  key={label}
                  className="flex items-center gap-1 px-2.5 py-1 rounded text-xs text-white/50 border border-white/10 hover:bg-white/5 transition-colors"
                >
                  {label} <ChevronDown size={10} />
                </button>
              ))}
              {tagFilter && (
                <span
                  className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
                  style={{ backgroundColor: '#2aa8a0', color: 'white' }}
                >
                  tag: {tagFilter}
                  <button onClick={() => setTagFilter(null)}>
                    <X size={11} />
                  </button>
                </span>
              )}
            </div>

            <div className="text-xs shrink-0" style={{ color: '#8aa0b0' }}>
              <span
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium"
                style={{ backgroundColor: '#1a3a4a', color: '#2aa8a0' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                Mission Status: {project.status} | Defects Detected: {project.defectCount}
              </span>
            </div>
          </div>

          {/* THUMBNAIL STRIP */}
          <div
            className="shrink-0 overflow-x-auto thumbnail-strip"
            style={{ backgroundColor: '#0f1f2b', maxHeight: '180px' }}
          >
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
                      width: 80,
                      height: 60,
                      border: isSelected
                        ? '2px solid #2aa8a0'
                        : '2px solid transparent',
                    }}
                    onClick={() => {
                      setSelectedImageIdx(idx)
                      setSelectedAnnotation(null)
                    }}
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
                      className={`absolute top-1 left-1 w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                        isChecked
                          ? 'border-teal-400 bg-teal-400'
                          : 'border-white/50 bg-black/30'
                      }`}
                      onClick={(e) => toggleCheck(img.id, e)}
                    >
                      {isChecked && <span className="text-white text-[8px] font-bold">✓</span>}
                    </div>
                    {isSelected && (
                      <div
                        className="absolute inset-0"
                        style={{ boxShadow: 'inset 0 0 0 2px #2aa8a0' }}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL — Annotation Detail */}
        {selectedAnnotation && (
          <div
            className="w-72 shrink-0 flex flex-col border-l slide-in-right overflow-y-auto"
            style={{ backgroundColor: '#162633', borderColor: '#1a3a4a' }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 border-b"
              style={{ borderColor: '#1a3a4a' }}
            >
              <h3 className="text-sm font-semibold text-white">Annotation Detail</h3>
              <button
                onClick={() => setSelectedAnnotation(null)}
                className="text-white/40 hover:text-white transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            {/* Defect image crop */}
            <div
              className="mx-4 mt-4 rounded overflow-hidden"
              style={{ height: 120, backgroundColor: '#0f1f2b' }}
            >
              <img
                src={currentImage?.url}
                alt="Defect crop"
                className="w-full h-full object-cover"
                style={{
                  objectPosition: `${selectedAnnotation.bbox.x + selectedAnnotation.bbox.w / 2}% ${selectedAnnotation.bbox.y + selectedAnnotation.bbox.h / 2}%`,
                  transform: 'scale(2)',
                }}
              />
            </div>

            <div className="px-4 py-4 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-sm font-bold"
                    style={{ color: defectColors[selectedAnnotation.type] }}
                  >
                    {selectedAnnotation.type}
                  </span>
                  <SeverityBadge severity={selectedAnnotation.severity} />
                </div>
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
                  className="w-full px-3 py-2 text-xs text-white/80 rounded resize-none focus:outline-none focus:ring-1"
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
                      onClick={() => setTagFilter(tag)}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedAnnotation(null)
                  addToast('Annotation deleted', 'info')
                }}
                className="w-full py-2 rounded text-xs font-semibold text-red-400 border border-red-400/30 hover:bg-red-400/10 transition-colors"
              >
                Delete Annotation
              </button>
            </div>
          </div>
        )}
      </div>

      {/* AI Processing Modal */}
      <Modal
        open={showAiModal}
        onClose={() => {
          if (aiDone) setShowAiModal(false)
        }}
        title="AI Defect Detection"
      >
        <div className="space-y-4">
          {!aiDone ? (
            <>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: '#7c3aed20' }}
                >
                  <Bot size={20} style={{ color: '#7c3aed' }} className="animate-pulse" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">AI Processing...</p>
                  <p className="text-xs text-gray-500">Analyzing {project.imageCount.toLocaleString()} images with YOLOv8</p>
                </div>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{ width: `${aiProgress}%`, backgroundColor: '#7c3aed' }}
                />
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
                {[
                  { label: 'Water Staining', count: 3, color: '#f97316' },
                  { label: 'Cracks', count: 2, color: '#ef4444' },
                  { label: 'Spalls', count: 2, color: '#dc2626' },
                ].map(({ label, count, color }) => (
                  <div key={label} className="text-center p-2 bg-gray-50 rounded-lg">
                    <div className="text-xl font-bold" style={{ color }}>{count}</div>
                    <div className="text-xs text-gray-500">{label}</div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setShowAiModal(false)}
                className="w-full py-2 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: '#7c3aed' }}
              >
                View Results
              </button>
            </>
          )}
        </div>
      </Modal>

      {/* Process Images Modal */}
      <Modal
        open={showProcessModal}
        onClose={() => {
          if (processDone) setShowProcessModal(false)
        }}
        title="Processing Images"
      >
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
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                        done ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {done ? '✓' : '○'}
                    </div>
                    <span className={`text-sm ${done ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
                  </div>
                ))}
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{ width: `${processProgress}%`, backgroundColor: '#2aa8a0' }}
                />
              </div>
              <p className="text-xs text-center text-gray-500">
                Processing {project.imageCount.toLocaleString()} images... {processProgress}%
              </p>
            </>
          ) : (
            <>
              <div className="text-center py-2">
                <div className="text-3xl mb-3">🎉</div>
                <h3 className="font-semibold text-gray-900 mb-1">Processing Complete!</h3>
                <p className="text-sm text-gray-600">3D model generated successfully</p>
              </div>
              <button
                onClick={() => {
                  setShowProcessModal(false)
                  navigate(`/project/${id}/model`)
                }}
                className="w-full py-2 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: '#2aa8a0' }}
              >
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
