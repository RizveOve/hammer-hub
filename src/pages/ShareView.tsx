import { useId, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Link2, Copy, Eye, UserPlus, Trash2, ToggleLeft, Calendar } from 'lucide-react'
import { useProjects } from '@/contexts/ProjectsContext'
import ProjectSidebar from '@/components/ProjectSidebar'
import { ToastContainer, type ToastMessage } from '@/components/Toast'

interface TeamMember {
  id: string
  email: string
  role: 'Viewer' | 'Annotator' | 'Manager'
  initials: string
  color: string
}

const initialMembers: TeamMember[] = [
  { id: '1', email: 'sarah.chen@example.com', role: 'Manager', initials: 'SC', color: '#2aa8a0' },
  { id: '2', email: 'james.okafor@example.com', role: 'Annotator', initials: 'JO', color: '#7c3aed' },
  { id: '3', email: 'rita.mendez@example.com', role: 'Viewer', initials: 'RM', color: '#f97316' },
]

export default function ShareView() {
  const { id } = useParams<{ id: string }>()
  const { findProject } = useProjects()
  const project = findProject(id!)
  const baseId = useId()

  const [linkEnabled, setLinkEnabled] = useState(true)
  const [members, setMembers] = useState<TeamMember[]>(initialMembers)
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState<TeamMember['role']>('Viewer')
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  if (!project) return <div className="p-10">Project not found.</div>

  const shareUrl = `https://hub.hammermissions.com/view/abc123xyz`

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [...prev, { id: `${baseId}-${Date.now()}`, message, type }])
  }

  function copyLink() {
    navigator.clipboard.writeText(shareUrl).catch(() => {})
    addToast('Link copied to clipboard!', 'success')
  }

  function addMember() {
    if (!newEmail.trim() || !newEmail.includes('@')) {
      addToast('Please enter a valid email address', 'error')
      return
    }
    if (members.some((m) => m.email === newEmail)) {
      addToast('This email is already in the team', 'error')
      return
    }
    const initials = newEmail.slice(0, 2).toUpperCase()
    const colors = ['#2aa8a0', '#7c3aed', '#f97316', '#22c55e', '#ef4444']
    setMembers((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        email: newEmail,
        role: newRole,
        initials,
        color: colors[prev.length % colors.length],
      },
    ])
    setNewEmail('')
    addToast(`${newEmail} added as ${newRole}`, 'success')
  }

  function removeMember(memberId: string) {
    setMembers((prev) => prev.filter((m) => m.id !== memberId))
    addToast('Member removed', 'info')
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0f1f2b' }}>
      <ProjectSidebar projectId={id!} />

      <div className="flex-1 overflow-auto bg-gray-50">
        <div className="bg-white border-b border-gray-100 px-6 py-4 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">Share Project</h2>
          <p className="text-sm text-gray-500">{project.name}</p>
        </div>

        <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
          {/* Public Link Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Link2 size={18} style={{ color: '#2aa8a0' }} />
                <h3 className="font-semibold text-gray-900">Public Viewing Link</h3>
              </div>
              <button
                onClick={() => setLinkEnabled(!linkEnabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  linkEnabled ? 'bg-teal-500' : 'bg-gray-200'
                }`}
                style={linkEnabled ? { backgroundColor: '#2aa8a0' } : {}}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                    linkEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {linkEnabled ? (
              <>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 font-mono truncate">
                    {shareUrl}
                  </div>
                  <button
                    onClick={copyLink}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-white shrink-0 transition-opacity hover:opacity-90"
                    style={{ backgroundColor: '#2aa8a0' }}
                  >
                    <Copy size={13} />
                    Copy
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-4">
                  <Eye size={12} />
                  Anyone with this link can view annotations (read-only)
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">
                    Link expiry
                  </label>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-gray-400" />
                    <input
                      type="date"
                      defaultValue="2025-08-01"
                      className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="py-4 text-center text-sm text-gray-400">
                <ToggleLeft size={20} className="mx-auto mb-2 opacity-40" />
                Public link disabled. Enable to generate a shareable URL.
              </div>
            )}
          </div>

          {/* Team Members Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus size={18} style={{ color: '#1a3a4a' }} />
              <h3 className="font-semibold text-gray-900">Invite Team Members</h3>
            </div>

            {/* Add member form */}
            <div className="flex items-center gap-2 mb-5">
              <input
                type="email"
                placeholder="colleague@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addMember()}
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as TeamMember['role'])}
                className="px-2.5 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
              >
                <option value="Viewer">Viewer</option>
                <option value="Annotator">Annotator</option>
                <option value="Manager">Manager</option>
              </select>
              <button
                onClick={addMember}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity shrink-0"
                style={{ backgroundColor: '#2aa8a0' }}
              >
                + Add
              </button>
            </div>

            {/* Role descriptions */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              {[
                { role: 'Viewer', desc: 'View images & annotations', color: '#6b7280' },
                { role: 'Annotator', desc: 'Add & edit annotations', color: '#7c3aed' },
                { role: 'Manager', desc: 'Full project access', color: '#2aa8a0' },
              ].map(({ role, desc, color }) => (
                <div key={role} className="p-2 bg-gray-50 rounded-lg text-center">
                  <div className="text-xs font-semibold mb-0.5" style={{ color }}>{role}</div>
                  <div className="text-[10px] text-gray-400">{desc}</div>
                </div>
              ))}
            </div>

            {/* Members list */}
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ backgroundColor: member.color }}
                    >
                      {member.initials}
                    </div>
                    <span className="text-sm text-gray-700">{member.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      defaultValue={member.role}
                      onChange={(e) => {
                        const role = e.target.value as TeamMember['role']
                        setMembers((prev) =>
                          prev.map((m) => (m.id === member.id ? { ...m, role } : m))
                        )
                      }}
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none"
                    >
                      <option value="Viewer">Viewer</option>
                      <option value="Annotator">Annotator</option>
                      <option value="Manager">Manager</option>
                    </select>
                    <button
                      onClick={() => removeMember(member.id)}
                      className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  )
}
