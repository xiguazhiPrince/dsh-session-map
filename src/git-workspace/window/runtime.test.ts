/**
 * Tests for the Session-scoped Git runtime wrapper.
 *
 * @module dsh-session-map/git-workspace/window/runtime.test
 */
import { describe, expect, it } from 'vitest'
import { scopeGitRuntimeToSession, type GitWindowApi } from './runtime'

describe('scopeGitRuntimeToSession', () => {
  it('adds the Session id to every read and write round-trip', async () => {
    const calls: unknown[][] = []
    const base = {
      snapshot: async (...args: unknown[]) => {
        calls.push(['snapshot', ...args])
        return { snapshot: {} as never, commands: [] }
      },
      log: async (...args: unknown[]) => {
        calls.push(['log', ...args])
        return { commits: [], hasMore: false, truncated: false, commands: [] }
      },
      commit: async (...args: unknown[]) => {
        calls.push(['commit', ...args])
        return { commit: {} as never, commands: [] }
      },
      diff: async (...args: unknown[]) => {
        calls.push(['diff', ...args])
        return { patch: '', binary: false, truncated: false, commands: [] }
      },
      pushPreview: async (...args: unknown[]) => {
        calls.push(['pushPreview', ...args])
        return { preview: { upstream: null, commits: [], files: [], truncated: false }, commands: [] }
      },
      confirm: async (...args: unknown[]) => {
        calls.push(['confirm', ...args])
        return { token: 'token', expiresAt: 0 }
      },
      action: async (...args: unknown[]) => {
        calls.push(['action', ...args])
        return {}
      },
      job: async (...args: unknown[]) => {
        calls.push(['job', ...args])
        return {} as never
      },
      cancelJob: async (...args: unknown[]) => {
        calls.push(['cancelJob', ...args])
        return {} as never
      },
    } as unknown as GitWindowApi

    const scoped = scopeGitRuntimeToSession(base, 'session-1')
    await scoped.snapshot('workspace-1')
    await scoped.log({ workspaceId: 'workspace-1' })
    await scoped.commit('workspace-1', 'abc123')
    await scoped.diff({ workspaceId: 'workspace-1', file: 'a.txt' })
    await scoped.pushPreview('workspace-1')
    await scoped.confirm({ kind: 'stage', workspaceId: 'workspace-1', paths: ['a.txt'] })
    await scoped.action({ kind: 'stage', workspaceId: 'workspace-1', paths: ['a.txt'] }, 'token')

    expect(calls).toEqual([
      ['snapshot', 'workspace-1', undefined, 'session-1'],
      ['log', { workspaceId: 'workspace-1', sessionId: 'session-1' }, undefined],
      ['commit', 'workspace-1', 'abc123', undefined, 'session-1'],
      ['diff', { workspaceId: 'workspace-1', file: 'a.txt', sessionId: 'session-1' }, undefined],
      ['pushPreview', 'workspace-1', undefined, 'session-1'],
      ['confirm', { kind: 'stage', workspaceId: 'workspace-1', paths: ['a.txt'], sessionId: 'session-1' }, undefined],
      ['action', { kind: 'stage', workspaceId: 'workspace-1', paths: ['a.txt'], sessionId: 'session-1' }, 'token', undefined],
    ])
  })
})
