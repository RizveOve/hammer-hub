import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js'
import { USDZLoader } from 'three/examples/jsm/loaders/USDZLoader.js'
import {
  Box, Grid3x3, RotateCcw, Layers, Eye, EyeOff,
  MapPin, X, Trash2, ChevronDown,
} from 'lucide-react'
import { SeverityBadge } from '@/components/StatusBadge'
import ProjectSidebar from '@/components/ProjectSidebar'
import { useProjects, type LocalProject } from '@/contexts/ProjectsContext'
import { getBlobURL } from '@/store/db'
import type { DefectType, Severity } from '@/data/mockData'

// ─── Types ────────────────────────────────────────────────────────────────────
interface ThreeDAnnotation {
  id: string
  position: { x: number; y: number; z: number }
  type: DefectType
  severity: Severity
  notes: string
  date: string
}

// ─── Constants ────────────────────────────────────────────────────────────────
const SEVERITY_COLORS: Record<Severity, string> = {
  Low: '#22c55e',
  Medium: '#eab308',
  High: '#f97316',
  Critical: '#ef4444',
}

const DEFECT_TYPES: DefectType[] = [
  'Water Staining', 'Spall', 'Crack',
  'Efflorescence', 'Corrosion', 'Vegetation Growth',
]

const SEVERITIES: Severity[] = ['Low', 'Medium', 'High', 'Critical']

function annStorageKey(projectId: string) {
  return `hh-3d-ann-${projectId}`
}

// ─── Camera presets ────────────────────────────────────────────────────────────
interface CameraPreset { position: [number, number, number]; target: [number, number, number] }
const PRESETS: Record<string, CameraPreset> = {
  Isometric: { position: [8,  6,  8],  target: [0, 2, 0] },
  North:     { position: [0,  4, -12], target: [0, 2, 0] },
  South:     { position: [0,  4,  12], target: [0, 2, 0] },
  East:      { position: [12, 4,  0],  target: [0, 2, 0] },
  West:      { position: [-12,4,  0],  target: [0, 2, 0] },
  Top:       { position: [0,  18, 0],  target: [0, 0, 0] },
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function Model3DViewer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { findProject } = useProjects()
  const project = findProject(id!)
  const isLocal = project ? (project as LocalProject).isLocal : false
  const hasUploadedModel = isLocal && (project as LocalProject).hasModel
  const modelExtension = isLocal
    ? ((project as LocalProject).modelExtension ?? 'glb')
    : 'glb'

  // ── Three.js refs ─────────────────────────────────────────────────────────
  const mountRef         = useRef<HTMLDivElement>(null)
  const rendererRef      = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef         = useRef<THREE.Scene | null>(null)
  const cameraRef        = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef      = useRef<OrbitControls | null>(null)
  const frameRef         = useRef<number>(0)
  const wireframeGroupRef= useRef<THREE.Group | null>(null)
  const buildingGroupRef = useRef<THREE.Group | null>(null)
  const annotationMeshes = useRef<Map<string, THREE.Mesh>>(new Map())
  const pendingMeshRef   = useRef<THREE.Mesh | null>(null)
  const selectedIdRef    = useRef<string | null>(null)

  // ── UI state ─────────────────────────────────────────────────────────────
  const [showWireframe, setShowWireframe]   = useState(true)
  const [showAnnotations, setShowAnnotations] = useState(true)
  const [exploded, setExploded]             = useState(false)
  const [modelLoadState, setModelLoadState] = useState<'idle'|'loading'|'loaded'|'error'>('idle')
  const [modelError, setModelError]         = useState<string | null>(null)
  const [camInfo, setCamInfo]               = useState({ azimuth: 45, elevation: 30 })

  // ── Annotation state ───────────────────────────────────────────────────────
  const [annotations3D, setAnnotations3D]   = useState<ThreeDAnnotation[]>([])
  const [markingMode, setMarkingMode]       = useState(false)
  const [pendingPos, setPendingPos]         = useState<THREE.Vector3 | null>(null)
  const [selectedId, setSelectedId]         = useState<string | null>(null)
  const [showForm, setShowForm]             = useState(false)
  const [formType, setFormType]             = useState<DefectType>('Water Staining')
  const [formSeverity, setFormSeverity]     = useState<Severity>('Medium')
  const [formNotes, setFormNotes]           = useState('')
  const [tooltip, setTooltip]              = useState<{
    x: number; y: number; ann: ThreeDAnnotation
  } | null>(null)

  // ── Build Three.js scene ─────────────────────────────────────────────────
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0d1117)
    scene.fog = new THREE.Fog(0x0d1117, 25, 65)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.1, 200)
    camera.position.set(8, 6, 8)
    camera.lookAt(0, 2, 0)
    cameraRef.current = camera

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.5))
    const sun = new THREE.DirectionalLight(0xfff5e0, 1.2)
    sun.position.set(10, 20, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { near: 0.5, far: 80, left: -15, right: 15, top: 15, bottom: -15 })
    scene.add(sun)
    const fill = new THREE.DirectionalLight(0x4488ff, 0.3)
    fill.position.set(-8, 5, -8)
    scene.add(fill)

    // Grid + ground
    const grid = new THREE.GridHelper(40, 40, 0x1a2a3a, 0x1a2a3a)
    grid.position.y = -6
    scene.add(grid)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshLambertMaterial({ color: 0x0a161f })
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -6
    ground.receiveShadow = true
    scene.add(ground)

    // Fake building (replaced when GLTF/OBJ is loaded)
    const buildingGroup = new THREE.Group()
    scene.add(buildingGroup)
    buildingGroupRef.current = buildingGroup

    const mainMat = new THREE.MeshLambertMaterial({ color: 0xc8b89a })
    const darkMat = new THREE.MeshLambertMaterial({ color: 0xa09078 })
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x7ab8d4, transparent: true, opacity: 0.6 })

    const tower = new THREE.Mesh(new THREE.BoxGeometry(4, 12, 4), mainMat)
    tower.castShadow = true; tower.receiveShadow = true
    buildingGroup.add(tower)

    for (let floor = -5; floor <= 5; floor++) {
      for (let col = -1; col <= 1; col++) {
        const wh = new THREE.BoxGeometry(0.7, 0.5, 0.05)
        const wv = new THREE.BoxGeometry(0.05, 0.5, 0.7)
        const wN = new THREE.Mesh(wh, glassMat); wN.position.set(col * 1.1, floor, -2.02); buildingGroup.add(wN)
        const wS = new THREE.Mesh(wh, glassMat); wS.position.set(col * 1.1, floor,  2.02); buildingGroup.add(wS)
        const wE = new THREE.Mesh(wv, glassMat); wE.position.set( 2.02, floor, col * 1.1); buildingGroup.add(wE)
        const wW = new THREE.Mesh(wv, glassMat); wW.position.set(-2.02, floor, col * 1.1); buildingGroup.add(wW)
      }
    }

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 4.2), darkMat)
    parapet.position.y = 6.2; parapet.castShadow = true; buildingGroup.add(parapet)

    ;([[-1, 1], [1, -1], [0, 0.8]] as const).forEach(([hx, hz]) => {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), darkMat)
      hvac.position.set(hx, 6.65, hz); hvac.castShadow = true; buildingGroup.add(hvac)
    })
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2, 8),
      new THREE.MeshLambertMaterial({ color: 0x888888 })
    )
    ant.position.set(0, 7.9, 0); buildingGroup.add(ant)

    const podium = new THREE.Mesh(new THREE.BoxGeometry(5, 1.5, 5), darkMat)
    podium.position.y = -6.75; podium.castShadow = true; podium.receiveShadow = true
    buildingGroup.add(podium)

    // Wireframe
    const wireframeGroup = new THREE.Group()
    scene.add(wireframeGroup)
    wireframeGroupRef.current = wireframeGroup
    const wireMat = new THREE.LineBasicMaterial({ color: 0x2aa8a0, transparent: true, opacity: 0.55 })
    const addWire = (geo: THREE.BufferGeometry, pos: [number, number, number]) => {
      const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat)
      line.position.set(...pos)
      wireframeGroup.add(line)
    }
    addWire(new THREE.BoxGeometry(4, 12, 4),   [0, 0, 0])
    addWire(new THREE.BoxGeometry(4.2, 0.4, 4.2), [0, 6.2, 0])
    addWire(new THREE.BoxGeometry(5, 1.5, 5),  [0, -6.75, 0])

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 2, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 4
    controls.maxDistance = 40
    controls.maxPolarAngle = Math.PI / 2 + 0.1
    controlsRef.current = controls

    // Animation loop
    let t = 0
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate)
      t += 0.016

      // Pulse selected annotation
      annotationMeshes.current.forEach((mesh, annId) => {
        if (annId === selectedIdRef.current) {
          mesh.scale.setScalar(1 + Math.sin(t * 4) * 0.3)
        } else {
          mesh.scale.setScalar(1)
        }
      })

      controls.update()

      const pos = camera.position
      const az = Math.round(Math.atan2(pos.x, pos.z) * (180 / Math.PI))
      const el = Math.round(Math.asin(Math.max(-1, Math.min(1, pos.y / pos.length()))) * (180 / Math.PI))
      setCamInfo({ azimuth: az, elevation: el })

      renderer.render(scene, camera)
    }
    animate()

    const onResize = () => {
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
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Upload model loader ─────────────────────────────────────────────────
  useEffect(() => {
    if (!hasUploadedModel || !id) return
    let objectUrl: string | null = null

    const load = async () => {
      await new Promise((r) => setTimeout(r, 100))
      const scene = sceneRef.current
      if (!scene) return

      setModelLoadState('loading'); setModelError(null)
      objectUrl = await getBlobURL(`${id}/model`)
      if (!objectUrl) {
        setModelLoadState('error')
        setModelError('Model not found. Try re-uploading.')
        return
      }

      if (buildingGroupRef.current)  scene.remove(buildingGroupRef.current)
      if (wireframeGroupRef.current) scene.remove(wireframeGroupRef.current)

      function place(obj: THREE.Object3D) {
        const box = new THREE.Box3().setFromObject(obj)
        const size = box.getSize(new THREE.Vector3())
        const max = Math.max(size.x, size.y, size.z)
        if (max > 0) {
          const s = 10 / max
          obj.scale.setScalar(s)
          obj.position.sub(box.getCenter(new THREE.Vector3()).multiplyScalar(s))
        }
        obj.traverse((c) => {
          const m = c as THREE.Mesh
          if (m.isMesh) {
            m.castShadow = true; m.receiveShadow = true
            if (!m.material || (m.material as THREE.Material).type === 'MeshBasicMaterial')
              m.material = new THREE.MeshLambertMaterial({ color: 0xc8c8b4, side: THREE.DoubleSide })
          }
        })
        scene.add(obj)
        buildingGroupRef.current = obj as unknown as THREE.Group
        setModelLoadState('loaded')
      }

      const ext = modelExtension.toLowerCase()
      const onErr = (e: unknown) => { setModelLoadState('error'); setModelError(String(e)) }

      try {
        if (ext === 'obj')        new OBJLoader().load(objectUrl, place, undefined, onErr)
        else if (ext === 'ply')   new PLYLoader().load(objectUrl, (geo) => {
          geo.computeVertexNormals()
          const mat = new THREE.MeshLambertMaterial({ color: 0xc8c8b4, vertexColors: !!geo.attributes.color, side: THREE.DoubleSide })
          const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); place(g)
        }, undefined, onErr)
        else if (ext === 'usdz')  new USDZLoader().load(objectUrl, place, undefined, onErr)
        else                      new GLTFLoader().load(objectUrl, (g) => place(g.scene), undefined, onErr)
      } catch (e) { onErr(e) }
    }

    load()
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [hasUploadedModel, id, modelExtension]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load annotations from localStorage ─────────────────────────────────
  useEffect(() => {
    if (!id) return
    try {
      const raw = localStorage.getItem(annStorageKey(id))
      if (raw) setAnnotations3D(JSON.parse(raw) as ThreeDAnnotation[])
    } catch {}
  }, [id])

  // ── Sync annotation spheres with state ───────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const map = annotationMeshes.current

    // Remove deleted
    map.forEach((mesh, annId) => {
      if (!annotations3D.find((a) => a.id === annId)) {
        scene.remove(mesh)
        map.delete(annId)
      }
    })

    // Add new
    annotations3D.forEach((ann) => {
      if (map.has(ann.id)) return
      const color = SEVERITY_COLORS[ann.severity]
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 16, 16),
        new THREE.MeshLambertMaterial({ color: new THREE.Color(color) })
      )
      mesh.position.set(ann.position.x, ann.position.y, ann.position.z)
      mesh.userData.annotationId = ann.id
      mesh.castShadow = true
      scene.add(mesh)
      map.set(ann.id, mesh)
    })
  }, [annotations3D])

  // ── Show/hide annotation spheres ─────────────────────────────────────────
  useEffect(() => {
    annotationMeshes.current.forEach((m) => { m.visible = showAnnotations })
  }, [showAnnotations])

  // ── Disable orbit controls in marking mode ───────────────────────────────
  useEffect(() => {
    if (controlsRef.current) controlsRef.current.enabled = !markingMode
  }, [markingMode])

  // ── Pending position sphere ──────────────────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    if (pendingMeshRef.current) { scene.remove(pendingMeshRef.current); pendingMeshRef.current = null }
    if (pendingPos) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 16, 16),
        new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, emissive: 0x444444 })
      )
      mesh.position.set(pendingPos.x, pendingPos.y, pendingPos.z)
      scene.add(mesh)
      pendingMeshRef.current = mesh
    }
  }, [pendingPos])

  // ── Wireframe toggle ─────────────────────────────────────────────────────
  useEffect(() => {
    if (wireframeGroupRef.current) wireframeGroupRef.current.visible = showWireframe
  }, [showWireframe])

  // ── Exploded view ────────────────────────────────────────────────────────
  useEffect(() => {
    const g = buildingGroupRef.current
    if (!g) return
    g.children.forEach((c) => {
      if (!(c instanceof THREE.Mesh)) return
      if (exploded) {
        c.userData.ox = c.position.x; c.userData.oz = c.position.z
        c.position.x += c.position.x * 0.5; c.position.z += c.position.z * 0.5
      } else if (c.userData.ox !== undefined) {
        c.position.x = c.userData.ox; c.position.z = c.userData.oz
      }
    })
  }, [exploded])

  // ── Keep selectedId ref in sync (used in animation loop) ─────────────────
  useEffect(() => { selectedIdRef.current = selectedId }, [selectedId])

  // ── Camera preset ─────────────────────────────────────────────────────────
  const goToPreset = useCallback((name: string) => {
    const preset = PRESETS[name]
    const camera = cameraRef.current; const controls = controlsRef.current
    if (!camera || !controls || !preset) return
    const startPos = camera.position.clone(); const startTarget = controls.target.clone()
    const endPos = new THREE.Vector3(...preset.position); const endTarget = new THREE.Vector3(...preset.target)
    const dur = 800; const start = performance.now()
    const step = (now: number) => {
      const t = Math.min((now - start) / dur, 1)
      const e = 1 - Math.pow(1 - t, 3)
      camera.position.lerpVectors(startPos, endPos, e)
      controls.target.lerpVectors(startTarget, endTarget, e)
      controls.update()
      if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [])

  // ── Fly camera to annotation ──────────────────────────────────────────────
  const flyToAnnotation = useCallback((ann: ThreeDAnnotation) => {
    const cam = cameraRef.current; const ctrl = controlsRef.current
    if (!cam || !ctrl) return
    const target = new THREE.Vector3(ann.position.x, ann.position.y, ann.position.z)
    const dir = cam.position.clone().sub(target).normalize().multiplyScalar(5)
    const newPos = target.clone().add(dir)
    const startPos = cam.position.clone(); const startTarget = ctrl.target.clone()
    const dur = 600; const start = performance.now()
    const step = (now: number) => {
      const t = Math.min((now - start) / dur, 1); const e = 1 - Math.pow(1 - t, 3)
      cam.position.lerpVectors(startPos, newPos, e); ctrl.target.lerpVectors(startTarget, target, e)
      ctrl.update(); if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [])

  // ── Canvas click — place annotation marker ────────────────────────────────
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const mount = mountRef.current; const camera = cameraRef.current
    if (!mount || !camera) return

    if (!markingMode) {
      // In normal mode: click on annotation sphere to select it
      const rect = mount.getBoundingClientRect()
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      )
      const ray = new THREE.Raycaster()
      ray.setFromCamera(mouse, camera)
      const spheres = Array.from(annotationMeshes.current.values())
      const hits = ray.intersectObjects(spheres)
      if (hits.length > 0) {
        const annId = (hits[0].object as THREE.Mesh).userData.annotationId as string
        setSelectedId((prev) => (prev === annId ? null : annId))
      } else {
        setSelectedId(null)
      }
      return
    }

    // Marking mode: raycast against the building model
    const building = buildingGroupRef.current
    if (!building) return

    const rect = mount.getBoundingClientRect()
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    )
    const ray = new THREE.Raycaster()
    ray.setFromCamera(mouse, camera)

    const meshes: THREE.Mesh[] = []
    building.traverse((c) => { if ((c as THREE.Mesh).isMesh) meshes.push(c as THREE.Mesh) })

    const hits = ray.intersectObjects(meshes, true)
    if (hits.length > 0) {
      setPendingPos(hits[0].point.clone())
      setFormType('Water Staining'); setFormSeverity('Medium'); setFormNotes('')
      setShowForm(true)
    }
  }, [markingMode])

  // ── Hover tooltip ─────────────────────────────────────────────────────────
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const mount = mountRef.current; const camera = cameraRef.current
    if (!mount || !camera) return

    if (markingMode) {
      mount.style.cursor = 'crosshair'; setTooltip(null); return
    }

    const rect = mount.getBoundingClientRect()
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    )
    const ray = new THREE.Raycaster()
    ray.setFromCamera(mouse, camera)
    const spheres = Array.from(annotationMeshes.current.values())
    const hits = ray.intersectObjects(spheres)
    if (hits.length > 0) {
      const annId = (hits[0].object as THREE.Mesh).userData.annotationId as string
      const ann = annotations3D.find((a) => a.id === annId)
      if (ann) {
        setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, ann })
        mount.style.cursor = 'pointer'; return
      }
    }
    setTooltip(null); mount.style.cursor = 'default'
  }, [markingMode, annotations3D])

  const handleMouseLeave = useCallback(() => { setTooltip(null) }, [])

  // ── Annotation CRUD ──────────────────────────────────────────────────────
  function saveAnnotation() {
    if (!pendingPos || !id) return
    const ann: ThreeDAnnotation = {
      id: `ann3d-${Date.now()}`,
      position: { x: pendingPos.x, y: pendingPos.y, z: pendingPos.z },
      type: formType, severity: formSeverity, notes: formNotes,
      date: new Date().toISOString().split('T')[0],
    }
    const updated = [...annotations3D, ann]
    setAnnotations3D(updated)
    localStorage.setItem(annStorageKey(id), JSON.stringify(updated))
    setShowForm(false); setPendingPos(null); setMarkingMode(false)
    setSelectedId(ann.id)
  }

  function deleteAnnotation(annId: string) {
    const updated = annotations3D.filter((a) => a.id !== annId)
    setAnnotations3D(updated)
    if (id) localStorage.setItem(annStorageKey(id), JSON.stringify(updated))
    const scene = sceneRef.current
    const mesh = annotationMeshes.current.get(annId)
    if (scene && mesh) scene.remove(mesh)
    annotationMeshes.current.delete(annId)
    if (selectedId === annId) setSelectedId(null)
  }

  function cancelForm() {
    setShowForm(false); setPendingPos(null); setMarkingMode(false)
  }

  if (!project) return (
    <div className="flex h-screen items-center justify-center" style={{ backgroundColor: '#0d1117' }}>
      <p className="text-white/40">Project not found.</p>
    </div>
  )

  const selectedAnn = annotations3D.find((a) => a.id === selectedId)

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0d1117' }}>
      <ProjectSidebar projectId={id!} />

      {/* ── Left Panel ──────────────────────────────────────────────────────── */}
      <div className="w-60 shrink-0 flex flex-col border-r overflow-y-auto" style={{ backgroundColor: '#0f2030', borderColor: '#1a3a4a' }}>
        {/* Header */}
        <div className="px-4 py-4 border-b" style={{ borderColor: '#1a3a4a' }}>
          <div className="flex items-center gap-2 mb-0.5">
            <Box size={16} style={{ color: '#2aa8a0' }} />
            <span className="text-sm font-bold text-white">3D Model</span>
          </div>
          <div className="text-xs text-white/40 truncate">{project.name}</div>
        </div>

        {/* Model info */}
        <div className="px-4 py-4 border-b space-y-2" style={{ borderColor: '#1a3a4a' }}>
          <div className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-2">Model Info</div>
          {[
            { label: 'Capture', value: project.inspectionDate },
            { label: 'Drone',   value: project.droneModel },
            { label: 'Images',  value: project.imageCount.toLocaleString() },
            { label: 'Format',  value: hasUploadedModel ? modelExtension.toUpperCase() : 'Demo' },
            { label: 'Status',  value: modelLoadState === 'loaded' ? '✅ Loaded' : modelLoadState === 'loading' ? '⏳ Loading…' : modelLoadState === 'error' ? '❌ Error' : '✅ Ready' },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-white/40 shrink-0">{label}</span>
              <span className="text-xs text-white/80 text-right truncate">{value}</span>
            </div>
          ))}
        </div>

        {/* Annotations list */}
        <div className="px-4 py-4 border-b flex-1" style={{ borderColor: '#1a3a4a' }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold text-white/40 uppercase tracking-widest">
              Annotations ({annotations3D.length})
            </span>
            <button
              onClick={() => { setMarkingMode(true); setShowForm(false); setPendingPos(null) }}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold transition-colors"
              style={{ backgroundColor: '#2aa8a020', color: '#2aa8a0', border: '1px solid #2aa8a0' }}
            >
              + Mark
            </button>
          </div>

          {annotations3D.length === 0 ? (
            <div className="text-center py-6 text-white/20 text-xs">
              <MapPin size={20} className="mx-auto mb-2 opacity-40" />
              No annotations yet.
              <br />Click <strong>+ Mark</strong> or use the toolbar.
            </div>
          ) : (
            <div className="space-y-1.5">
              {annotations3D.map((ann) => {
                const color = SEVERITY_COLORS[ann.severity]
                const isSelected = selectedId === ann.id
                return (
                  <div
                    key={ann.id}
                    className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg transition-colors cursor-pointer ${
                      isSelected ? 'bg-white/10' : 'hover:bg-white/5'
                    }`}
                    onClick={() => { setSelectedId(isSelected ? null : ann.id); flyToAnnotation(ann) }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-white/80 font-medium truncate">{ann.type}</div>
                      <div className="text-[10px] text-white/30">{ann.date}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <SeverityBadge severity={ann.severity} />
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteAnnotation(ann.id) }}
                        className="p-0.5 rounded text-white/20 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* View presets */}
        <div className="px-4 py-4">
          <div className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-3">View Presets</div>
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

      {/* ── Canvas area ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Toolbar */}
        <div
          className="flex items-center justify-between px-4 h-12 shrink-0 border-b z-10"
          style={{ backgroundColor: 'rgba(15,32,48,0.92)', backdropFilter: 'blur(8px)', borderColor: '#1a3a4a' }}
        >
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="text-white/40 hover:text-white text-xs transition-colors">
              ← All Projects
            </button>
            <span className="text-white/20">·</span>
            <span className="text-sm font-semibold text-white/80 truncate max-w-xs">{project.name}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Mark defect toggle */}
            <button
              onClick={() => { setMarkingMode((v) => !v); setShowForm(false); setPendingPos(null) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition-colors"
              style={
                markingMode
                  ? { backgroundColor: '#2aa8a0', borderColor: '#2aa8a0', color: 'white' }
                  : { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.7)' }
              }
            >
              <MapPin size={13} />
              {markingMode ? 'Cancel Mark' : 'Mark Defect'}
            </button>

            <ToolbarBtn active={showWireframe} onClick={() => setShowWireframe((v) => !v)} icon={<Grid3x3 size={13} />} label="Wireframe" />
            <ToolbarBtn active={showAnnotations} onClick={() => setShowAnnotations((v) => !v)} icon={showAnnotations ? <Eye size={13} /> : <EyeOff size={13} />} label="Annotations" />
            <ToolbarBtn active={exploded} onClick={() => setExploded((v) => !v)} icon={<Layers size={13} />} label="Exploded" />
            <button
              onClick={() => goToPreset('Isometric')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-white/60 border border-white/10 hover:bg-white/10 hover:text-white transition-colors"
            >
              <RotateCcw size={12} /> Reset Camera
            </button>
            <button
              onClick={() => navigate(`/project/${id}/images`)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white transition-colors"
              style={{ backgroundColor: '#2aa8a0' }}
            >
              2D
            </button>
          </div>
        </div>

        {/* Canvas */}
        <div
          ref={mountRef}
          className="flex-1 relative select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={handleCanvasClick}
        >
          {/* Marking mode hint */}
          {markingMode && (
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold pointer-events-none z-10 fade-in"
              style={{ backgroundColor: 'rgba(42,168,160,0.15)', border: '1px solid #2aa8a0', color: '#2aa8a0' }}
            >
              <MapPin size={13} />
              Click on the model surface to place an annotation marker
            </div>
          )}

          {/* Model loading overlay */}
          {modelLoadState === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-sm font-medium" style={{ backgroundColor: 'rgba(15,32,48,0.92)', color: '#2aa8a0', border: '1px solid #2aa8a0' }}>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Loading {modelExtension.toUpperCase()} model…
              </div>
            </div>
          )}

          {modelLoadState === 'error' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="px-5 py-4 rounded-xl text-sm max-w-sm text-center" style={{ backgroundColor: 'rgba(15,32,48,0.95)', border: '1px solid #ef4444' }}>
                <div className="text-2xl mb-2">⚠️</div>
                <div className="font-semibold text-red-400 mb-1">Failed to load model</div>
                <div className="text-white/50 text-xs">{modelError}</div>
              </div>
            </div>
          )}

          {modelLoadState === 'loaded' && (
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold pointer-events-none z-10 fade-in" style={{ backgroundColor: 'rgba(15,32,48,0.9)', color: '#2aa8a0', border: '1px solid #1a3a4a' }}>
              ✓ {modelExtension.toUpperCase()} model loaded
            </div>
          )}
        </div>

        {/* Hover tooltip */}
        {tooltip && (
          <div className="absolute pointer-events-none z-20 fade-in" style={{ left: tooltip.x + 14, top: tooltip.y - 10 }}>
            <div className="px-3 py-2 rounded-lg shadow-xl text-xs" style={{ backgroundColor: '#0f2030', border: '1px solid #2aa8a0', minWidth: 140 }}>
              <div className="font-bold text-white mb-1" style={{ color: SEVERITY_COLORS[tooltip.ann.severity] }}>
                {tooltip.ann.type}
              </div>
              <div className="text-white/60 mb-1">{tooltip.ann.date}</div>
              <SeverityBadge severity={tooltip.ann.severity} />
            </div>
          </div>
        )}

        {/* Status bar */}
        <div className="flex items-center justify-between px-4 py-2 text-xs shrink-0 border-t" style={{ backgroundColor: 'rgba(15,32,48,0.92)', borderColor: '#1a3a4a', color: '#8aa0b0' }}>
          <span>{markingMode ? '✏️ Marking mode — click model to place' : 'Drag to rotate · Scroll to zoom · Right-click to pan'}</span>
          <span style={{ color: '#4a6070' }}>{annotations3D.length} annotation{annotations3D.length !== 1 ? 's' : ''}</span>
          <span>Azimuth: {camInfo.azimuth}° · Elevation: {camInfo.elevation}°</span>
        </div>
      </div>

      {/* ── Annotation form panel ────────────────────────────────────────────── */}
      {showForm && (
        <div className="w-72 shrink-0 flex flex-col border-l slide-in-right" style={{ backgroundColor: '#0f2030', borderColor: '#1a3a4a' }}>
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#1a3a4a' }}>
            <div className="flex items-center gap-2">
              <MapPin size={14} style={{ color: '#2aa8a0' }} />
              <span className="text-sm font-bold text-white">New Annotation</span>
            </div>
            <button onClick={cancelForm} className="text-white/40 hover:text-white transition-colors">
              <X size={14} />
            </button>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            {/* Position display */}
            {pendingPos && (
              <div className="px-3 py-2 rounded-lg text-xs font-mono" style={{ backgroundColor: '#1a3a4a', color: '#2aa8a0' }}>
                x:{pendingPos.x.toFixed(2)} y:{pendingPos.y.toFixed(2)} z:{pendingPos.z.toFixed(2)}
              </div>
            )}

            {/* Defect type */}
            <div>
              <label className="text-xs text-white/50 uppercase tracking-wide block mb-2">Defect Type</label>
              <div className="relative">
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as DefectType)}
                  className="w-full px-3 py-2 text-sm text-white rounded-lg appearance-none focus:outline-none pr-8"
                  style={{ backgroundColor: '#1a3a4a', border: '1px solid #254d62' }}
                >
                  {DEFECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
              </div>
            </div>

            {/* Severity */}
            <div>
              <label className="text-xs text-white/50 uppercase tracking-wide block mb-2">Severity</label>
              <div className="grid grid-cols-2 gap-1.5">
                {SEVERITIES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setFormSeverity(s)}
                    className="py-1.5 px-2 rounded text-xs font-semibold border transition-colors"
                    style={
                      formSeverity === s
                        ? { backgroundColor: SEVERITY_COLORS[s] + '30', borderColor: SEVERITY_COLORS[s], color: SEVERITY_COLORS[s] }
                        : { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)' }
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs text-white/50 uppercase tracking-wide block mb-2">Notes</label>
              <textarea
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Describe the defect, location, recommended action…"
                rows={4}
                className="w-full px-3 py-2 text-xs text-white/80 rounded-lg resize-none focus:outline-none"
                style={{ backgroundColor: '#1a3a4a', border: '1px solid #254d62' }}
                onFocus={(e) => (e.target.style.borderColor = '#2aa8a0')}
                onBlur={(e) => (e.target.style.borderColor = '#254d62')}
              />
            </div>
          </div>

          <div className="p-4 border-t space-y-2" style={{ borderColor: '#1a3a4a' }}>
            <button
              onClick={saveAnnotation}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#2aa8a0' }}
            >
              Save Annotation
            </button>
            <button
              onClick={cancelForm}
              className="w-full py-2.5 rounded-lg text-xs font-medium text-white/50 border border-white/10 hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Selected annotation detail */}
      {selectedAnn && !showForm && (
        <div className="w-72 shrink-0 flex flex-col border-l slide-in-right" style={{ backgroundColor: '#0f2030', borderColor: '#1a3a4a' }}>
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#1a3a4a' }}>
            <span className="text-sm font-bold text-white">Annotation Detail</span>
            <button onClick={() => setSelectedId(null)} className="text-white/40 hover:text-white transition-colors">
              <X size={14} />
            </button>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold" style={{ color: SEVERITY_COLORS[selectedAnn.severity] }}>
                {selectedAnn.type}
              </span>
              <SeverityBadge severity={selectedAnn.severity} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['x', 'y', 'z'].map((axis) => (
                <div key={axis} className="rounded p-2 text-center" style={{ backgroundColor: '#1a3a4a' }}>
                  <div className="text-[10px] text-white/40 mb-0.5">{axis.toUpperCase()}</div>
                  <div className="text-xs font-semibold text-white font-mono">
                    {selectedAnn.position[axis as 'x'|'y'|'z'].toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            {selectedAnn.notes && (
              <div>
                <div className="text-xs text-white/40 uppercase tracking-wide mb-1">Notes</div>
                <p className="text-xs text-white/70 leading-relaxed">{selectedAnn.notes}</p>
              </div>
            )}
            <div className="text-[10px] text-white/30">{selectedAnn.date}</div>
            <button
              onClick={() => deleteAnnotation(selectedAnn.id)}
              className="w-full py-2 rounded text-xs font-semibold text-red-400 border border-red-400/30 hover:bg-red-400/10 transition-colors"
            >
              Delete Annotation
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Toolbar button ─────────────────────────────────────────────────────────────
function ToolbarBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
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
      {icon}{label}
    </button>
  )
}
