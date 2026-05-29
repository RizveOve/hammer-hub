import { useParams } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts'
import {
  Image,
  Tag,
  AlertTriangle,
  Bot,
  Activity,
} from 'lucide-react'
import {
  projects,
  defectsByType,
  defectsBySeverity,
  defectsByFloor,
  annotationProgress,
} from '@/data/mockData'
import ProjectSidebar from '@/components/ProjectSidebar'

export default function StatisticsDashboard() {
  const { id } = useParams<{ id: string }>()
  const project = projects.find((p) => p.id === id)

  if (!project) return <div className="p-10">Project not found.</div>

  const annotated = project.images.filter((i) => i.annotationIds.length > 0).length
  const coverage = Math.round((annotated / project.images.length) * 100)

  const statCards = [
    {
      label: 'Total Images',
      value: project.imageCount.toLocaleString(),
      icon: Image,
      color: '#1a3a4a',
      bg: '#e8f4f8',
    },
    {
      label: 'Annotated Images',
      value: annotated,
      icon: Tag,
      color: '#2aa8a0',
      bg: '#e0f5f4',
    },
    {
      label: 'Total Defects',
      value: project.defectCount,
      icon: AlertTriangle,
      color: '#f97316',
      bg: '#fff4eb',
    },
    {
      label: 'Defects by AI',
      value: Math.round(project.defectCount * 0.75),
      icon: Bot,
      color: '#7c3aed',
      bg: '#f3eeff',
    },
    {
      label: 'Coverage',
      value: `${coverage}%`,
      icon: Activity,
      color: '#22c55e',
      bg: '#ecfdf5',
    },
  ]

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />

      <div className="flex-1 flex flex-col overflow-auto bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">Statistics Dashboard</h2>
          <p className="text-sm text-gray-500">{project.name}</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {statCards.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center mb-3"
                  style={{ backgroundColor: bg }}
                >
                  <Icon size={18} style={{ color }} />
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-0.5">{value}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Defects by Type */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Defects by Type</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={defectsByType} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  />
                  <Bar dataKey="count" fill="#2aa8a0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Severity Distribution */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Defect Severity Distribution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={defectsBySeverity}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {defectsBySeverity.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span style={{ fontSize: 12, color: '#4b5563' }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Defects by Floor */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Defects by Floor / Altitude</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={defectsByFloor}
                  margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="floor" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="count" fill="#1a3a4a" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Annotation Progress */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Annotation Progress Over Time</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart
                  data={annotationProgress}
                  margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Line
                    type="monotone"
                    dataKey="annotations"
                    stroke="#2aa8a0"
                    strokeWidth={2.5}
                    dot={{ fill: '#2aa8a0', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Defect breakdown table */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Defect Breakdown by Facade</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Defect Type', 'North', 'South', 'East', 'West', 'Roof', 'Total'].map((col) => (
                      <th key={col} className="text-left pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wide pr-4">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {defectsByType.map(({ name, count }) => {
                    const n = Math.floor(count * 0.3)
                    const s = Math.floor(count * 0.25)
                    const e = Math.floor(count * 0.2)
                    const w = Math.floor(count * 0.15)
                    const r = count - n - s - e - w
                    return (
                      <tr key={name} className="hover:bg-gray-50 transition-colors">
                        <td className="py-2.5 pr-4 text-sm font-medium text-gray-800">{name}</td>
                        <td className="py-2.5 pr-4 text-sm text-gray-600">{n}</td>
                        <td className="py-2.5 pr-4 text-sm text-gray-600">{s}</td>
                        <td className="py-2.5 pr-4 text-sm text-gray-600">{e}</td>
                        <td className="py-2.5 pr-4 text-sm text-gray-600">{w}</td>
                        <td className="py-2.5 pr-4 text-sm text-gray-600">{r}</td>
                        <td className="py-2.5 pr-4 text-sm font-bold text-gray-900">{count}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
