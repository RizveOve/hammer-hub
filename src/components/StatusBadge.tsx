import type { ProjectStatus, Severity } from '@/data/mockData'

interface StatusBadgeProps {
  status: ProjectStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<ProjectStatus, string> = {
    'Completed (Facade Scan)': 'bg-emerald-100 text-emerald-800',
    'In Progress': 'bg-blue-100 text-blue-800',
    Processing: 'bg-amber-100 text-amber-800',
  }

  const dots: Record<ProjectStatus, string> = {
    'Completed (Facade Scan)': 'bg-emerald-500',
    'In Progress': 'bg-blue-500',
    Processing: 'bg-amber-500',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dots[status]}`} />
      {status}
    </span>
  )
}

interface SeverityBadgeProps {
  severity: Severity
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const styles: Record<Severity, string> = {
    Low: 'bg-green-100 text-green-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    High: 'bg-orange-100 text-orange-800',
    Critical: 'bg-red-100 text-red-800',
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${styles[severity]}`}>
      {severity}
    </span>
  )
}
