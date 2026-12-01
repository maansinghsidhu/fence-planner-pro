// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'

// The merge logic does not touch Firestore, so the Firebase backend is stubbed
// out rather than pulled into the test.
vi.mock('@/play/firebase', () => ({
  FIREBASE_PROJECT_ID: 'maani-apps',
  FIREBASE_TENANT_ID: 'fence-planner-py4om',
  FIRESTORE_DATABASE_ID: 'fence',
  isFirebaseConfigured: false,
  app: null,
  auth: null,
  db: null,
  functions: null,
}))

const { mergeProjects } = await import('@/lib/projects')
type SavedProject = import('@/lib/projects').SavedProject

function project(id: string, updatedAt: number, name = id): SavedProject {
  return {
    id,
    name,
    createdAt: updatedAt,
    updatedAt,
    input: {} as SavedProject['input'],
    summary: {
      posts: 10,
      bags: 10,
      boards: 50,
      runFt: 100,
      costLow: 1000,
      costHigh: 2000,
      fenceType: 'wood-privacy',
    },
  }
}

describe('mergeProjects', () => {
  it('keeps the projects that only exist on the device', () => {
    const merged = mergeProjects([project('a', 1)], [])
    expect(merged.map((p) => p.id)).toEqual(['a'])
  })

  it('brings in the projects that only exist in the cloud', () => {
    const merged = mergeProjects([], [project('b', 1)])
    expect(merged.map((p) => p.id)).toEqual(['b'])
  })

  it('lets the cloud copy win when both have the same project', () => {
    const merged = mergeProjects(
      [project('a', 100, 'from the device')],
      [project('a', 200, 'from the cloud')],
    )
    expect(merged).toHaveLength(1)
    expect(merged[0].name).toBe('from the cloud')
  })

  it('keeps the device copy when it is the newer one', () => {
    const merged = mergeProjects(
      [project('a', 300, 'from the device')],
      [project('a', 200, 'from the cloud')],
    )
    expect(merged[0].name).toBe('from the device')
  })

  it('never returns the same project twice', () => {
    const merged = mergeProjects([project('a', 1), project('b', 2)], [project('a', 3), project('b', 4)])
    expect(merged).toHaveLength(2)
    expect(merged.map((p) => p.id).sort()).toEqual(['a', 'b'])
  })

  it('orders the newest project first', () => {
    const merged = mergeProjects([project('old', 1)], [project('new', 9)])
    expect(merged.map((p) => p.id)).toEqual(['new', 'old'])
  })
})
