import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react'
import { projects as mockProjects, type Project, type DroneImage } from '@/data/mockData'
import { saveBlob, getBlobURL, deleteProjectFiles } from '@/store/db'

// ─── Extended project type for locally created projects ────────────────────────
export interface LocalProject extends Project {
  isLocal: true
  hasModel: boolean
  modelExtension: string // 'obj' | 'ply' | 'glb' | 'gltf' | 'usdz'
}

type AnyProject = Project | LocalProject

// ─── Context shape ────────────────────────────────────────────────────────────
interface ProjectsContextValue {
  projects: AnyProject[]
  findProject: (id: string) => AnyProject | undefined
  addProject: (
    meta: Omit<Project, 'id' | 'thumbnail' | 'images' | 'annotations'>,
    imageFiles: File[],
    modelFile?: File | null
  ) => Promise<string>
  deleteLocalProject: (id: string) => Promise<void>
}

const ProjectsContext = createContext<ProjectsContextValue | null>(null)

// ─── localStorage helpers ──────────────────────────────────────────────────────
const LS_KEY = 'hammer-hub-local-projects'

interface StoredProjectMeta {
  id: string
  name: string
  address: string
  status: Project['status']
  droneModel: string
  inspectionDate: string
  lastUpdated: string
  imageCount: number
  annotationCount: number
  defectCount: number
  hasModel: boolean
  modelExtension: string
  imageKeys: string[]
  thumbnailKey: string
}

function loadMetas(): StoredProjectMeta[] {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? (JSON.parse(raw) as StoredProjectMeta[]) : []
  } catch {
    return []
  }
}

function saveMetas(metas: StoredProjectMeta[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(metas))
}

// ─── Build a LocalProject from metadata + blob URLs ───────────────────────────
function buildLocalProject(
  meta: StoredProjectMeta,
  thumbnailUrl: string,
  imageUrls: string[]
): LocalProject {
  const sides = ['North', 'South', 'East', 'West', 'Roof'] as const
  const images: DroneImage[] = imageUrls.map((url, i) => ({
    id: `${meta.id}-img-${i}`,
    url,
    filename: `IMG_${String(i + 1).padStart(4, '0')}.JPG`,
    altitude: 30 + (i % 5) * 10,
    floor: 1 + (i % 20),
    facadeSide: sides[i % sides.length],
    annotationIds: [],
  }))

  return {
    id: meta.id,
    name: meta.name,
    address: meta.address,
    status: meta.status,
    thumbnail: thumbnailUrl,
    imageCount: meta.imageCount,
    annotationCount: 0,
    defectCount: 0,
    lastUpdated: meta.lastUpdated,
    droneModel: meta.droneModel,
    inspectionDate: meta.inspectionDate,
    images,
    annotations: [],
    isLocal: true,
    hasModel: meta.hasModel,
    modelExtension: meta.modelExtension ?? 'glb',
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [localProjects, setLocalProjects] = useState<LocalProject[]>([])

  // Load local projects from localStorage + IndexedDB on mount
  useEffect(() => {
    const metas = loadMetas()
    if (metas.length === 0) return

    Promise.all(
      metas.map(async (meta) => {
        const [thumbUrl, ...imageUrls] = await Promise.all([
          getBlobURL(meta.thumbnailKey).then((u) => u ?? ''),
          ...meta.imageKeys.map((k) => getBlobURL(k).then((u) => u ?? '')),
        ])
        return buildLocalProject(meta, thumbUrl, imageUrls)
      })
    ).then(setLocalProjects)
  }, [])

  const findProject = useCallback(
    (id: string): AnyProject | undefined => {
      return (
        localProjects.find((p) => p.id === id) ??
        mockProjects.find((p) => p.id === id)
      )
    },
    [localProjects]
  )

  const addProject = useCallback(
    async (
      meta: Omit<Project, 'id' | 'thumbnail' | 'images' | 'annotations'>,
      imageFiles: File[],
      modelFile?: File | null
    ): Promise<string> => {
      const projectId = `local-${Date.now()}`
      const thumbnailKey = `${projectId}/thumbnail`
      const imageKeys: string[] = []

      // Save thumbnail (first image)
      const thumbnailFile = imageFiles[0] ?? imageFiles[0]
      if (thumbnailFile) {
        await saveBlob(thumbnailKey, thumbnailFile)
      }

      // Save each image to IndexedDB
      await Promise.all(
        imageFiles.map(async (file, i) => {
          const key = `${projectId}/image/${i}`
          imageKeys.push(key)
          await saveBlob(key, file)
        })
      )

      // Save 3D model if provided
      const hasModel = !!modelFile
      const modelExtension = modelFile
        ? (modelFile.name.split('.').pop() ?? 'glb').toLowerCase()
        : 'glb'
      if (modelFile) {
        await saveBlob(`${projectId}/model`, modelFile)
      }

      // Persist metadata to localStorage
      const storedMeta: StoredProjectMeta = {
        id: projectId,
        name: meta.name,
        address: meta.address,
        status: meta.status,
        droneModel: meta.droneModel,
        inspectionDate: meta.inspectionDate,
        lastUpdated: new Date().toISOString().split('T')[0],
        imageCount: imageFiles.length,
        annotationCount: 0,
        defectCount: 0,
        hasModel,
        modelExtension,
        imageKeys,
        thumbnailKey,
      }
      saveMetas([...loadMetas(), storedMeta])

      // Build in-memory project with object URLs
      const [thumbUrl, ...imageUrls] = await Promise.all([
        getBlobURL(thumbnailKey).then((u) => u ?? ''),
        ...imageKeys.map((k) => getBlobURL(k).then((u) => u ?? '')),
      ])
      const project = buildLocalProject(storedMeta, thumbUrl, imageUrls)
      setLocalProjects((prev) => [...prev, project])

      return projectId
    },
    []
  )

  const deleteLocalProject = useCallback(async (id: string) => {
    await deleteProjectFiles(id)
    const metas = loadMetas().filter((m) => m.id !== id)
    saveMetas(metas)
    setLocalProjects((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const allProjects: AnyProject[] = [...mockProjects, ...localProjects]

  return (
    <ProjectsContext.Provider value={{ projects: allProjects, findProject, addProject, deleteLocalProject }}>
      {children}
    </ProjectsContext.Provider>
  )
}

// ─── Hook ──────────────────────────────────────────────────────────────────────
export function useProjects() {
  const ctx = useContext(ProjectsContext)
  if (!ctx) throw new Error('useProjects must be used inside ProjectsProvider')
  return ctx
}
