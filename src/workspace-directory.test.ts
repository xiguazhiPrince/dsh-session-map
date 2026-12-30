/**
 * Workspace directory resolution tests: DSH 0.4+ stores directories on the
 * Workspace's owned environment, not on the Workspace record itself.
 *
 * @module dsh-session-map/workspace-directory.test
 */
import { describe, expect, it } from 'vitest'
import { workspaceMainDirectory } from './workspace-directory'

describe('workspaceMainDirectory', () => {
  it('resolves the main directory through the workspace default environment', () => {
    const registry = {
      environments: {
        mainDirectory: (id: string) => id === 'env-1' ? '/repo' : '',
      },
    }
    expect(workspaceMainDirectory(registry, { defaultEnvironmentId: 'env-1' })).toBe('/repo')
  })

  it('returns undefined when the registry, environment id, or value is unusable', () => {
    const registry = {
      environments: {
        mainDirectory: (id: string) => {
          if (id === 'throw') throw new Error('unknown')
          return ''
        },
      },
    }
    expect(workspaceMainDirectory(undefined, { defaultEnvironmentId: 'env-1' })).toBeUndefined()
    expect(workspaceMainDirectory({}, { defaultEnvironmentId: 'env-1' })).toBeUndefined()
    expect(workspaceMainDirectory(registry, undefined)).toBeUndefined()
    expect(workspaceMainDirectory(registry, { defaultEnvironmentId: 42 })).toBeUndefined()
    expect(workspaceMainDirectory(registry, { defaultEnvironmentId: '' })).toBeUndefined()
    expect(workspaceMainDirectory(registry, { defaultEnvironmentId: 'unknown' })).toBeUndefined()
    expect(workspaceMainDirectory(registry, { defaultEnvironmentId: 'throw' })).toBeUndefined()
  })
})
