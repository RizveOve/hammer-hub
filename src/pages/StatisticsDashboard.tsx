import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  LineChart, Line,
} from 'recharts'
import { Image, Tag, AlertTriangle, Box, Activity } from 'lucide-react'
import { annotationProgress, type DefectType, type Severity } from '@/data/mockData'
import { useProjects } from '@/contexts/ProjectsContext'
import ProjectSidebar from '@/components/ProjectSidebar'

// ── 3D annotation type (mirrors Model3DViewer) ─────────────────────────────────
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
const FACADES = ['North', 'South', 'East', 'West', 'Roof'] as const
const SEV_COLORS: Record<Severity, string> = {
  Low: '#22c55e', Medium: '#eab308', High: '#f97316', Critical: '#ef4444',
}

export default function StatisticsDashboard() {
  const { id } = useParams<{ id: string }>()
  const { findProject } = useProjects()
  const project = findProject(id!)
  const [annotations3D, setAnnotations3D] = useState<ThreeDAnnotation[]>([])

  useEffect(() => {
    if (!id) return
    try {
      const raw = localStorage.getItem(`hh-3d-ann-${id}`)
      if (raw) setAnnotations3D(JSON.parse(raw))
    } catch {}
  }, [id])

  if (!project) return <div className="p-10">Project not found.</div>

  const annotated2D  = project.images.filter((i) => i.annotationIds.length > 0).length
  const coverage     = Math.round((annotated2D / Math.max(project.images.length, 1)) * 100)
  const total2D      = project.annotations.length
  const total3D      = annotations3D.length
  const totalCombined = total2D + total3D

  // ── Combined annotation data ───────────────────────────────────────────────
  const allAnnotations = [
    ...project.annotations.map((a) => ({ type: a.type, severity: a.severity, floor: a.floor, facadeSide: a.facadeSide, source: '2d' as const })),
    ...annotations3D.map((a)    => ({ type: a.type, severity: a.severity, floor: -1,      facadeSide: '3D Model',  source: '3d' as const })),
  ]

  // Defects by type — stacked 2D + 3D
  const typeChartData = DEFECT_TYPES.map((type) => ({
    name: type.split(' ')[0], // shorten label
    fullName: type,
    '2D Image': project.annotations.filter((a) => a.type === type).length,
    '3D Model': annotations3D.filter((a)    => a.type === type).length,
  })).filter((d) => d['2D Image'] + d['3D Model'] > 0)

  // Severity distribution — combined
  const sevMap = { Low: 0, Medium: 0, High: 0, Critical: 0 } as Record<Severity, number>
  allAnnotations.forEach((a) => { sevMap[a.severity as Severity]++ })
  const severityData = (['Low', 'Medium', 'High', 'Critical'] as Severity[])
    .map((s) => ({ name: s, value: sevMap[s], color: SEV_COLORS[s] }))
    .filter((d) => d.value > 0)

  // Defects by floor (2D only — 3D doesn't map to floors)
  const floorMap = new Map<number, number>()
  project.annotations.forEach((a) => {
    floorMap.set(a.floor, (floorMap.get(a.floor) ?? 0) + 1)
  })
  const floorData = Array.from(floorMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([floor, count]) => ({ floor: `F${floor}`, count }))

  // Facade breakdown — real counts
  const facadeTable = DEFECT_TYPES.map((type) => {
    const row: Record<string, number | string> = { type, total: 0 }
    let rowTotal = 0
    FACADES.forEach((side) => {
      const count = project.annotations.filter((a) => a.type === type && a.facadeSide === side).length
      row[side] = count
      rowTotal += count
    })
    row['3D'] = annotations3D.filter((a) => a.type === type).length
    rowTotal += row['3D'] as number
    row.total = rowTotal
    return row
  }).filter((r) => (r.total as number) > 0)

  // Stat cards
  const statCards = [
    { label: 'Total Images',    value: project.imageCount.toLocaleString(), icon: Image,         color: '#1a3a4a', bg: '#e8f4f8' },
    { label: '2D Annotations',  value: total2D,                             icon: Tag,           color: '#2aa8a0', bg: '#e0f5f4' },
    { label: '3D Annotations',  value: total3D,                             icon: Box,           color: '#7c3aed', bg: '#f3eeff' },
    { label: 'Total Defects',   value: totalCombined,                       icon: AlertTriangle, color: '#f97316', bg: '#fff4eb' },
    { label: 'Coverage',        value: `${coverage}%`,                      icon: Activity,      color: '#22c55e', bg: '#ecfdf5' },
  ]

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />

      <div className="flex-1 flex flex-col overflow-auto bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Statistics Dashboard</h2>
            <p className="text-sm text-gray-500">{project.name}</p>
          </div>
          {total3D > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
              <Box size={12} /> {total3D} from 3D Model
            </span>
          )}
        </div>

        <div className="p-6 space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {statCards.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3" style={{ backgroundColor: bg }}>
                  <Icon size={18} style={{ color }} />
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-0.5">{value}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Defects by Type — stacked 2D + 3D */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-900">Defects by Type</h3>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-teal-400 inline-block" />2D Image</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-purple-400 inline-block" />3D Model</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={typeChartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    formatter={(value, name) => [value, name]}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName ?? label}
                  />
                  <Bar dataKey="2D Image" stackId="a" fill="#2aa8a0" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="3D Model" stackId="a" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Severity Distribution — combined */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Defect Severity Distribution</h3>
              {severityData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={severityData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                      {severityData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 12, color: '#4b5563' }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No annotations yet</div>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Defects by Floor */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-900">Defects by Floor (2D)</h3>
                <span className="text-xs text-gray-400">From image annotations</span>
              </div>
              {floorData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={floorData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="floor" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="count" fill="#1a3a4a" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No 2D floor data</div>
              )}
            </div>

            {/* Annotation Progress */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Annotation Progress Over Time</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={annotationProgress} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Line type="monotone" dataKey="annotations" stroke="#2aa8a0" strokeWidth={2.5} dot={{ fill: '#2aa8a0', r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Facade + 3D Breakdown Table */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">Defect Breakdown by Location</h3>
              <div className="flex items-center gap-3 text-xs text-gray-400">
                <span>Facades = 2D image annotations</span>
                <span className="flex items-center gap-1"><Box size={11} style={{ color: '#7c3aed' }} /> 3D = model annotations</span>
              </div>
            </div>
            {facadeTable.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100">
                      {['Defect Type', 'North', 'South', 'East', 'West', 'Roof', '3D Model', 'Total'].map((col) => (
                        <th key={col} className="text-left pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wide pr-4">
                          {col === '3D Model' ? <span style={{ color: '#7c3aed' }}>{col}</span> : col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {facadeTable.map((row) => (
                      <tr key={row.type as string} className="hover:bg-gray-50 transition-colors">
                        <td className="py-2.5 pr-4 text-sm font-medium text-gray-800">{row.type as string}</td>
                        {FACADES.map((side) => (
                          <td key={side} className="py-2.5 pr-4 text-sm text-gray-600">{row[side] as number}</td>
                        ))}
                        <td className="py-2.5 pr-4 text-sm font-medium" style={{ color: '#7c3aed' }}>{row['3D'] as number}</td>
                        <td className="py-2.5 pr-4 text-sm font-bold text-gray-900">{row.total as number}</td>
                      </tr>
                    ))}
                    {/* Totals row */}
                    <tr className="bg-gray-50 font-semibold">
                      <td className="py-2.5 pr-4 text-xs text-gray-500 uppercase tracking-wide">Total</td>
                      {FACADES.map((side) => (
                        <td key={side} className="py-2.5 pr-4 text-sm text-gray-700">
                          {facadeTable.reduce((s, r) => s + (r[side] as number), 0)}
                        </td>
                      ))}
                      <td className="py-2.5 pr-4 text-sm font-bold" style={{ color: '#7c3aed' }}>
                        {facadeTable.reduce((s, r) => s + (r['3D'] as number), 0)}
                      </td>
                      <td className="py-2.5 pr-4 text-sm font-bold text-gray-900">{totalCombined}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-10 text-center text-gray-400 text-sm">
                No annotations yet. Mark defects in the Image Viewer or 3D Model.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
