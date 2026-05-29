import { useId, useState } from 'react'
import { Crosshair, Clock, Image, ChevronRight } from 'lucide-react'
import { missionTypes } from '@/data/mockData'
import { ToastContainer, type ToastMessage } from '@/components/Toast'

interface MissionConfig {
  buildingHeight: number
  overlap: number
  altitude: number
  cameraAngle: number
  estimatedImages: number
  flightTime: number
}

export default function MissionPlanner() {
  const baseId = useId()
  const [selectedMission, setSelectedMission] = useState<string>('facade')
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const mission = missionTypes.find((m) => m.id === selectedMission)!
  const [config, setConfig] = useState<MissionConfig>(mission.defaults)

  function selectMission(id: string) {
    const m = missionTypes.find((mt) => mt.id === id)!
    setSelectedMission(id)
    setConfig(m.defaults)
  }

  function addToast(message: string, type: ToastMessage['type'] = 'info') {
    setToasts((prev) => [...prev, { id: `${baseId}-${Date.now()}`, message, type }])
  }

  function handleGenerate() {
    addToast(`Flight plan generated for ${mission.name}! ${config.estimatedImages} images, ~${config.flightTime} min`, 'success')
  }

  function handleConfigChange(field: keyof MissionConfig, value: number) {
    setConfig((prev) => {
      const next = { ...prev, [field]: value }
      next.estimatedImages = Math.round((next.buildingHeight * next.overlap * 0.4) + 200)
      next.flightTime = Math.round(next.estimatedImages / 30)
      return next
    })
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Left Panel — Mission Types */}
      <div
        className="w-72 shrink-0 flex flex-col border-r border-gray-200 overflow-y-auto"
        style={{ backgroundColor: '#1a3a4a' }}
      >
        <div className="px-4 py-4 border-b border-white/10">
          <h2 className="text-sm font-bold text-white">Mission Types</h2>
          <p className="text-xs text-white/50 mt-0.5">Select a flight pattern</p>
        </div>
        <div className="p-3 space-y-1.5">
          {missionTypes.map((mt) => (
            <button
              key={mt.id}
              onClick={() => selectMission(mt.id)}
              className={`w-full text-left px-3 py-3 rounded-lg transition-all flex items-center justify-between ${
                selectedMission === mt.id
                  ? 'text-white'
                  : 'text-white/60 hover:bg-white/5 hover:text-white/80'
              }`}
              style={
                selectedMission === mt.id
                  ? { backgroundColor: '#2aa8a0' }
                  : {}
              }
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{mt.icon}</span>
                <div>
                  <div className="text-sm font-semibold">{mt.name}</div>
                  <div className="text-xs opacity-60">{mt.subtitle}</div>
                </div>
              </div>
              <ChevronRight size={14} className="opacity-60" />
            </button>
          ))}
        </div>
      </div>

      {/* Center — Map */}
      <div className="flex-1 flex flex-col relative">
        {/* Map Placeholder */}
        <div
          className="flex-1 flex flex-col items-center justify-center"
          style={{ backgroundColor: '#e8ecef' }}
        >
          {/* Fake grid lines */}
          <svg
            className="absolute inset-0 w-full h-full opacity-30"
            style={{ pointerEvents: 'none' }}
          >
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#94a3b8" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          {/* Fake building footprint */}
          <div className="relative">
            <div
              className="w-48 h-32 rounded-lg opacity-40"
              style={{ backgroundColor: '#64748b' }}
            />
            {/* Flight path lines */}
            {selectedMission === 'roof' && (
              <svg className="absolute inset-0" width="192" height="128" style={{ opacity: 0.8 }}>
                {[20, 40, 60, 80, 100].map((y) => (
                  <line key={y} x1="0" y1={y} x2="192" y2={y} stroke="#2aa8a0" strokeWidth="1.5" strokeDasharray="4 2" />
                ))}
              </svg>
            )}
            {selectedMission === 'facade' && (
              <svg className="absolute -inset-6" width="240" height="176" style={{ opacity: 0.8 }}>
                <rect x="10" y="10" width="220" height="156" fill="none" stroke="#2aa8a0" strokeWidth="1.5" strokeDasharray="4 2" />
                <circle cx="120" cy="88" r="4" fill="#2aa8a0" />
              </svg>
            )}
          </div>

          {/* Crosshair + Label */}
          <div className="mt-6 flex flex-col items-center gap-2 relative z-10">
            <Crosshair size={32} className="text-gray-400 opacity-50" />
            <span className="text-sm font-semibold text-gray-500 bg-white/80 px-3 py-1 rounded-lg shadow-sm">
              Flight Planning Map
            </span>
            <span className="text-xs text-gray-400">
              Drop a pin or enter address to set mission area
            </span>
          </div>

          {/* Fake map tiles overlay */}
          <div className="absolute top-4 right-4 flex flex-col gap-1">
            {['Map', 'Satellite', 'Hybrid'].map((lbl) => (
              <button
                key={lbl}
                className="text-xs px-2.5 py-1 rounded bg-white shadow-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom stats bar */}
        <div
          className="flex items-center gap-6 px-6 py-3 border-t border-gray-200"
          style={{ backgroundColor: '#1a3a4a' }}
        >
          {[
            { label: 'Coverage Area', value: '0.8 ha' },
            { label: 'Waypoints', value: '42' },
            { label: 'Distance', value: '2.3 km' },
            { label: 'Battery', value: '1 pack' },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <div className="text-sm font-bold text-white">{value}</div>
              <div className="text-xs text-white/50">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel — Configuration */}
      <div className="w-80 shrink-0 border-l border-gray-200 bg-white flex flex-col overflow-y-auto">
        <div
          className="px-5 py-4 border-b border-gray-100 flex items-center gap-3"
        >
          <span className="text-2xl">{mission.icon}</span>
          <div>
            <h3 className="font-bold text-gray-900">{mission.name}</h3>
            <p className="text-xs text-gray-500">{mission.subtitle}</p>
          </div>
        </div>

        <div className="px-5 py-4 border-b border-gray-50">
          <p className="text-sm text-gray-600">{mission.description}</p>
        </div>

        <div className="px-5 py-5 space-y-4 flex-1">
          {[
            { label: 'Building Height (m)', key: 'buildingHeight' as const, min: 5, max: 500, step: 5 },
            { label: 'Image Overlap (%)', key: 'overlap' as const, min: 40, max: 95, step: 5 },
            { label: 'Flight Altitude (m)', key: 'altitude' as const, min: 10, max: 150, step: 5 },
            { label: 'Camera Angle (°)', key: 'cameraAngle' as const, min: 0, max: 90, step: 5 },
          ].map(({ label, key, min, max, step }) => (
            <div key={key}>
              <div className="flex justify-between mb-1.5">
                <label className="text-xs font-medium text-gray-700">{label}</label>
                <span className="text-xs font-bold" style={{ color: '#2aa8a0' }}>
                  {config[key]}
                  {key === 'overlap' ? '%' : key === 'cameraAngle' ? '°' : 'm'}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={config[key]}
                onChange={(e) => handleConfigChange(key, Number(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                style={{ accentColor: '#2aa8a0' }}
              />
              <div className="flex justify-between mt-0.5">
                <span className="text-[10px] text-gray-400">{min}</span>
                <span className="text-[10px] text-gray-400">{max}</span>
              </div>
            </div>
          ))}

          {/* Estimates */}
          <div
            className="rounded-lg p-4 space-y-2"
            style={{ backgroundColor: '#f0faf9', border: '1px solid #c0e8e6' }}
          >
            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">
              Estimated Mission Parameters
            </h4>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-gray-600">
                <Image size={12} />
                Images
              </span>
              <span className="text-sm font-bold" style={{ color: '#1a3a4a' }}>
                ~{config.estimatedImages.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-gray-600">
                <Clock size={12} />
                Flight Time
              </span>
              <span className="text-sm font-bold" style={{ color: '#1a3a4a' }}>
                ~{config.flightTime} min
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={handleGenerate}
            className="w-full py-3 rounded-lg text-sm font-bold text-white shadow-sm hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#2aa8a0' }}
          >
            Generate Flight Plan
          </button>
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  )
}
