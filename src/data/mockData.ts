export type DefectType =
  | 'Water Staining'
  | 'Spall'
  | 'Crack'
  | 'Efflorescence'
  | 'Corrosion'
  | 'Vegetation Growth'

export type Severity = 'Low' | 'Medium' | 'High' | 'Critical'
export type FacadeSide = 'North' | 'South' | 'East' | 'West' | 'Roof'
export type ProjectStatus =
  | 'Completed (Facade Scan)'
  | 'In Progress'
  | 'Processing'

export interface Annotation {
  id: string
  imageId: string
  type: DefectType
  confidence: number
  area: number
  severity: Severity
  bbox: { x: number; y: number; w: number; h: number }
  notes: string
  tags: string[]
  floor: number
  facadeSide: FacadeSide
  date: string
}

export interface DroneImage {
  id: string
  url: string
  filename: string
  altitude: number
  floor: number
  facadeSide: FacadeSide
  annotationIds: string[]
}

export interface Project {
  id: string
  name: string
  address: string
  status: ProjectStatus
  thumbnail: string
  imageCount: number
  annotationCount: number
  defectCount: number
  lastUpdated: string
  droneModel: string
  inspectionDate: string
  images: DroneImage[]
  annotations: Annotation[]
}

const defectColors: Record<DefectType, string> = {
  'Water Staining': '#f97316',
  Spall: '#ef4444',
  Crack: '#dc2626',
  Efflorescence: '#a855f7',
  Corrosion: '#eab308',
  'Vegetation Growth': '#22c55e',
}

export { defectColors }

function makeImages(projectSeed: number, count: number): DroneImage[] {
  const sides: FacadeSide[] = ['North', 'South', 'East', 'West', 'Roof']
  return Array.from({ length: count }, (_, i) => {
    const seed = projectSeed * 100 + i + 1
    return {
      id: `img-${projectSeed}-${i}`,
      url: `https://picsum.photos/seed/${seed}/800/600`,
      filename: `DJI_2025050115${String(i).padStart(4, '0')}_V.JPG`,
      altitude: 25 + Math.floor(Math.random() * 80),
      floor: 1 + (i % 20),
      facadeSide: sides[i % sides.length],
      annotationIds: [],
    }
  })
}

function makeAnnotations(
  images: DroneImage[],
  projectSeed: number,
  count: number
): Annotation[] {
  const types: DefectType[] = [
    'Water Staining',
    'Spall',
    'Crack',
    'Efflorescence',
    'Corrosion',
    'Vegetation Growth',
  ]
  const severities: Severity[] = ['Low', 'Medium', 'High', 'Critical']
  const noteTemplates = [
    'Visible surface degradation. Monitor for progression.',
    'Active moisture intrusion. Immediate sealing recommended.',
    'Structural concern — requires engineer assessment.',
    'Minor cosmetic defect. Schedule routine repair.',
    'Recurring issue, third inspection cycle.',
  ]

  const annotations: Annotation[] = []
  const annotatedImageIndices = new Set<number>()

  for (let i = 0; i < count; i++) {
    const imgIdx = i % Math.min(images.length, 25)
    annotatedImageIndices.add(imgIdx)
    const img = images[imgIdx]
    const type = types[(projectSeed + i * 3) % types.length]
    const ann: Annotation = {
      id: `ann-${projectSeed}-${i}`,
      imageId: img.id,
      type,
      confidence: 72 + Math.floor(Math.random() * 27),
      area: parseFloat((0.4 + Math.random() * 4.8).toFixed(1)),
      severity: severities[(i + projectSeed) % severities.length],
      bbox: {
        x: 5 + Math.random() * 55,
        y: 5 + Math.random() * 55,
        w: 10 + Math.random() * 25,
        h: 8 + Math.random() * 20,
      },
      notes: noteTemplates[(i + projectSeed) % noteTemplates.length],
      tags: [type.toLowerCase().replace(' ', '-')],
      floor: img.floor,
      facadeSide: img.facadeSide,
      date: `2025-05-${String(1 + (i % 28)).padStart(2, '0')}`,
    }
    annotations.push(ann)
    img.annotationIds.push(ann.id)
  }
  return annotations
}

function buildProject(
  id: string,
  name: string,
  address: string,
  status: ProjectStatus,
  thumbSeed: number,
  projectSeed: number,
  imageCount: number,
  annotationCount: number,
  defectCount: number,
  droneModel: string,
  inspectionDate: string,
  lastUpdated: string
): Project {
  const images = makeImages(projectSeed, 28)
  const annotations = makeAnnotations(images, projectSeed, annotationCount)
  return {
    id,
    name,
    address,
    status,
    thumbnail: `https://picsum.photos/seed/${thumbSeed}/600/400`,
    imageCount,
    annotationCount,
    defectCount,
    lastUpdated,
    droneModel,
    inspectionDate,
    images,
    annotations,
  }
}

export const projects: Project[] = [
  buildProject(
    'proj-1',
    'Live Oak Tower',
    '421 Commerce St, Austin TX 78701',
    'Completed (Facade Scan)',
    10,
    1,
    3009,
    25,
    57,
    'DJI Matrice 350 RTK',
    '2025-05-01',
    '2025-05-03'
  ),
  buildProject(
    'proj-2',
    'Grand Hotel Inspection',
    '900 W Olympic Blvd, Los Angeles CA 90015',
    'In Progress',
    20,
    2,
    1244,
    12,
    31,
    'DJI Mavic 3 Enterprise',
    '2025-04-18',
    '2025-04-22'
  ),
  buildProject(
    'proj-3',
    'Riverside Bridge Assessment',
    'Riverside Dr & Memorial Bridge, Houston TX',
    'Processing',
    30,
    3,
    872,
    0,
    0,
    'DJI Matrice 300 RTK',
    '2025-05-10',
    '2025-05-10'
  ),
  buildProject(
    'proj-4',
    'Harbor View Condominiums',
    '200 Harbor Blvd, San Diego CA 92101',
    'Completed (Facade Scan)',
    40,
    4,
    2150,
    38,
    74,
    'DJI Matrice 350 RTK',
    '2025-03-14',
    '2025-03-20'
  ),
  buildProject(
    'proj-5',
    'Skyline Corporate Center',
    '1 MetroTech Center, Brooklyn NY 11201',
    'In Progress',
    50,
    5,
    540,
    8,
    19,
    'DJI Mavic 3 Enterprise',
    '2025-05-07',
    '2025-05-08'
  ),
]

export const defectsByType = [
  { name: 'Water Staining', count: 23 },
  { name: 'Cracks', count: 18 },
  { name: 'Spalls', count: 9 },
  { name: 'Corrosion', count: 7 },
  { name: 'Efflorescence', count: 5 },
  { name: 'Vegetation', count: 3 },
]

export const defectsBySeverity = [
  { name: 'Low', value: 18, color: '#22c55e' },
  { name: 'Medium', value: 24, color: '#eab308' },
  { name: 'High', value: 11, color: '#f97316' },
  { name: 'Critical', value: 4, color: '#ef4444' },
]

export const defectsByFloor = Array.from({ length: 20 }, (_, i) => ({
  floor: `F${i + 1}`,
  count: Math.floor(Math.random() * 6) + (i < 5 || i > 15 ? 2 : 0),
}))

export const annotationProgress = [
  { date: 'May 1', annotations: 4 },
  { date: 'May 2', annotations: 11 },
  { date: 'May 3', annotations: 25 },
  { date: 'May 4', annotations: 32 },
  { date: 'May 5', annotations: 40 },
  { date: 'May 6', annotations: 51 },
  { date: 'May 7', annotations: 57 },
]

export const missionTypes = [
  {
    id: 'facade',
    name: 'Facade Scan',
    subtitle: 'Orbital',
    icon: '🏢',
    description:
      'Capture all four facade sides with overlapping vertical passes.',
    defaults: {
      buildingHeight: 80,
      overlap: 75,
      altitude: 35,
      cameraAngle: 90,
      estimatedImages: 1200,
      flightTime: 45,
    },
  },
  {
    id: 'roof',
    name: 'Roof Survey',
    subtitle: 'Grid',
    icon: '🏠',
    description: 'Grid pattern for complete roof coverage and 3D reconstruction.',
    defaults: {
      buildingHeight: 20,
      overlap: 80,
      altitude: 50,
      cameraAngle: 0,
      estimatedImages: 320,
      flightTime: 22,
    },
  },
  {
    id: '3d',
    name: '3D Model Capture',
    subtitle: 'Multi-pass',
    icon: '🧊',
    description: 'Multiple orbital passes at different altitudes for photogrammetry.',
    defaults: {
      buildingHeight: 80,
      overlap: 85,
      altitude: 40,
      cameraAngle: 45,
      estimatedImages: 3200,
      flightTime: 90,
    },
  },
  {
    id: 'thermal',
    name: 'Thermal Scan',
    subtitle: 'Facade + Roof',
    icon: '🌡️',
    description: 'IR thermal imaging to detect moisture intrusion and insulation gaps.',
    defaults: {
      buildingHeight: 80,
      overlap: 60,
      altitude: 30,
      cameraAngle: 85,
      estimatedImages: 800,
      flightTime: 35,
    },
  },
  {
    id: 'tower',
    name: 'Tower Inspection',
    subtitle: 'Spiral',
    icon: '📡',
    description: 'Tight spiral ascent around towers, masts, and tall structures.',
    defaults: {
      buildingHeight: 200,
      overlap: 70,
      altitude: 10,
      cameraAngle: 90,
      estimatedImages: 600,
      flightTime: 28,
    },
  },
  {
    id: 'linear',
    name: 'Linear Survey',
    subtitle: 'Corridor',
    icon: '🛤️',
    description: 'Straight-line corridor flight for bridges, walls, and pipelines.',
    defaults: {
      buildingHeight: 15,
      overlap: 75,
      altitude: 20,
      cameraAngle: 60,
      estimatedImages: 450,
      flightTime: 18,
    },
  },
]
