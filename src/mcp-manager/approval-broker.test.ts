/**
 * Tests for the Host-side approval queue.
 *
 * @module dsh-session-map/mcp-manager/approval-broker.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MCP_APPROVAL_CLIENT_GRACE_MS,
  MCP_APPROVAL_TIMEOUT_MS,
  answerPendingApproval,
  clearPendingApprovals,
  listPendingApprovals,
  noteApprovalClientSeen,
  requestToolApproval,
  settlePendingApprovalsForTool,
} from './approval-broker'

afterEach(() => {
  clearPendingApprovals()
  vi.useRealTimers()
})

/** A request that has a fresh browser and an open session. */
function ask(overrides: Partial<Parameters<typeof requestToolApproval>[0]> = {}) {
  noteApprovalClientSeen()
  return requestToolApproval({
    sessionId: 'session-1',
    server: 'dbx',
    tool: 'dbx_execute_query',
    toolName: 'mcp__dbx__dbx_execute_query',
    arguments: { connection: 'prod', sql: 'SELECT 1' },
    ...overrides,
  })
}

describe('requestToolApproval', () => {
  it('publishes one request and resolves with the browser answer', async () => {
    const decision = ask()

    const [pending] = listPendingApprovals('session-1')
    expect(pending?.server).toBe('dbx')
    expect(pending?.fields).toEqual([
      { key: 'connection', value: 'prod' },
      { key: 'sql', value: 'SELECT 1' },
    ])
    expect(listPendingApprovals('other-session')).toEqual([])

    expect(answerPendingApproval(pending!.id, 'allow')).toBe(true)
    await expect(decision).resolves.toEqual({ kind: 'allow' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('resolves the session decision and settles matching queued requests only', async () => {
    const targetOne = ask({
      sessionId: 'session-1',
      server: 'srv',
      tool: 'tool',
      toolName: 'mcp__srv__tool',
    })
    const targetTwo = ask({
      sessionId: 'session-1',
      server: 'srv',
      tool: 'tool',
      toolName: 'mcp__srv__tool',
    })
    const otherTool = ask({
      sessionId: 'session-1',
      server: 'srv',
      tool: 'other',
      toolName: 'mcp__srv__other',
    })
    const otherSession = ask({
      sessionId: 'session-2',
      server: 'srv',
      tool: 'tool',
      toolName: 'mcp__srv__tool',
    })

    expect(listPendingApprovals()).toHaveLength(4)
    expect(settlePendingApprovalsForTool('session-1', 'srv', 'tool')).toBe(2)
    await expect(targetOne).resolves.toEqual({ kind: 'session' })
    await expect(targetTwo).resolves.toEqual({ kind: 'session' })

    // Nothing else was touched.
    expect(listPendingApprovals()).toHaveLength(2)
    expect(listPendingApprovals('session-1').map(item => item.tool)).toEqual(['other'])
    expect(listPendingApprovals('session-2').map(item => item.tool)).toEqual(['tool'])
  })

  it('answers one request with the session decision', async () => {
    const decision = ask()
    const [pending] = listPendingApprovals('session-1')
    expect(answerPendingApproval(pending!.id, 'session')).toBe(true)
    await expect(decision).resolves.toEqual({ kind: 'session' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('reports a cancelled call instead of a rejection when aborted', async () => {
    const controller = new AbortController()
    const decision = ask({ signal: controller.signal })
    expect(listPendingApprovals()).toHaveLength(1)
    controller.abort()
    await expect(decision).resolves.toEqual({ kind: 'cancelled' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('reports a distinct timeout', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    const decision = ask()
    vi.advanceTimersByTime(MCP_APPROVAL_TIMEOUT_MS + 1)
    await expect(decision).resolves.toEqual({ kind: 'timeout' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('fails closed without a session id', async () => {
    await expect(requestToolApproval({
      sessionId: undefined,
      server: 'srv',
      tool: 'tool',
      toolName: 'mcp__srv__tool',
      arguments: {},
    })).resolves.toEqual({ kind: 'unavailable', reason: 'no-session' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('fails closed quickly when no browser has polled recently', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    noteApprovalClientSeen(0)
    const decision = requestToolApproval({
      sessionId: 'session-1',
      server: 'srv',
      tool: 'tool',
      toolName: 'mcp__srv__tool',
      arguments: {},
    })
    vi.advanceTimersByTime(MCP_APPROVAL_CLIENT_GRACE_MS + 1)
    await expect(decision).resolves.toEqual({ kind: 'unavailable', reason: 'no-client' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('never queues a request whose audit append failed', async () => {
    const decision = ask({ onAsked: () => { throw new Error('log full') } })
    await expect(decision).resolves.toEqual({ kind: 'unavailable', reason: 'audit' })
    expect(listPendingApprovals()).toEqual([])
  })

  it('keeps waiting when a browser polls during the grace period', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    noteApprovalClientSeen(0)
    const decision = requestToolApproval({
      sessionId: 'session-1',
      server: 'srv',
      tool: 'tool',
      toolName: 'mcp__srv__tool',
      arguments: {},
    })
    vi.advanceTimersByTime(MCP_APPROVAL_CLIENT_GRACE_MS - 100)
    noteApprovalClientSeen()
    vi.advanceTimersByTime(200)
    expect(listPendingApprovals()).toHaveLength(1)
    answerPendingApproval(listPendingApprovals()[0]!.id, 'deny')
    await expect(decision).resolves.toEqual({ kind: 'deny' })
  })

  it('ignores an answer for a request that already ended', () => {
    expect(answerPendingApproval('missing', 'allow')).toBe(false)
  })
})
