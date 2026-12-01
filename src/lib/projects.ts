import { backend } from '@backend'
import type { ProjectSummary, SavedProject } from '@/backend/types'

export type { ProjectSummary, SavedProject }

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

// ---------------------------------------------------------------- cloud

export function listCloudProjects(uid: string): Promise<SavedProject[]> {
  return backend.listCloudProjects(uid)
}

export function saveCloudProject(uid: string, project: SavedProject): Promise<void> {
  return backend.saveCloudProject(uid, project)
}

export function deleteCloudProject(uid: string, id: string): Promise<void> {
  return backend.deleteCloudProject(uid, id)
}
