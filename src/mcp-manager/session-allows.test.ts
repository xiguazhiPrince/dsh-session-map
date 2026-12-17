/**
 * Tests for the in-memory per-Session tool allowances.
 *
 * @module dsh-session-map/mcp-manager/session-allows.test
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  allowToolForSession,
  isToolAllowedInSession,
  listSessionAllows,
  pruneSessionAllows,
  resetSessionAllowsForTests,
  revokeToolForSession,
} from './session-allows'

afterEach(() => {
  resetSessionAllowsForTests()
})

describe('session allowances', () => {
  it('keeps each Session isolated and sorts its own list', () => {
    allowToolForSession('session-a', 'motty-hosts', 'terminal_exec')
    allowToolForSession('session-a', 'dbx', 'dbx_execute_query')
    allowToolForSession('session-b', 'motty-hosts', 'terminal_exec')

    expect(listSessionAllows('session-a')).toEqual([
      { server: 'dbx', tool: 'dbx_execute_query' },
      { server: 'motty-hosts', tool: 'terminal_exec' },
    ])
    expect(listSessionAllows('session-b')).toEqual([
      { server: 'motty-hosts', tool: 'terminal_exec' },
    ])
    expect(listSessionAllows('session-unknown')).toEqual([])
    expect(listSessionAllows(undefined)).toEqual([])

    expect(revokeToolForSession('session-a', 'dbx', 'dbx_execute_query')).toBe(true)
    expect(isToolAllowedInSession('session-a', 'dbx', 'dbx_execute_query')).toBe(false)
    expect(isToolAllowedInSession('session-a', 'motty-hosts', 'terminal_exec')).toBe(true)
    expect(isToolAllowedInSession('session-b', 'motty-hosts', 'terminal_exec')).toBe(true)
  })

  it('is idempotent and only matches the exact server and tool', () => {
    allowToolForSession('session-a', 'srv', 'tool')
    allowToolForSession('session-a', 'srv', 'tool')
    expect(listSessionAllows('session-a')).toHaveLength(1)

    expect(isToolAllowedInSession('session-a', 'srv', 'other')).toBe(false)
    expect(isToolAllowedInSession('session-a', 'other', 'tool')).toBe(false)
    expect(isToolAllowedInSession(undefined, 'srv', 'tool')).toBe(false)
    expect(revokeToolForSession('session-a', 'srv', 'other')).toBe(false)
    // Revoking a pair that never existed still reports false.
    expect(revokeToolForSession('session-missing', 'srv', 'tool')).toBe(false)
  })

  it('ignores malformed keys instead of storing something that never matches', () => {
    allowToolForSession('session-a', 'bad server', 'tool')
    allowToolForSession('session-a', 'srv', '')
    allowToolForSession('session-a', 'srv', 'x'.repeat(201))
    allowToolForSession('', 'srv', 'tool')
    allowToolForSession('has space', 'srv', 'tool')
    expect(listSessionAllows('session-a')).toEqual([])
    expect(listSessionAllows('')).toEqual([])
  })

  it('prunes entries that no longer satisfy the policy predicate', () => {
    allowToolForSession('session-a', 'srv', 'keep')
    allowToolForSession('session-a', 'srv', 'drop')
    allowToolForSession('session-b', 'srv', 'drop')
    allowToolForSession('session-b', 'other', 'keep')

    const removed = pruneSessionAllows((server, tool) => tool === 'keep' || server === 'other')
    expect(removed).toBe(2)
    expect(listSessionAllows('session-a')).toEqual([{ server: 'srv', tool: 'keep' }])
    expect(listSessionAllows('session-b')).toEqual([{ server: 'other', tool: 'keep' }])
  })

  it('drops empty Session entries after the last revoke', () => {
    allowToolForSession('session-a', 'srv', 'tool')
    expect(revokeToolForSession('session-a', 'srv', 'tool')).toBe(true)
    expect(listSessionAllows('session-a')).toEqual([])
    // A second revoke finds no entry at all.
    expect(revokeToolForSession('session-a', 'srv', 'tool')).toBe(false)
  })
})
