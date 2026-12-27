import { beforeEach, describe, expect, it } from 'vitest'
import { exportJobsJson, importJobsJson, loadJobs, saveJobs, type SavedJob } from './storage'

const memory = new Map<string, string>()

beforeEach(() => {
  memory.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
      removeItem: (key: string) => {
        memory.delete(key)
      },
    },
  })
})

describe('saved jobs storage', () => {
  it('round-trips named jobs and JSON backup', () => {
    const job: SavedJob = {
      id: 'job-1',
      name: '1/4-20 core',
      partNumber: 'PN-100',
      customer: 'Acme',
      notes: '2B mold core',
      savedAt: '2026-12-24T00:00:00.000Z',
      payload: { family: 'UNC', size: '1/4-20 UNC' },
    }
    saveJobs([job])
    expect(loadJobs()).toEqual([job])
    const backup = exportJobsJson(loadJobs())
    expect(importJobsJson(backup)).toEqual([job])
  })
})
