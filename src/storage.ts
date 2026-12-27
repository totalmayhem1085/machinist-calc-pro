import { STANDARD_SUPPLIED_RACK, type GearRack } from './engine/excellO'

const JOBS_KEY = 'mcp-jobs-v1'
const RACK_KEY = 'mcp-rack-v1'
const BRAND_KEY = 'mcp-brand-v1'
const UNITS_KEY = 'mcp-units-v1'

export interface ShopBrand {
  shopName: string
  contact: string
  inspectorNotes: string
}

export const DEFAULT_BRAND: ShopBrand = {
  shopName: 'Machinist Calc Pro',
  contact: '',
  inspectorNotes: '',
}

export interface SavedJob {
  id: string
  name: string
  partNumber: string
  customer: string
  notes: string
  savedAt: string
  payload: unknown
}

export function loadJobs(): SavedJob[] {
  try {
    const raw = localStorage.getItem(JOBS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SavedJob[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveJobs(jobs: SavedJob[]): void {
  localStorage.setItem(JOBS_KEY, JSON.stringify(jobs))
}

export function exportJobsJson(jobs: SavedJob[]): string {
  return JSON.stringify({ product: 'Machinist Calc Pro', version: 1, jobs }, null, 2)
}

export function importJobsJson(raw: string): SavedJob[] {
  const parsed = JSON.parse(raw) as { jobs?: SavedJob[] } | SavedJob[]
  const jobs = Array.isArray(parsed) ? parsed : parsed.jobs
  if (!Array.isArray(jobs)) throw new Error('Backup does not contain a job list.')
  return jobs.filter((job) => job && typeof job.id === 'string' && typeof job.name === 'string')
}

export function loadRack(): GearRack {
  try {
    const raw = localStorage.getItem(RACK_KEY)
    if (!raw) return { ...STANDARD_SUPPLIED_RACK, spindle: [...STANDARD_SUPPLIED_RACK.spindle], screw: [...STANDARD_SUPPLIED_RACK.screw], idlers: [...STANDARD_SUPPLIED_RACK.idlers], compounds: [...STANDARD_SUPPLIED_RACK.compounds] }
    const parsed = JSON.parse(raw) as GearRack
    return {
      spindle: parsed.spindle ?? [...STANDARD_SUPPLIED_RACK.spindle],
      screw: parsed.screw ?? [...STANDARD_SUPPLIED_RACK.screw],
      idlers: parsed.idlers ?? [...STANDARD_SUPPLIED_RACK.idlers],
      compounds: parsed.compounds ?? [...STANDARD_SUPPLIED_RACK.compounds],
    }
  } catch {
    return {
      spindle: [...STANDARD_SUPPLIED_RACK.spindle],
      screw: [...STANDARD_SUPPLIED_RACK.screw],
      idlers: [...STANDARD_SUPPLIED_RACK.idlers],
      compounds: [...STANDARD_SUPPLIED_RACK.compounds],
    }
  }
}

export function saveRack(rack: GearRack): void {
  localStorage.setItem(RACK_KEY, JSON.stringify(rack))
}

export function loadBrand(): ShopBrand {
  try {
    const raw = localStorage.getItem(BRAND_KEY)
    if (!raw) return { ...DEFAULT_BRAND }
    return { ...DEFAULT_BRAND, ...(JSON.parse(raw) as Partial<ShopBrand>) }
  } catch {
    return { ...DEFAULT_BRAND }
  }
}

export function saveBrand(brand: ShopBrand): void {
  localStorage.setItem(BRAND_KEY, JSON.stringify(brand))
}

export function loadUnits(): 'in' | 'mm' {
  try {
    return localStorage.getItem(UNITS_KEY) === 'mm' ? 'mm' : 'in'
  } catch {
    return 'in'
  }
}

export function saveUnits(units: 'in' | 'mm'): void {
  localStorage.setItem(UNITS_KEY, units)
}
