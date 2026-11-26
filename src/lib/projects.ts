import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore'
import { db } from '@/firebase'
import type { FenceInput } from '@/engine'

export interface ProjectSummary {
  posts: number
  bags: number
  boards: number
  runFt: number
  costLow: number
  costHigh: number
  fenceType: string
}

export interface SavedProject {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  input: FenceInput
  summary: ProjectSummary
}

const LOCAL_KEY = 'fpp.projects.v1'

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function listLocalProjects(): SavedProject[] {
  const all = safeParse<SavedProject[]>(localStorage.getItem(LOCAL_KEY)) ?? []
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export function saveLocalProject(project: SavedProject): void {
  const all = listLocalProjects().filter((p) => p.id !== project.id)
  all.push(project)
  localStorage.setItem(LOCAL_KEY, JSON.stringify(all))
}

export function deleteLocalProject(id: string): void {
  localStorage.setItem(
    LOCAL_KEY,
    JSON.stringify(listLocalProjects().filter((p) => p.id !== id)),
  )
}

export function getLocalProject(id: string): SavedProject | undefined {
  return listLocalProjects().find((p) => p.id === id)
}

/**
 * Combine the projects on this device with the ones in the cloud.
 *
 * The cloud copy wins because it is the one the customer can reach from
 * another device, and it is the copy that was saved most recently. Projects
 * that only exist on this device are kept, so switching devices never throws
 * work away.
 */
export function mergeProjects(local: SavedProject[], cloud: SavedProject[]): SavedProject[] {
  const byId = new Map<string, SavedProject>()
  for (const project of local) byId.set(project.id, project)
  for (const project of cloud) {
    const existing = byId.get(project.id)
    if (!existing || project.updatedAt >= existing.updatedAt) byId.set(project.id, project)
  }
  return [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt)
}

/** Free accounts keep three projects on the device. */
export const FREE_LOCAL_PROJECT_LIMIT = 3
export const PRO_LOCAL_PROJECT_LIMIT = 100

// ---------------------------------------------------------------- cloud

export function cloudCollection(uid: string) {
  return collection(db, 'users', uid, 'projects')
}

export async function listCloudProjects(uid: string): Promise<SavedProject[]> {
  const q = query(cloudCollection(uid), orderBy('updatedAt', 'desc'), limit(200))
  const snap = await getDocs(q)
  return snap.docs.map((d) => {
    const data = d.data() as Omit<SavedProject, 'id'>
    return { ...data, id: d.id }
  })
}

export async function saveCloudProject(uid: string, project: SavedProject): Promise<void> {
  const { id, ...rest } = project
  await setDoc(doc(cloudCollection(uid), id), rest, { merge: true })
}

export async function deleteCloudProject(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(cloudCollection(uid), id))
}
