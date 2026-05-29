import { useId, useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Share2, Hammer, MapPin, Calendar, Cpu, Box } from 'lucide-react'
import { defectColors, type DefectType, type Severity } from '@/data/mockData'
import { useProjects } from '@/contexts/ProjectsContext'
import ProjectSidebar from '@/components/ProjectSidebar'
import { SeverityBadge } from '@/components/StatusBadge'
import { ToastContainer, type ToastMessage } from '@/components/Toast'

// ── 3D annotation type ─────────────────────────────────────────────────────────
interface ThreeDAnnotation {
  id: string
  position: { x: number; y: number; z: number }
  type: DefectType
  severity: Severity
  notes: string
  date: string
}

const DEFECT_TYPES: DefectType[] = [
  'Water Staining', 'Spall', 'Crack', 'Efflorescence', 'Corrosion', 'Vegetation Growth',
]
const SEV_COLORS: Record<Severity, string> = {
  Low: '#22c55e', Medium: '#eab308', High: '#f97316', Critical: '#ef4444',
}

export default function ReportView() {
  const { id } = useParams<{ id: string }>()
  const { findProject } = useProjects()
  const project = findProject(id!)
  const baseId = useId()
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [annotations3D, setAnnotations3D] = useState<ThreeDAnnotation[]>([])

  useEffect(() => {
    if (!id) return
    try {
      const raw = localStorage.getItem(`hh-3d-ann-${id}`)
      if (raw) setAnnotations3D(JSON.parse(raw))
    } catch {}
  }, [id])

  if (!project) return <div className="p-10">Project not found.</div>

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [...prev, { id: `${baseId}-${Date.now()}`, message, type }])
  }

  // ── Derived data ─────────────────────────────────────────────────────────────
  const total2D      = project.annotations.length
  const total3D      = annotations3D.length
  const totalDefects = total2D + total3D

  // Critical 2D
  const critical2D = project.annotations
    .filter((a) => a.severity === 'Critical' || a.severity === 'High')
    .slice(0, 3)

  // Critical 3D
  const critical3D = annotations3D
    .filter((a) => a.severity === 'Critical' || a.severity === 'High')
    .slice(0, 2)

  const annotatedImages = project.images.filter((i) => i.annotationIds.length > 0).slice(0, 12)

  // Combined defect summary by type
  const defectSummary = DEFECT_TYPES.map((type) => {
    const count2D   = project.annotations.filter((a) => a.type === type).length
    const count3D   = annotations3D.filter((a) => a.type === type).length
    const total     = count2D + count3D
    const conf2D    = project.annotations.filter((a) => a.type === type).map((a) => a.confidence)
    const avgConf   = conf2D.length ? Math.round(conf2D.reduce((s, c) => s + c, 0) / conf2D.length) : null
    return { type, count2D, count3D, total, avgConf }
  }).filter((d) => d.total > 0)

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />

      <div className="flex-1 overflow-auto bg-gray-100">
        {/* Action Bar */}
        <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
          <span className="text-sm font-semibold text-gray-700">Inspection Report Preview</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => addToast('PDF export coming soon', 'info')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1a3a4a' }}
            >
              <Download size={14} /> Download PDF
            </button>
            <button
              onClick={() => addToast('Share link copied to clipboard', 'success')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#2aa8a0' }}
            >
              <Share2 size={14} /> Share Report Link
            </button>
          </div>
        </div>

        {/* Report Document */}
        <div className="max-w-4xl mx-auto my-8 bg-white shadow-xl rounded-lg overflow-hidden">

          {/* ── Header ──────────────────────────────────────────────────────── */}
          <div className="px-12 py-8 border-b-4" style={{ borderColor: '#2aa8a0' }}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded flex items-center justify-center" style={{ backgroundColor: '#1a3a4a' }}>
                  <Hammer size={20} className="text-white" />
                </div>
                <div>
                  <div className="font-bold text-gray-900 text-lg leading-tight">Hammer Hub</div>
                  <div className="text-xs text-gray-500">Drone Inspection Platform</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold" style={{ color: '#1a3a4a' }}>Inspection Report</div>
                <div className="text-xs text-gray-500 mt-1">Report ID: HH-{project.id.toUpperCase()}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{project.name}</h1>
                <div className="flex items-start gap-1.5 text-sm text-gray-600 mb-1">
                  <MapPin size={14} className="mt-0.5 shrink-0" />{project.address}
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-1">
                  <Calendar size={14} /> Inspection Date: {project.inspectionDate}
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Cpu size={14} /> Drone: {project.droneModel}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Total Images',   value: project.imageCount.toLocaleString() },
                  { label: '2D Annotations', value: total2D },
                  { label: '3D Annotations', value: total3D,      highlight: total3D > 0 },
                  { label: 'Total Defects',  value: totalDefects, highlight: true },
                ].map(({ label, value, highlight }) => (
                  <div
                    key={label}
                    className="rounded-lg p-3 text-center"
                    style={{
                      backgroundColor: highlight ? '#e0f5f4' : '#f9fafb',
                      border: highlight ? '1px solid #2aa8a0' : undefined,
                    }}
                  >
                    <div className="text-xl font-bold text-gray-900">{value}</div>
                    <div className="text-xs text-gray-500">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-12 py-8 space-y-10">

            {/* ── Executive Summary ──────────────────────────────────────────── */}
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                Executive Summary
              </h2>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                A comprehensive drone inspection of <strong>{project.name}</strong> was conducted on{' '}
                {project.inspectionDate} using a {project.droneModel}. The inspection covered all four building
                facades (North, South, East, and West) as well as the rooftop, capturing{' '}
                {project.imageCount.toLocaleString()} high-resolution images at altitudes ranging from 25m to 100m.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                {total2D > 0 && (
                  <>
                    AI-assisted analysis of the 2D image dataset identified <strong>{total2D}</strong> annotated
                    defects across {project.annotationCount} reviewed images. The primary defect categories
                    observed include water staining, surface cracks, spallation, and localized corrosion on metal
                    cladding elements. The South and East facades showed the highest concentration of
                    moisture-related defects.
                  </>
                )}
                {total2D === 0 && total3D === 0 && (
                  <>No defect annotations have been recorded for this inspection yet.</>
                )}
              </p>
              {total3D > 0 && (
                <p className="text-sm text-gray-700 leading-relaxed mb-3">
                  In addition, <strong>{total3D}</strong> defect{total3D !== 1 ? 's' : ''} were manually marked
                  directly on the 3D photogrammetric model by the inspection team.
                  {annotations3D.filter((a) => a.severity === 'Critical' || a.severity === 'High').length > 0 && (
                    <> Of these, {annotations3D.filter((a) => a.severity === 'Critical' || a.severity === 'High').length} are rated High or Critical severity and require immediate attention.</>
                  )}
                </p>
              )}
              <p className="text-sm text-gray-700 leading-relaxed">
                {totalDefects > 0 ? (
                  <>
                    Immediate remediation is recommended for{' '}
                    {[...project.annotations, ...annotations3D].filter((a) => a.severity === 'Critical').length} critical
                    findings. Routine maintenance scheduling is advised for remaining medium and low severity defects
                    within the next 6–12 months.
                  </>
                ) : (
                  <>Begin marking defects in the Image Viewer or 3D Model to populate the report findings.</>
                )}
              </p>
            </section>

            {/* ── Defects Summary Table ─────────────────────────────────────── */}
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                Defects Summary
              </h2>
              {defectSummary.length > 0 ? (
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-y border-gray-100">
                      {['Defect Type', '2D Image', '3D Model', 'Total', 'Avg Confidence', 'Primary Severity'].map((col) => (
                        <th key={col} className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {defectSummary.map(({ type, count2D, count3D, total, avgConf }) => {
                      const allSevs = [
                        ...project.annotations.filter((a) => a.type === type).map((a) => a.severity),
                        ...annotations3D.filter((a) => a.type === type).map((a) => a.severity),
                      ]
                      const maxSev = (['Critical', 'High', 'Medium', 'Low'] as Severity[]).find((s) => allSevs.includes(s)) ?? 'Low'
                      return (
                        <tr key={type}>
                          <td className="py-2.5 px-3 text-sm font-medium text-gray-800">
                            <span className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: defectColors[type] ?? '#999' }} />
                              {type}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-sm text-gray-700">{count2D || '—'}</td>
                          <td className="py-2.5 px-3 text-sm font-medium" style={{ color: count3D > 0 ? '#7c3aed' : '#d1d5db' }}>
                            {count3D > 0 ? count3D : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-sm font-bold text-gray-900">{total}</td>
                          <td className="py-2.5 px-3 text-sm text-gray-700">
                            {avgConf !== null ? `${avgConf}%` : <span className="text-gray-400">Manual</span>}
                          </td>
                          <td className="py-2.5 px-3"><SeverityBadge severity={maxSev} /></td>
                        </tr>
                      )
                    })}
                    {/* Totals */}
                    <tr className="bg-gray-50 font-semibold border-t border-gray-200">
                      <td className="py-2.5 px-3 text-xs text-gray-500 uppercase tracking-wide">Total</td>
                      <td className="py-2.5 px-3 text-sm text-gray-700">{total2D}</td>
                      <td className="py-2.5 px-3 text-sm font-bold" style={{ color: '#7c3aed' }}>{total3D}</td>
                      <td className="py-2.5 px-3 text-sm font-bold text-gray-900">{totalDefects}</td>
                      <td className="py-2.5 px-3" />
                      <td className="py-2.5 px-3" />
                    </tr>
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-gray-400 py-4">No annotations recorded yet.</p>
              )}
            </section>

            {/* ── Critical Findings ─────────────────────────────────────────── */}
            {(critical2D.length > 0 || critical3D.length > 0) && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                  Critical Findings
                </h2>
                <div className="space-y-4">
                  {/* 2D critical */}
                  {critical2D.map((ann, idx) => {
                    const img = project.images.find((i) => i.id === ann.imageId)
                    const color = defectColors[ann.type]
                    return (
                      <div key={ann.id} className="flex gap-4 p-4 rounded-lg border border-gray-100 bg-gray-50">
                        <div className="shrink-0">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold mb-2"
                            style={{ backgroundColor: ann.severity === 'Critical' ? '#ef4444' : '#f97316' }}
                          >
                            {idx + 1}
                          </div>
                          {img && (
                            <div className="w-20 h-16 rounded overflow-hidden">
                              <img src={img.url} alt="" className="w-full h-full object-cover" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold" style={{ color }}>{ann.type}</span>
                            <SeverityBadge severity={ann.severity} />
                            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 text-blue-600 font-medium">2D Image</span>
                          </div>
                          <p className="text-xs text-gray-500 mb-2">
                            Floor {ann.floor} · {ann.facadeSide} Facade · {ann.area} m² · {ann.confidence}% confidence
                          </p>
                          <p className="text-sm text-gray-700">{ann.notes}</p>
                        </div>
                      </div>
                    )
                  })}

                  {/* 3D critical */}
                  {critical3D.map((ann, idx) => {
                    const color = defectColors[ann.type] ?? '#6b7280'
                    const p = ann.position
                    return (
                      <div key={ann.id} className="flex gap-4 p-4 rounded-lg border bg-gray-50" style={{ borderColor: '#e9d5ff' }}>
                        <div className="shrink-0">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold mb-2"
                            style={{ backgroundColor: ann.severity === 'Critical' ? '#ef4444' : '#f97316' }}
                          >
                            {critical2D.length + idx + 1}
                          </div>
                          <div
                            className="w-20 h-16 rounded flex items-center justify-center"
                            style={{ backgroundColor: '#f3eeff', border: '1px dashed #7c3aed' }}
                          >
                            <Box size={22} style={{ color: '#7c3aed' }} />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold" style={{ color }}>{ann.type}</span>
                            <SeverityBadge severity={ann.severity} />
                            <span className="text-xs px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-medium">3D Model</span>
                          </div>
                          <p className="text-xs text-gray-500 mb-2 font-mono">
                            Position: ({p.x.toFixed(2)}, {p.y.toFixed(2)}, {p.z.toFixed(2)}) · Manually marked · {ann.date}
                          </p>
                          {ann.notes && <p className="text-sm text-gray-700">{ann.notes}</p>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ── Annotated Images Gallery ──────────────────────────────────── */}
            {annotatedImages.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                  Annotated Images Gallery
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {annotatedImages.map((img) => (
                    <div key={img.id} className="rounded-lg overflow-hidden border border-gray-100">
                      <img src={img.url} alt={img.filename} className="w-full h-24 object-cover" loading="lazy" />
                      <div className="bg-gray-50 px-2 py-1.5">
                        <div className="text-[10px] text-gray-500 truncate">{img.filename}</div>
                        <div className="text-[10px] font-medium text-gray-700">
                          F{img.floor} · {img.facadeSide} · {img.annotationIds.length} defect{img.annotationIds.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ── 3D Model Annotations Section ─────────────────────────────── */}
            {annotations3D.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                  3D Model Annotations ({annotations3D.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {annotations3D.map((ann) => {
                    const color = defectColors[ann.type] ?? SEV_COLORS[ann.severity]
                    const p = ann.position
                    return (
                      <div key={ann.id} className="flex gap-3 p-3 rounded-lg border" style={{ borderColor: '#e9d5ff', backgroundColor: '#faf5ff' }}>
                        <div
                          className="w-2 rounded-full shrink-0"
                          style={{ backgroundColor: color, minHeight: 40 }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-semibold text-gray-900">{ann.type}</span>
                            <SeverityBadge severity={ann.severity} />
                          </div>
                          <p className="text-[10px] font-mono text-gray-400 mb-1">
                            ({p.x.toFixed(2)}, {p.y.toFixed(2)}, {p.z.toFixed(2)})
                          </p>
                          {ann.notes && <p className="text-xs text-gray-600 truncate">{ann.notes}</p>}
                          <p className="text-[10px] text-gray-400 mt-1">{ann.date}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Footer */}
            <footer className="border-t border-gray-100 pt-6 flex items-center justify-between text-xs text-gray-400">
              <span>Generated by Hammer Hub · {new Date().toLocaleDateString()}</span>
              <span>{totalDefects} total defects ({total2D} image · {total3D} 3D) · Confidential</span>
            </footer>
          </div>
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(tid) => setToasts((p) => p.filter((t) => t.id !== tid))} />
    </div>
  )
}
