import { useId, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Share2, Hammer, MapPin, Calendar, Cpu } from 'lucide-react'
import { projects, defectColors, defectsByType } from '@/data/mockData'
import ProjectSidebar from '@/components/ProjectSidebar'
import { SeverityBadge } from '@/components/StatusBadge'
import { ToastContainer, type ToastMessage } from '@/components/Toast'

export default function ReportView() {
  const { id } = useParams<{ id: string }>()
  const project = projects.find((p) => p.id === id)
  const baseId = useId()
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  if (!project) return <div className="p-10">Project not found.</div>

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [...prev, { id: `${baseId}-${Date.now()}`, message, type }])
  }

  const criticalAnnotations = project.annotations
    .filter((a) => a.severity === 'Critical' || a.severity === 'High')
    .slice(0, 5)

  const annotatedImages = project.images.filter((i) => i.annotationIds.length > 0).slice(0, 12)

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
              <Download size={14} />
              Download PDF
            </button>
            <button
              onClick={() => addToast('Share link copied to clipboard', 'success')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#2aa8a0' }}
            >
              <Share2 size={14} />
              Share Report Link
            </button>
          </div>
        </div>

        {/* Report Document */}
        <div className="max-w-4xl mx-auto my-8 bg-white shadow-xl rounded-lg overflow-hidden">
          {/* Report Header */}
          <div className="px-12 py-8 border-b-4" style={{ borderColor: '#2aa8a0' }}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded flex items-center justify-center"
                  style={{ backgroundColor: '#1a3a4a' }}
                >
                  <Hammer size={20} className="text-white" />
                </div>
                <div>
                  <div className="font-bold text-gray-900 text-lg leading-tight">Hammer Hub</div>
                  <div className="text-xs text-gray-500">Drone Inspection Platform</div>
                </div>
              </div>
              <div className="text-right">
                <div
                  className="text-xl font-bold"
                  style={{ color: '#1a3a4a' }}
                >
                  Inspection Report
                </div>
                <div className="text-xs text-gray-500 mt-1">Report ID: HH-{project.id.toUpperCase()}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{project.name}</h1>
                <div className="flex items-start gap-1.5 text-sm text-gray-600 mb-1">
                  <MapPin size={14} className="mt-0.5 shrink-0" />
                  {project.address}
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-1">
                  <Calendar size={14} />
                  Inspection Date: {project.inspectionDate}
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Cpu size={14} />
                  Drone: {project.droneModel}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Total Images', value: project.imageCount.toLocaleString() },
                  { label: 'Annotated', value: project.annotationCount },
                  { label: 'Defects Found', value: project.defectCount },
                  { label: 'Status', value: 'Completed' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold text-gray-900">{value}</div>
                    <div className="text-xs text-gray-500">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-12 py-8 space-y-10">
            {/* Executive Summary */}
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                Executive Summary
              </h2>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                A comprehensive drone inspection of <strong>{project.name}</strong> was conducted on{' '}
                {project.inspectionDate} using a {project.droneModel}. The inspection covered all four building
                facades (North, South, East, and West) as well as the rooftop, capturing{' '}
                {project.imageCount.toLocaleString()} high-resolution images at altitudes ranging from 25m to
                100m.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                AI-assisted defect detection identified {project.defectCount} individual defects across{' '}
                {project.annotationCount} annotated images. The primary defect categories observed include water
                staining, surface cracks, spallation, and localized corrosion on metal cladding elements. The
                South and East facades showed the highest concentration of moisture-related defects, likely
                attributable to prevailing weather exposure.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">
                Immediate remediation is recommended for{' '}
                {criticalAnnotations.filter((a) => a.severity === 'Critical').length} critical findings. Routine
                maintenance scheduling is advised for the remaining medium and low severity defects within the
                next 6–12 months.
              </p>
            </section>

            {/* Defects Summary Table */}
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                Defects Summary
              </h2>
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-y border-gray-100">
                    {['Defect Type', 'Count', 'Avg Confidence', 'Primary Severity', 'Facade'].map((col) => (
                      <th
                        key={col}
                        className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {defectsByType.map(({ name, count }) => (
                    <tr key={name}>
                      <td className="py-2.5 px-3 text-sm font-medium text-gray-800 flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: defectColors[name as keyof typeof defectColors] ?? '#999' }}
                        />
                        {name}
                      </td>
                      <td className="py-2.5 px-3 text-sm text-gray-700">{count}</td>
                      <td className="py-2.5 px-3 text-sm text-gray-700">
                        {78 + Math.floor(Math.random() * 18)}%
                      </td>
                      <td className="py-2.5 px-3">
                        <SeverityBadge
                          severity={
                            count > 20 ? 'High' : count > 10 ? 'Medium' : 'Low'
                          }
                        />
                      </td>
                      <td className="py-2.5 px-3 text-sm text-gray-500">
                        {count > 15 ? 'South / East' : count > 8 ? 'North / West' : 'Roof'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Critical Findings */}
            {criticalAnnotations.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                  Critical Findings
                </h2>
                <div className="space-y-4">
                  {criticalAnnotations.map((ann, idx) => {
                    const img = project.images.find((i) => i.id === ann.imageId)
                    const color = defectColors[ann.type]
                    return (
                      <div
                        key={ann.id}
                        className="flex gap-4 p-4 rounded-lg border border-gray-100 bg-gray-50"
                      >
                        <div className="shrink-0">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold mb-2"
                            style={{ backgroundColor: ann.severity === 'Critical' ? '#ef4444' : '#f97316' }}
                          >
                            {idx + 1}
                          </div>
                          {img && (
                            <div className="w-20 h-16 rounded overflow-hidden">
                              <img
                                src={img.url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-gray-900" style={{ color }}>
                              {ann.type}
                            </span>
                            <SeverityBadge severity={ann.severity} />
                          </div>
                          <p className="text-xs text-gray-500 mb-2">
                            Floor {ann.floor} · {ann.facadeSide} Facade · {ann.area} m² ·{' '}
                            {ann.confidence}% confidence
                          </p>
                          <p className="text-sm text-gray-700">{ann.notes}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Annotated Images Gallery */}
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-100">
                Annotated Images Gallery
              </h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {annotatedImages.map((img) => (
                  <div key={img.id} className="rounded-lg overflow-hidden border border-gray-100">
                    <img
                      src={img.url}
                      alt={img.filename}
                      className="w-full h-24 object-cover"
                      loading="lazy"
                    />
                    <div className="bg-gray-50 px-2 py-1.5">
                      <div className="text-[10px] text-gray-500 truncate">{img.filename}</div>
                      <div className="text-[10px] font-medium text-gray-700">
                        F{img.floor} · {img.facadeSide} · {img.annotationIds.length} defect
                        {img.annotationIds.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-gray-100 pt-6 flex items-center justify-between text-xs text-gray-400">
              <span>Generated by Hammer Hub · {new Date().toLocaleDateString()}</span>
              <span>Page 1 of 1 · Confidential</span>
            </footer>
          </div>
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  )
}
