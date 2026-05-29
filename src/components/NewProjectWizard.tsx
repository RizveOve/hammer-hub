import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X,
  ChevronRight,
  ChevronLeft,
  Upload,
  Image as ImageIcon,
  Box,
  Check,
  Loader2,
  Trash2,
  FileText,
} from 'lucide-react'
import { useProjects } from '@/contexts/ProjectsContext'
import type { Project } from '@/data/mockData'

interface Props {
  onClose: () => void
}

type Step = 1 | 2 | 3 | 4

interface ProjectMeta {
  name: string
  address: string
  droneModel: string
  status: Project['status']
  inspectionDate: string
}

const DRONE_MODELS = [
  'DJI Matrice 350 RTK',
  'DJI Mavic 3 Enterprise',
  'DJI Matrice 300 RTK',
  'DJI Phantom 4 RTK',
  'Autel EVO II Pro',
  'Parrot ANAFI USA',
]

const STEPS = [
  { num: 1, label: 'Details' },
  { num: 2, label: 'Images' },
  { num: 3, label: '3D Model' },
  { num: 4, label: 'Review' },
]

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function NewProjectWizard({ onClose }: Props) {
  const { addProject } = useProjects()
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>(1)
  const [saving, setSaving] = useState(false)

  // Step 1 state
  const [meta, setMeta] = useState<ProjectMeta>({
    name: '',
    address: '',
    droneModel: DRONE_MODELS[0],
    status: 'In Progress',
    inspectionDate: new Date().toISOString().split('T')[0],
  })

  // Step 2 state
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [imageDragging, setImageDragging] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

  // Step 3 state
  const [modelFile, setModelFile] = useState<File | null>(null)
  const [modelDragging, setModelDragging] = useState(false)
  const modelInputRef = useRef<HTMLInputElement>(null)

  // ── Image handling ────────────────────────────────────────────────────────
  const addImages = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (arr.length === 0) return
    setImageFiles((prev) => {
      const combined = [...prev, ...arr]
      // Generate previews for new files
      arr.forEach((f, i) => {
        const reader = new FileReader()
        reader.onload = (e) => {
          setImagePreviews((p) => {
            const next = [...p]
            next[prev.length + i] = e.target?.result as string
            return next
          })
        }
        reader.readAsDataURL(f)
      })
      return combined
    })
  }, [])

  const removeImage = (idx: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== idx))
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleImageDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setImageDragging(false)
    if (e.dataTransfer.files.length > 0) addImages(e.dataTransfer.files)
  }

  const handleImageInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addImages(e.target.files)
    e.target.value = ''
  }

  // ── Model handling ─────────────────────────────────────────────────────────
  const handleModelDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setModelDragging(false)
    const f = e.dataTransfer.files[0]
    if (f && /\.(glb|gltf|obj|ply|usdz)$/i.test(f.name)) setModelFile(f)
  }

  const handleModelInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setModelFile(e.target.files[0])
    e.target.value = ''
  }

  // ── Validation ────────────────────────────────────────────────────────────
  const step1Valid = meta.name.trim() && meta.address.trim()
  const step2Valid = imageFiles.length > 0

  function canProceed() {
    if (step === 1) return step1Valid
    if (step === 2) return step2Valid
    return true
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  async function handleCreate() {
    setSaving(true)
    try {
      const projectId = await addProject(
        {
          name: meta.name,
          address: meta.address,
          droneModel: meta.droneModel,
          status: meta.status,
          inspectionDate: meta.inspectionDate,
          lastUpdated: new Date().toISOString().split('T')[0],
          imageCount: imageFiles.length,
          annotationCount: 0,
          defectCount: 0,
        },
        imageFiles,
        modelFile
      )
      onClose()
      navigate(`/project/${projectId}`)
    } catch (err) {
      console.error('Failed to create project', err)
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">New Inspection Project</h2>
            <p className="text-sm text-gray-500 mt-0.5">Step {step} of 4</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 px-6 pt-5 pb-2">
          {STEPS.map(({ num, label }, i) => {
            const done = step > num
            const active = step === num
            return (
              <div key={num} className="flex items-center">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      done
                        ? 'text-white'
                        : active
                        ? 'text-white'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                    style={done || active ? { backgroundColor: '#2aa8a0' } : {}}
                  >
                    {done ? <Check size={13} /> : num}
                  </div>
                  <span className={`text-xs font-medium ${active ? 'text-gray-900' : 'text-gray-400'}`}>
                    {label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-8 h-px mx-2 ${step > num ? 'bg-teal-400' : 'bg-gray-200'}`} />
                )}
              </div>
            )
          })}
        </div>

        {/* Step content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* ── Step 1: Details ─────────────────────────────────────────────── */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Project Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={meta.name}
                  onChange={(e) => setMeta((m) => ({ ...m, name: e.target.value }))}
                  placeholder="e.g. Live Oak Tower Inspection"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={meta.address}
                  onChange={(e) => setMeta((m) => ({ ...m, address: e.target.value }))}
                  placeholder="123 Main St, City, State ZIP"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Drone Model</label>
                  <select
                    value={meta.droneModel}
                    onChange={(e) => setMeta((m) => ({ ...m, droneModel: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                  >
                    {DRONE_MODELS.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={meta.status}
                    onChange={(e) => setMeta((m) => ({ ...m, status: e.target.value as Project['status'] }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                  >
                    <option>In Progress</option>
                    <option>Processing</option>
                    <option value="Completed (Facade Scan)">Completed (Facade Scan)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Inspection Date</label>
                <input
                  type="date"
                  value={meta.inspectionDate}
                  onChange={(e) => setMeta((m) => ({ ...m, inspectionDate: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                />
              </div>
            </div>
          )}

          {/* ── Step 2: Images ──────────────────────────────────────────────── */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Drop zone */}
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  imageDragging ? 'border-teal-400 bg-teal-50' : 'border-gray-200 hover:border-teal-300 hover:bg-gray-50'
                }`}
                onDragEnter={(e) => { e.preventDefault(); setImageDragging(true) }}
                onDragOver={(e) => { e.preventDefault(); setImageDragging(true) }}
                onDragLeave={() => setImageDragging(false)}
                onDrop={handleImageDrop}
                onClick={() => imageInputRef.current?.click()}
              >
                <Upload size={28} className="mx-auto mb-3 text-gray-400" />
                <p className="text-sm font-semibold text-gray-700 mb-1">
                  Drop drone images here or click to browse
                </p>
                <p className="text-xs text-gray-400">
                  Accepts JPG, PNG, TIFF, DNG, HEIC — select multiple files
                </p>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageInput}
                />
              </div>

              {/* Count badge */}
              {imageFiles.length > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-700">
                    {imageFiles.length} image{imageFiles.length !== 1 ? 's' : ''} selected
                    <span className="text-gray-400 font-normal ml-2">
                      ({formatBytes(imageFiles.reduce((s, f) => s + f.size, 0))} total)
                    </span>
                  </span>
                  <button
                    onClick={() => { setImageFiles([]); setImagePreviews([]) }}
                    className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1"
                  >
                    <Trash2 size={12} /> Clear all
                  </button>
                </div>
              )}

              {/* Preview grid */}
              {imageFiles.length > 0 && (
                <div className="grid grid-cols-5 gap-2 max-h-64 overflow-y-auto pr-1">
                  {imageFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-lg overflow-hidden bg-gray-100 group"
                      style={{ aspectRatio: '4/3' }}
                    >
                      {imagePreviews[idx] ? (
                        <img
                          src={imagePreviews[idx]}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon size={16} className="text-gray-400" />
                        </div>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); removeImage(idx) }}
                        className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={10} />
                      </button>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-1 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-[9px] text-white truncate">{file.name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {imageFiles.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-4">
                  No images selected yet. Upload at least one image to continue.
                </p>
              )}
            </div>
          )}

          {/* ── Step 3: 3D Model ─────────────────────────────────────────────── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100">
                <Box size={18} className="text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-blue-800">Optional step</p>
                  <p className="text-xs text-blue-600 mt-0.5">
                    Upload a 3D model of the building. Supported: GLB, GLTF, OBJ, PLY, USDZ.
                    You can skip this and add it later.
                  </p>
                </div>
              </div>

              {/* Model drop zone */}
              {!modelFile ? (
                <div
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                    modelDragging ? 'border-teal-400 bg-teal-50' : 'border-gray-200 hover:border-teal-300 hover:bg-gray-50'
                  }`}
                  onDragEnter={(e) => { e.preventDefault(); setModelDragging(true) }}
                  onDragOver={(e) => { e.preventDefault(); setModelDragging(true) }}
                  onDragLeave={() => setModelDragging(false)}
                  onDrop={handleModelDrop}
                  onClick={() => modelInputRef.current?.click()}
                >
                  <Box size={32} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-sm font-semibold text-gray-700 mb-1">Drop your 3D model here</p>
                  <p className="text-xs text-gray-400 mb-3">Supports .glb · .gltf · .obj · .ply · .usdz</p>
                  <input
                    ref={modelInputRef}
                    type="file"
                    accept=".glb,.gltf,.obj,.ply,.usdz"
                    className="hidden"
                    onChange={handleModelInput}
                  />
                  <span className="inline-block text-xs font-medium text-teal-600 border border-teal-300 rounded-lg px-3 py-1.5 hover:bg-teal-50 transition-colors">
                    Browse files
                  </span>
                </div>
              ) : (
                <div
                  className="flex items-center gap-4 p-4 rounded-xl border border-teal-200 bg-teal-50"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: '#2aa8a020' }}
                  >
                    <Box size={22} style={{ color: '#2aa8a0' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{modelFile.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{formatBytes(modelFile.size)}</p>
                    <p className="text-xs text-teal-600 mt-0.5">✓ Ready to upload</p>
                  </div>
                  <button
                    onClick={() => setModelFile(null)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Step 4: Review ───────────────────────────────────────────────── */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-gray-100 overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-700">Project Summary</h3>
                </div>
                <div className="divide-y divide-gray-50">
                  {[
                    { label: 'Name', value: meta.name },
                    { label: 'Address', value: meta.address },
                    { label: 'Drone Model', value: meta.droneModel },
                    { label: 'Status', value: meta.status },
                    { label: 'Inspection Date', value: meta.inspectionDate },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-start justify-between px-4 py-3">
                      <span className="text-xs font-medium text-gray-500">{label}</span>
                      <span className="text-sm text-gray-900 text-right max-w-xs">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="rounded-xl p-4 flex items-center gap-3"
                  style={{ backgroundColor: '#f0faf9', border: '1px solid #c0e8e6' }}
                >
                  <ImageIcon size={20} style={{ color: '#2aa8a0' }} />
                  <div>
                    <div className="text-lg font-bold" style={{ color: '#1a3a4a' }}>
                      {imageFiles.length}
                    </div>
                    <div className="text-xs text-gray-500">
                      image{imageFiles.length !== 1 ? 's' : ''} ·{' '}
                      {formatBytes(imageFiles.reduce((s, f) => s + f.size, 0))}
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-xl p-4 flex items-center gap-3 ${
                    modelFile ? '' : 'opacity-50'
                  }`}
                  style={{ backgroundColor: modelFile ? '#f0faf9' : '#f9fafb', border: `1px solid ${modelFile ? '#c0e8e6' : '#e5e7eb'}` }}
                >
                  <Box size={20} style={{ color: modelFile ? '#2aa8a0' : '#9ca3af' }} />
                  <div>
                    <div className="text-sm font-bold text-gray-700">
                      {modelFile ? '3D Model' : 'No 3D Model'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {modelFile ? formatBytes(modelFile.size) : 'Skipped'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Upload progress note */}
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-100">
                <FileText size={14} className="text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  Files will be saved to your browser's local storage (IndexedDB). They persist across page refreshes on this device.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <button
            onClick={() => step > 1 ? setStep((s) => (s - 1) as Step) : onClose()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft size={15} />
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          <div className="flex items-center gap-3">
            {step === 3 && (
              <button
                onClick={() => setStep(4)}
                className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                Skip model
              </button>
            )}

            {step < 4 ? (
              <button
                onClick={() => setStep((s) => (s + 1) as Step)}
                disabled={!canProceed()}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#2aa8a0' }}
              >
                Next <ChevronRight size={15} />
              </button>
            ) : (
              <button
                onClick={handleCreate}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-60"
                style={{ backgroundColor: '#2aa8a0' }}
              >
                {saving ? (
                  <><Loader2 size={14} className="animate-spin" /> Saving…</>
                ) : (
                  <><Check size={14} /> Create Project</>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
