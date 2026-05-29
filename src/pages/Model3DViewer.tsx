import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  Box,
  ChevronLeft,
  Grid3x3,
  AlertTriangle,
  RotateCcw,
  Layers,
  Eye,
  EyeOff,
} from 'lucide-react'
import { projects } from '@/data/mockData'
import { SeverityBadge } from '@/components/StatusBadge'

// ─── Defect marker data ────────────────────────────────────────────────────────
interface DefectMarker {
  id: number
  type: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  floor: string
  position: { x: number; y: number; z: number }
  color: string
}

const defectMarkers3D: DefectMarker[] = [
  { id: 1, type: 'Water Staining', severity: 'High',     floor: 'F3 · North',  position: { x: -2,   y: 1,   z: 0    }, color: '#f97316' },
  { id: 2, type: 'Spall',          severity: 'Critical', floor: 'F7 · South',  position: { x:  1,   y: 3,   z: 2    }, color: '#ef4444' },
  { id: 3, type: 'Crack',          severity: 'Medium',   floor: 'F5 · East',   position: { x:  2,   y: 2,   z: -0.5 }, color: '#eab308' },
  { id: 4, type: 'Corrosion',      severity: 'High',     floor: 'F10 · West',  position: { x: -2,   y: 5,   z: 1    }, color: '#f97316' },
  { id: 5, type: 'Efflorescence',  severity: 'Low',      floor: 'F2 · North',  position: { x: -0.5, y: 0.5, z: -2   }, color: '#22c55e' },
  { id: 6, type: 'Spall',          severity: 'Critical', floor: 'F12 · East',  position: { x:  2,   y: 6,   z: 0.5  }, color: '#ef4444' },
  { id: 7, type: 'Water Staining', severity: 'Medium',   floor: 'F8 · South',  position: { x: -1,   y: 4,   z: 2    }, color: '#eab308' },
  { id: 8, type: 'Crack',          severity: 'Low',      floor: 'F15 · West',  position: { x: -2,   y: 8,   z: -1   }, color: '#22c55e' },
]

// Camera presets
interface CameraPreset {
  position: [number, number, number]
  target: [number, number, number]
}
const PRESETS: Record<string, CameraPreset> = {
  Isometric: { position: [8,  6,  8 ], target: [0, 2, 0] },
  North:     { position: [0,  4, -12], target: [0, 2, 0] },
  South:     { position: [0,  4,  12], target: [0, 2, 0] },
  East:      { position: [12, 4,  0 ], target: [0, 2, 0] },
  West:      { position: [-12,4,  0 ], target: [0, 2, 0] },
  Top:       { position: [0,  18, 0  ], target: [0, 0, 0] },
}

export default function Model3DViewer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const project = projects.find((p) => p.id === id)

  const mountRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef    = useRef<THREE.Scene | null>(null)
  const cameraRef   = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const frameRef    = useRef<number>(0)

  // Refs to mesh groups so we can toggle them
  const wireframeGroupRef = useRef<THREE.Group | null>(null)
  const defectGroupRef    = useRef<THREE.Group | null>(null)
  const buildingGroupRef  = useRef<THREE.Group | null>(null)
  const sphereMeshesRef   = useRef<THREE.Mesh[]>([])

  const [showWireframe, setShowWireframe]   = useState(true)
  const [showDefects, setShowDefects]       = useState(true)
  const [exploded, setExploded]             = useState(false)
  const [highlightId, setHighlightId]       = useState<number | null>(null)
  const [tooltip, setTooltip]               = useState<{ x: number; y: number; defect: DefectMarker } | null>(null)
  const [camInfo, setCamInfo]               = useState({ azimuth: 45, elevation: 30 })

  // ── Build scene once ────────────────────────────────────────────────────────
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // Scene
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0d1117)
    scene.fog = new THREE.Fog(0x0d1117, 25, 65)
    sceneRef.current = scene

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      mount.clientWidth / mount.clientHeight,
      0.1,
      200
    )
    camera.position.set(8, 6, 8)
    camera.lookAt(0, 2, 0)
    cameraRef.current = camera

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.5)
    scene.add(ambient)

    const sun = new THREE.DirectionalLight(0xfff5e0, 1.2)
    sun.position.set(10, 20, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near = 0.5
    sun.shadow.camera.far = 80
    sun.shadow.camera.left = -15
    sun.shadow.camera.right = 15
    sun.shadow.camera.top = 15
    sun.shadow.camera.bottom = -15
    scene.add(sun)

    const fillLight = new THREE.DirectionalLight(0x4488ff, 0.3)
    fillLight.position.set(-8, 5, -8)
    scene.add(fillLight)

    // Grid floor
    const grid = new THREE.GridHelper(40, 40, 0x1a2a3a, 0x1a2a3a)
    grid.position.y = -6
    scene.add(grid)

    // Ground plane (shadow receiver)
    const groundGeo = new THREE.PlaneGeometry(40, 40)
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x0a161f })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -6
    ground.receiveShadow = true
    scene.add(ground)

    // ── Building group ────────────────────────────────────────────────────────
    const buildingGroup = new THREE.Group()
    scene.add(buildingGroup)
    buildingGroupRef.current = buildingGroup

    const mainMat = new THREE.MeshLambertMaterial({ color: 0xc8b89a })
    const darkMat = new THREE.MeshLambertMaterial({ color: 0xa09078 })
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x7ab8d4, transparent: true, opacity: 0.6 })

    // Main tower body
    const towerGeo = new THREE.BoxGeometry(4, 12, 4)
    const tower = new THREE.Mesh(towerGeo, mainMat)
    tower.position.y = 0
    tower.castShadow = true
    tower.receiveShadow = true
    buildingGroup.add(tower)

    // Window rows (glass panes as a texture-like overlay)
    for (let floor = -5; floor <= 5; floor += 1) {
      for (let col = -1; col <= 1; col++) {
        const winGeo = new THREE.BoxGeometry(0.7, 0.5, 0.05)
        // North face windows
        const winN = new THREE.Mesh(winGeo, glassMat)
        winN.position.set(col * 1.1, floor, -2.02)
        buildingGroup.add(winN)
        // South face windows
        const winS = new THREE.Mesh(winGeo, glassMat)
        winS.position.set(col * 1.1, floor, 2.02)
        buildingGroup.add(winS)
        // East face windows
        const winEGeo = new THREE.BoxGeometry(0.05, 0.5, 0.7)
        const winE = new THREE.Mesh(winEGeo, glassMat)
        winE.position.set(2.02, floor, col * 1.1)
        buildingGroup.add(winE)
        // West face windows
        const winW = new THREE.Mesh(winEGeo, glassMat)
        winW.position.set(-2.02, floor, col * 1.1)
        buildingGroup.add(winW)
      }
    }

    // Roof parapet
    const parapetGeo = new THREE.BoxGeometry(4.2, 0.4, 4.2)
    const parapet = new THREE.Mesh(parapetGeo, darkMat)
    parapet.position.y = 6.2
    parapet.castShadow = true
    buildingGroup.add(parapet)

    // HVAC units on roof
    const hvacPositions = [[-1, 1], [1, -1], [0, 0.8]] as const
    hvacPositions.forEach(([hx, hz]) => {
      const hvacGeo = new THREE.BoxGeometry(1, 0.5, 1)
      const hvac = new THREE.Mesh(hvacGeo, darkMat)
      hvac.position.set(hx, 6.65, hz)
      hvac.castShadow = true
      buildingGroup.add(hvac)
    })
    // Antenna
    const antGeo = new THREE.CylinderGeometry(0.05, 0.05, 2, 8)
    const ant = new THREE.Mesh(antGeo, new THREE.MeshLambertMaterial({ color: 0x888888 }))
    ant.position.set(0, 7.9, 0)
    buildingGroup.add(ant)

    // Podium base
    const podiumGeo = new THREE.BoxGeometry(5, 1.5, 5)
    const podium = new THREE.Mesh(podiumGeo, darkMat)
    podium.position.y = -6.75
    podium.castShadow = true
    podium.receiveShadow = true
    buildingGroup.add(podium)

    // ── Wireframe overlay ─────────────────────────────────────────────────────
    const wireframeGroup = new THREE.Group()
    scene.add(wireframeGroup)
    wireframeGroupRef.current = wireframeGroup

    const wireMat = new THREE.LineBasicMaterial({ color: 0x2aa8a0, transparent: true, opacity: 0.55 })
    const addWireframe = (geo: THREE.BufferGeometry, pos: [number, number, number]) => {
      const edges = new THREE.EdgesGeometry(geo)
      const line = new THREE.LineSegments(edges, wireMat)
      line.position.set(...pos)
      wireframeGroup.add(line)
    }
    addWireframe(towerGeo,  [0, 0, 0])
    addWireframe(parapetGeo, [0, 6.2, 0])
    addWireframe(podiumGeo,  [0, -6.75, 0])

    // ── Defect spheres ────────────────────────────────────────────────────────
    const defectGroup = new THREE.Group()
    scene.add(defectGroup)
    defectGroupRef.current = defectGroup
    sphereMeshesRef.current = []

    defectMarkers3D.forEach((d) => {
      const geo = new THREE.SphereGeometry(0.28, 16, 16)
      const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(d.color) })
      const sphere = new THREE.Mesh(geo, mat)
      sphere.position.set(d.position.x, d.position.y, d.position.z)
      sphere.userData = { defectId: d.id }
      sphere.castShadow = true
      defectGroup.add(sphere)
      sphereMeshesRef.current.push(sphere)

      // Glow ring
      const ringGeo = new THREE.RingGeometry(0.3, 0.45, 24)
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(d.color),
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
      })
      const ring = new THREE.Mesh(ringGeo, ringMat)
      ring.position.copy(sphere.position)
      ring.userData = { isRing: true }
      defectGroup.add(ring)
    })

    // ── OrbitControls ─────────────────────────────────────────────────────────
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 2, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 4
    controls.maxDistance = 40
    controls.maxPolarAngle = Math.PI / 2 + 0.1
    controlsRef.current = controls

    // ── Animation loop ────────────────────────────────────────────────────────
    let t = 0
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate)
      t += 0.016

      // Slow auto-rotate (stop when user is interacting)
      if (!controls.autoRotate) {
        buildingGroup.rotation.y += 0.002
        wireframeGroup.rotation.y = buildingGroup.rotation.y
        defectGroup.rotation.y = buildingGroup.rotation.y
      }

      // Pulse highlight sphere
      sphereMeshesRef.current.forEach((s) => {
        if (s.userData.defectId === highlightIdRef.current) {
          const scale = 1 + Math.sin(t * 4) * 0.25
          s.scale.setScalar(scale)
        } else {
          s.scale.setScalar(1)
        }
      })

      // Ring billboarding
      defectGroup.children.forEach((child) => {
        if (child.userData.isRing) {
          child.quaternion.copy(camera.quaternion)
        }
      })

      controls.update()

      // Live camera info
      const pos = camera.position
      const azimuth = Math.round(Math.atan2(pos.x, pos.z) * (180 / Math.PI))
      const elevation = Math.round(Math.asin(pos.y / pos.length()) * (180 / Math.PI))
      setCamInfo({ azimuth, elevation })

      renderer.render(scene, camera)
    }
    animate()

    // ── Resize handler ────────────────────────────────────────────────────────
    const onResize = () => {
      if (!mount) return
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(frameRef.current)
      controls.dispose()
      renderer.dispose()
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement)
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep highlight ref in sync without re-running effect
  const highlightIdRef = useRef<number | null>(null)
  useEffect(() => { highlightIdRef.current = highlightId }, [highlightId])

  // ── Toggle wireframe ────────────────────────────────────────────────────────
  useEffect(() => {
    if (wireframeGroupRef.current) {
      wireframeGroupRef.current.visible = showWireframe
    }
  }, [showWireframe])

  // ── Toggle defect spheres ───────────────────────────────────────────────────
  useEffect(() => {
    if (defectGroupRef.current) {
      defectGroupRef.current.visible = showDefects
    }
  }, [showDefects])

  // ── Exploded view ───────────────────────────────────────────────────────────
  useEffect(() => {
    const group = buildingGroupRef.current
    if (!group) return
    group.children.forEach((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const pos = child.position
      if (exploded) {
        child.userData.origX = pos.x
        child.userData.origZ = pos.z
        pos.x += pos.x * 0.5
        pos.z += pos.z * 0.5
      } else if (child.userData.origX !== undefined) {
        pos.x = child.userData.origX
        pos.z = child.userData.origZ
      }
    })
  }, [exploded])

  // ── Camera preset animation ─────────────────────────────────────────────────
  const goToPreset = useCallback((name: string) => {
    const preset = PRESETS[name]
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls || !preset) return

    const startPos = camera.position.clone()
    const startTarget = controls.target.clone()
    const endPos = new THREE.Vector3(...preset.position)
    const endTarget = new THREE.Vector3(...preset.target)
    const duration = 800
    const start = performance.now()

    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const ease = 1 - Math.pow(1 - t, 3) // cubic ease-out
      camera.position.lerpVectors(startPos, endPos, ease)
      controls.target.lerpVectors(startTarget, endTarget, ease)
      controls.update()
      if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [])

  // ── Raycasting for hover tooltip ────────────────────────────────────────────
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const mount = mountRef.current
    const camera = cameraRef.current
    const defectGroup = defectGroupRef.current
    if (!mount || !camera || !defectGroup) return

    const rect = mount.getBoundingClientRect()
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(mouse, camera)

    const spheres = sphereMeshesRef.current
    const hits = raycaster.intersectObjects(spheres)
    if (hits.length > 0) {
      const hit = hits[0].object as THREE.Mesh
      const defectId = hit.userData.defectId as number
      const defect = defectMarkers3D.find((d) => d.id === defectId)
      if (defect) {
        setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, defect })
        mount.style.cursor = 'pointer'
        return
      }
    }
    setTooltip(null)
    mount.style.cursor = 'default'
  }, [])

  const handleMouseLeave = useCallback(() => {
    setTooltip(null)
  }, [])

  if (!project) return <div className="p-10">Project not found.</div>

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0d1117' }}>
      {/* ── Left Panel ─────────────────────────────────────────────────────── */}
      <div
        className="w-60 shrink-0 flex flex-col border-r overflow-y-auto"
        style={{ backgroundColor: '#0f2030', borderColor: '#1a3a4a' }}
      >
        {/* Panel Header */}
        <div className="px-4 py-4 border-b" style={{ borderColor: '#1a3a4a' }}>
          <div className="flex items-center gap-2 mb-0.5">
            <Box size={16} style={{ color: '#2aa8a0' }} />
            <span className="text-sm font-bold text-white">3D Model</span>
          </div>
          <div className="text-xs text-white/40 truncate">{project.name}</div>
        </div>

        {/* Model Info */}
        <div className="px-4 py-4 border-b space-y-2" style={{ borderColor: '#1a3a4a' }}>
          <div className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-3">
            Model Info
          </div>
          {[
            { label: 'Quality',   value: 'High (1.2M polygons)' },
            { label: 'Capture',   value: project.inspectionDate },
            { label: 'Processed', value: '18 min' },
            { label: 'Coverage',  value: '94%' },
            { label: 'Status',    value: '✅ Complete' },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-white/40 shrink-0">{label}</span>
              <span className="text-xs text-white/80 text-right truncate">{value}</span>
            </div>
          ))}
        </div>

        {/* Defects on Model */}
        <div className="px-4 py-4 border-b flex-1" style={{ borderColor: '#1a3a4a' }}>
          <div className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-3">
            Defects on Model
          </div>
          <div className="space-y-1.5">
            {defectMarkers3D.map((d) => {
              const isHighlighted = highlightId === d.id
              return (
                <button
                  key={d.id}
                  onClick={() => {
                    setHighlightId(isHighlighted ? null : d.id)
                    // Fly camera toward the defect
                    const cam = cameraRef.current
                    const ctrl = controlsRef.current
                    if (cam && ctrl) {
                      const target = new THREE.Vector3(d.position.x, d.position.y, d.position.z)
                      const dir = cam.position.clone().sub(target).normalize().multiplyScalar(6)
                      const newPos = target.clone().add(dir)
                      const startPos = cam.position.clone()
                      const startTarget = ctrl.target.clone()
                      const duration = 600
                      const start = performance.now()
                      const step = (now: number) => {
                        const t = Math.min((now - start) / duration, 1)
                        const ease = 1 - Math.pow(1 - t, 3)
                        cam.position.lerpVectors(startPos, newPos, ease)
                        ctrl.target.lerpVectors(startTarget, target, ease)
                        ctrl.update()
                        if (t < 1) requestAnimationFrame(step)
                      }
                      requestAnimationFrame(step)
                    }
                  }}
                  className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    isHighlighted ? 'bg-white/10' : 'hover:bg-white/5'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 mt-0.5"
                    style={{ backgroundColor: d.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white/80 font-medium truncate">{d.type}</div>
                    <div className="text-[10px] text-white/40">{d.floor}</div>
                  </div>
                  <SeverityBadge severity={d.severity} />
                </button>
              )
            })}
          </div>
        </div>

        {/* View Presets */}
        <div className="px-4 py-4">
          <div className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-3">
            View Presets
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {Object.keys(PRESETS).map((name) => (
              <button
                key={name}
                onClick={() => goToPreset(name)}
                className="px-2 py-1.5 rounded text-xs font-medium text-white/70 border border-white/10 hover:bg-white/10 hover:text-white transition-colors"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main 3D Canvas Area ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Toolbar */}
        <div
          className="flex items-center justify-between px-4 h-12 shrink-0 border-b z-10"
          style={{
            backgroundColor: 'rgba(15, 32, 48, 0.92)',
            backdropFilter: 'blur(8px)',
            borderColor: '#1a3a4a',
          }}
        >
          {/* Left: back + title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/project/${id}`)}
              className="flex items-center gap-1.5 text-white/60 hover:text-white text-sm transition-colors"
            >
              <ChevronLeft size={15} />
              Image View
            </button>
            <span className="text-white/20">·</span>
            <span className="text-sm font-semibold text-white/80 truncate max-w-xs">
              {project.name}
            </span>
          </div>

          {/* Right: toolbar buttons */}
          <div className="flex items-center gap-2">
            <ToolbarButton
              active={showWireframe}
              onClick={() => setShowWireframe((v) => !v)}
              icon={<Grid3x3 size={13} />}
              label="Wireframe"
            />
            <ToolbarButton
              active={showDefects}
              onClick={() => setShowDefects((v) => !v)}
              icon={showDefects ? <Eye size={13} /> : <EyeOff size={13} />}
              label="Defects"
            />
            <ToolbarButton
              active={exploded}
              onClick={() => setExploded((v) => !v)}
              icon={<Layers size={13} />}
              label="Exploded"
            />
            <button
              onClick={() => goToPreset('Isometric')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-white/60 border border-white/10 hover:bg-white/10 hover:text-white transition-colors"
            >
              <RotateCcw size={12} />
              Reset Camera
            </button>
            <button
              onClick={() => navigate(`/project/${id}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white transition-colors"
              style={{ backgroundColor: '#2aa8a0' }}
            >
              2D
            </button>
          </div>
        </div>

        {/* Canvas mount */}
        <div
          ref={mountRef}
          className="flex-1 relative"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />

        {/* Hover Tooltip */}
        {tooltip && (
          <div
            className="absolute pointer-events-none z-20 fade-in"
            style={{ left: tooltip.x + 14, top: tooltip.y - 10 }}
          >
            <div
              className="px-3 py-2 rounded-lg shadow-xl text-xs"
              style={{ backgroundColor: '#0f2030', border: '1px solid #2aa8a0', minWidth: 140 }}
            >
              <div className="font-bold text-white mb-1">{tooltip.defect.type}</div>
              <div className="text-white/60 mb-1">{tooltip.defect.floor}</div>
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: tooltip.defect.color }}
                />
                <span className="text-white/80">{tooltip.defect.severity}</span>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Status Bar */}
        <div
          className="flex items-center justify-between px-4 py-2 text-xs shrink-0 border-t"
          style={{
            backgroundColor: 'rgba(15, 32, 48, 0.92)',
            borderColor: '#1a3a4a',
            color: '#8aa0b0',
          }}
        >
          <span>Drag to rotate · Scroll to zoom · Right-click to pan</span>
          <span style={{ color: '#4a6070' }}>
            1,247,832 vertices · 2,491,204 faces
          </span>
          <span>
            Azimuth: {camInfo.azimuth}° · Elevation: {camInfo.elevation}°
          </span>
        </div>
      </div>

      {/* Defect count badge overlay */}
      <div
        className="absolute top-16 right-4 pointer-events-none z-10 text-right"
      >
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
          style={{ backgroundColor: 'rgba(15,32,48,0.9)', border: '1px solid #1a3a4a', color: '#2aa8a0' }}
        >
          <AlertTriangle size={12} />
          {defectMarkers3D.length} defects mapped
        </div>
      </div>
    </div>
  )
}

// ── Small toolbar button helper ───────────────────────────────────────────────
function ToolbarButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors"
      style={
        active
          ? { backgroundColor: '#2aa8a020', borderColor: '#2aa8a0', color: '#2aa8a0' }
          : { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }
      }
    >
      {icon}
      {label}
    </button>
  )
}
