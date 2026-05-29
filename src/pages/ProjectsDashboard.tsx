import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Image, Tag, AlertTriangle, Calendar, Trash2 } from 'lucide-react'
import { useProjects, type LocalProject } from '@/contexts/ProjectsContext'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDate } from '@/lib/utils'
import NewProjectWizard from '@/components/NewProjectWizard'
import type { Project } from '@/data/mockData'

export default function ProjectsDashboard() {
  const { projects, deleteLocalProject } = useProjects()
  const [showWizard, setShowWizard] = useState(false)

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
            onClick={() => setShowWizard(true)}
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
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={
                (project as LocalProject).isLocal
                  ? () => deleteLocalProject(project.id)
                  : undefined
              }
            />
          ))}

          {/* Add New card */}
          <button
            onClick={() => setShowWizard(true)}
            className="flex flex-col items-center justify-center h-64 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-teal-400 hover:text-teal-500 transition-colors"
          >
            <Plus size={28} className="mb-2" />
            <span className="text-sm font-medium">New Project</span>
          </button>
        </div>
      </div>

      {showWizard && <NewProjectWizard onClose={() => setShowWizard(false)} />}
    </div>
  )
}

// ─── Project card ─────────────────────────────────────────────────────────────
function ProjectCard({
  project,
  onDelete,
}: {
  project: Project | LocalProject
  onDelete?: () => void
}) {
  const isLocal = (project as LocalProject).isLocal

  return (
    <div className="group relative bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-gray-200 transition-all duration-200">
      <Link to={`/project/${project.id}`} className="block">
        {/* Thumbnail */}
        <div className="relative h-44 overflow-hidden bg-gray-100">
          {project.thumbnail ? (
            <img
              src={project.thumbnail}
              alt={project.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <Image size={32} className="text-gray-300" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <div className="absolute bottom-3 left-3 flex items-center gap-2">
            <StatusBadge status={project.status} />
            {isLocal && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-700">
                Local
              </span>
            )}
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4">
          <h2 className="font-semibold text-gray-900 text-base mb-0.5 group-hover:text-teal-700 transition-colors">
            {project.name}
          </h2>
          <p className="text-xs text-gray-500 mb-3 truncate">{project.address}</p>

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

      {/* Delete button for local projects */}
      {onDelete && (
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            if (confirm(`Delete "${project.name}"? This cannot be undone.`)) onDelete()
          }}
          className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 hover:bg-red-500 transition-all"
          title="Delete project"
        >
          <Trash2 size={12} />
        </button>
      )}
    </div>
  )
}
