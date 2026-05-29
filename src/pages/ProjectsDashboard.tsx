import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Image, Tag, AlertTriangle, Calendar } from 'lucide-react'
import { projects } from '@/data/mockData'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDate } from '@/lib/utils'
import Modal from '@/components/Modal'

export default function ProjectsDashboard() {
  const [showNewProject, setShowNewProject] = useState(false)
  const [newName, setNewName] = useState('')

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Projects</h1>
            <p className="text-sm text-gray-500 mt-1">{projects.length} inspection projects</p>
          </div>
          <button
            onClick={() => setShowNewProject(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#2aa8a0' }}
          >
            <Plus size={16} />
            New Project
          </button>
        </div>

        {/* Project Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/project/${project.id}`}
              className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-gray-200 transition-all duration-200"
            >
              {/* Thumbnail */}
              <div className="relative h-44 overflow-hidden bg-gray-100">
                <img
                  src={project.thumbnail}
                  alt={project.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).src =
                      'https://picsum.photos/seed/fallback/600/400'
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                <div className="absolute bottom-3 left-3">
                  <StatusBadge status={project.status} />
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4">
                <h2 className="font-semibold text-gray-900 text-base mb-0.5 group-hover:text-teal-700 transition-colors">
                  {project.name}
                </h2>
                <p className="text-xs text-gray-500 mb-3 truncate">{project.address}</p>

                {/* Stats */}
                <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                  <span className="flex items-center gap-1">
                    <Image size={12} className="text-gray-400" />
                    {project.imageCount.toLocaleString()} images
                  </span>
                  <span className="flex items-center gap-1">
                    <Tag size={12} className="text-gray-400" />
                    {project.annotationCount} annotations
                  </span>
                  <span className="flex items-center gap-1">
                    <AlertTriangle size={12} className="text-gray-400" />
                    {project.defectCount} defects
                  </span>
                </div>

                <div className="flex items-center gap-1 text-xs text-gray-400 border-t border-gray-50 pt-2">
                  <Calendar size={11} />
                  Updated {formatDate(project.lastUpdated)}
                </div>
              </div>
            </Link>
          ))}

          {/* Add New Card */}
          <button
            onClick={() => setShowNewProject(true)}
            className="flex flex-col items-center justify-center h-64 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-teal-400 hover:text-teal-500 transition-colors"
          >
            <Plus size={28} className="mb-2" />
            <span className="text-sm font-medium">New Project</span>
          </button>
        </div>
      </div>

      <Modal
        open={showNewProject}
        onClose={() => setShowNewProject(false)}
        title="Create New Project"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Downtown Tower Inspection"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input
              type="text"
              placeholder="123 Main St, City, State"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Drone Model</label>
            <select className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400">
              <option>DJI Matrice 350 RTK</option>
              <option>DJI Mavic 3 Enterprise</option>
              <option>DJI Matrice 300 RTK</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setShowNewProject(false)}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => setShowNewProject(false)}
              className="flex-1 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors"
              style={{ backgroundColor: '#2aa8a0' }}
            >
              Create Project
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
