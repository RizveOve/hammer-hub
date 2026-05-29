import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { ProjectsProvider } from '@/contexts/ProjectsContext'
import Navbar from '@/components/Navbar'
import ProjectSidebar from '@/components/ProjectSidebar'
import ProjectsDashboard from '@/pages/ProjectsDashboard'
import InspectionViewer from '@/pages/InspectionViewer'
import AnnotationsList from '@/pages/AnnotationsList'
import StatisticsDashboard from '@/pages/StatisticsDashboard'
import ReportView from '@/pages/ReportView'
import ShareView from '@/pages/ShareView'
import MissionPlanner from '@/pages/MissionPlanner'
import Model3DViewer from '@/pages/Model3DViewer'

export default function App() {
  return (
    <ProjectsProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ProjectsProvider>
  )
}

function AppRoutes() {
  return (
    <div className="flex flex-col min-h-screen">
      <NavbarWrapper />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<ProjectsDashboard />} />
          <Route path="/missions" element={<MissionPlanner />} />

          {/* Project root = 3D model overview */}
          <Route path="/project/:id" element={<Model3DViewer />} />

          {/* 2D image viewer now lives at /images */}
          <Route path="/project/:id/images" element={<InspectionViewer />} />

          <Route path="/project/:id/annotations" element={<AnnotationsList />} />
          <Route path="/project/:id/statistics" element={<StatisticsDashboard />} />
          <Route path="/project/:id/report" element={<ReportView />} />
          <Route path="/project/:id/share" element={<ShareView />} />
          <Route path="/project/:id/map" element={<MapStub />} />
          <Route path="/project/:id/thermal" element={<ThermalStub />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function NavbarWrapper() {
  const path = window.location.pathname
  const hide = /^\/project\/[^/]+/.test(path) || path === '/missions'
  if (hide) return null
  return <Navbar />
}

function MapStub() {
  const { id } = useParams<{ id: string }>()
  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />
      <div className="flex-1 flex items-center justify-center" style={{ backgroundColor: '#162633' }}>
        <div className="text-center text-white/40">
          <div className="text-5xl mb-4">🗺️</div>
          <div className="text-lg font-semibold text-white/50">Map View</div>
          <div className="text-sm mt-2">Coming soon — 2D/3D map integration</div>
        </div>
      </div>
    </div>
  )
}

function ThermalStub() {
  const { id } = useParams<{ id: string }>()
  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />
      <div className="flex-1 flex items-center justify-center" style={{ backgroundColor: '#162633' }}>
        <div className="text-center text-white/40">
          <div className="text-5xl mb-4">🌡️</div>
          <div className="text-lg font-semibold text-white/50">Thermal View</div>
          <div className="text-sm mt-2">IR thermal imaging analysis — coming soon</div>
        </div>
      </div>
    </div>
  )
}
