import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { installMcpToolGate, mcpGateHealth, reloadGatePolicy } from './gate'
import { readApprovalAudit } from './approval-audit'
import { answerPendingApproval, clearPendingApprovals, listPendingApprovals } from './approval-broker'
import {
  resetSessionVisibilityForTests,
  setDefaultEnabled,
  setSessionHidden,
} from './session-visibility'
import { readPolicy } from './policy'
import { writePolicy } from './policy'
import {
  allowToolForSession,
  isToolAllowedInSession,
  resetSessionAllowsForTests,
  revokeToolForSession,
} from './session-allows'

/**
 * Minimal stand-ins for the pieces the gate touches.
 *
 * The one behaviour that matters here is the reason this test exists: a real
 * `tools.restrict()` emits `tools/change` SYNCHRONOUSLY, from inside the call.
 * A gate that reacts by restricting again re-enters itself forever, which is
 * what froze the Host.
 */
function harness(
  toolNames: readonly string[],
  api: 'getAll' | 'definitions' | 'none' = 'getAll',
  agentId?: string,
  extraServices: Readonly<Record<string, unknown>> = {},
) {
  const listeners = new Map<string, Array<(...args: unknown[]) => unknown>>()
  const calls: string[][] = []
  const guards: Array<(exec: { readonly name: string; readonly agent?: { readonly id?: unknown } }) => unknown> = []

  const emit = (name: string, ...args: unknown[]): void => {
    for (const listener of listeners.get(name) ?? []) listener(...args)
  }
  const on = (name: string, listener: (...args: unknown[]) => unknown): (() => void) => {
    const list = listeners.get(name) ?? []
    list.push(listener)
    listeners.set(name, list)
    return () => undefined
  }

  let failReads = false
  let disposals = 0
  const read = (): { readonly name: string }[] => {
    if (failReads) throw new Error('registry unavailable')
    return toolNames.map(name => ({ name }))
  }
  const service = {
    ...(api === 'getAll' ? { getAll: read } : api === 'definitions' ? { definitions: read } : {}),
    restrict: (filter: { readonly deny?: readonly string[] }) => {
      calls.push([...(filter.deny ?? [])])
      // The real registry notifies from inside the restriction swap.
      emit('tools/change')
      return (): void => {
        disposals += 1
        emit('tools/change')
      }
    },
    guard: (guard: (exec: { readonly name: string; readonly agent?: { readonly id?: unknown } }) => unknown) => {
      guards.push(guard)
      return (): void => undefined
    },
  }

  const agent = {
    ...agentId === undefined ? {} : { id: agentId },
    ctx: { get: (name: string) => (name === 'tools' ? service : undefined) },
  }
  const agents = { list: () => [agent] }
  const scope = {
    get: (name: string) => (name === 'tools'
      ? service
      : name === 'agents'
        ? agents
        : extraServices[name]),
    on,
    inject: (_deps: readonly string[], callback: (inner: unknown) => void) => { callback(scope) },
    effect: (callback: () => unknown) => { callback() },
  }
  const call = async (name: string, ...args: unknown[]): Promise<unknown[]> => {
    const results: unknown[] = []
    for (const listener of listeners.get(name) ?? []) results.push(await listener(...args))
    return results
  }

  return {
    calls,
    guards,
    agent,
    scope,
    emit,
    call,
    failReads: (value: boolean) => { failReads = value },
    disposals: () => disposals,
  }
}

/** Audit directory the tests hand the gate; production defaults under `$DSH_HOME`. */
function auditDirOf(dir: string): string {
  return join(dir, 'approvals')
}

/**
 * Temp profile whose stored default keeps MCP visible unless a Session hides
 * it; the opt-in policy has its own test below.
 */
async function gateDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-gate-'))
  await setDefaultEnabled(dir, true)
  return dir
}

afterEach(() => {
  resetSessionVisibilityForTests()
  resetSessionAllowsForTests()
  clearPendingApprovals()
})

describe('custom approval takeover', () => {
  it('holds an ask until the card answers, and rejects with deny', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const running = h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: { command: 'lsof -i :3080' },
          agent: { id: 'sess-gate', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      )

      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-gate')).toHaveLength(1)
      })
      const [pending] = listPendingApprovals('sess-gate')
      expect(pending?.tool).toBe('b')
      expect(pending?.fields).toEqual([{ key: 'command', value: 'lsof -i :3080' }])

      answerPendingApproval(pending!.id, 'deny')
      const result = (await running)[0] as {
        kind: string
        reason?: string
        info?: { readonly name?: string; readonly code?: string }
      }
      expect(result.kind).toBe('deny')
      expect(result.reason).toContain('用户拒绝')
      expect(result.info).toEqual({ name: 'ApprovalError', code: 'APPROVAL_REJECTED' })
      expect(next).not.toHaveBeenCalled()

      const records = readApprovalAudit(auditDirOf(dir), 'sess-gate')
      expect(records.map(record => record.kind)).toEqual(['asked', 'decided'])
      expect(records[0]).toMatchObject({
        kind: 'asked',
        id: pending!.id,
        server: 'srv',
        tool: 'b',
        argKeys: ['command'],
      })
      expect(records[1]).toMatchObject({ kind: 'decided', id: pending!.id, outcome: 'deny' })
      // Only argument names are recorded; a value never enters the audit trail.
      expect(JSON.stringify(records)).not.toContain('lsof')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('writes allow and proceeds when the card answers always', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const inject = vi.fn()
      const running = h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-always', inject },
          signal: new AbortController().signal,
        },
        next,
      )

      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-always')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-always')[0]!.id, 'always')
      const result = (await running)[0] as { kind: string }
      expect(result.kind).toBe('allow')
      expect(next).toHaveBeenCalledTimes(1)
      expect((await readPolicy(dir)).servers.srv?.tools.b).toBe('allow')

      const records = readApprovalAudit(auditDirOf(dir), 'sess-always')
      expect(records.map(record => record.kind)).toEqual(['asked', 'policy-changed', 'decided'])
      expect(records[1]).toMatchObject({
        kind: 'policy-changed',
        server: 'srv',
        tool: 'b',
        from: 'ask',
        to: 'allow',
      })
      expect(records[2]).toMatchObject({ kind: 'decided', outcome: 'always', policyWritten: true })

      expect(inject).toHaveBeenCalledTimes(1)
      const message = inject.mock.calls[0]?.[0] as { content?: readonly { text?: string }[] }
      expect(message.content?.[0]?.text).toContain('srv/b')
      expect(message.content?.[0]?.text).toContain('no longer ask')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('fails closed when the asked audit cannot be written', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      // A file where the audit directory should be: the first append throws,
      // exactly like a full disk or a read-only home.
      const auditDir = join(dir, 'approvals-blocked')
      await writeFile(auditDir, 'not a directory')

      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const result = (await h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-audit-fail', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      ))[0] as { kind: string; info?: { readonly code?: string } }

      expect(result.kind).toBe('deny')
      expect(result.info?.code).toBe('APPROVAL_UNAVAILABLE')
      expect(next).not.toHaveBeenCalled()
      // An unlogged request never reaches the queue.
      expect(listPendingApprovals('sess-audit-fail')).toHaveLength(0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('fails closed when the decided audit cannot be written for a grant', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      let writes = 0
      const auditSink = (): void => {
        writes += 1
        if (writes > 1) throw new Error('disk full')
      }

      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir), auditSink })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const running = h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-decided-fail', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      )
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-decided-fail')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-decided-fail')[0]!.id, 'allow')
      const result = (await running)[0] as { kind: string; info?: { readonly code?: string } }
      expect(result.kind).toBe('deny')
      expect(result.info?.code).toBe('APPROVAL_UNAVAILABLE')
      expect(next).not.toHaveBeenCalled()
      // Asked succeeded, decided threw: a granted call is never left unlogged.
      expect(writes).toBe(2)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('cancels the call when it is aborted while the card is open', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const controller = new AbortController()
      const running = h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-cancel', inject: vi.fn() },
          signal: controller.signal,
        },
        next,
      )

      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-cancel')).toHaveLength(1)
      })
      controller.abort()
      const result = (await running)[0] as { kind: string }
      expect(result.kind).toBe('cancel')
      expect(next).not.toHaveBeenCalled()

      const records = readApprovalAudit(auditDirOf(dir), 'sess-cancel')
      expect(records[records.length - 1]).toMatchObject({ kind: 'decided', outcome: 'cancel' })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('session-scoped allowances', () => {
  it('skips the card for the same Session only and writes no policy', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask', other: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__b', 'mcp__srv__other'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const callWith = (sessionId: string, name = 'mcp__srv__b') => h.call(
        'tools/pre-execute',
        {
          name,
          arguments: {},
          agent: { id: sessionId, inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      )

      const first = callWith('sess-session')
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-session')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-session')[0]!.id, 'session')
      expect(((await first)[0] as { kind: string }).kind).toBe('allow')
      expect(next).toHaveBeenCalledTimes(1)
      // The profile policy stays 「问我」; only Host memory holds the allowance.
      expect((await readPolicy(dir)).servers.srv?.tools.b).toBe('ask')

      const records = readApprovalAudit(auditDirOf(dir), 'sess-session')
      expect(records.map(record => record.kind)).toEqual(['asked', 'decided'])
      expect(records[1]).toMatchObject({
        kind: 'decided',
        outcome: 'session',
        policyWritten: false,
      })

      // Same Session and tool: no card, runs straight away.
      expect(((await callWith('sess-session'))[0] as { kind: string }).kind).toBe('allow')
      expect(next).toHaveBeenCalledTimes(2)
      expect(listPendingApprovals('sess-session')).toHaveLength(0)

      // Same Session, other tool still asks.
      const otherTool = callWith('sess-session', 'mcp__srv__other')
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-session')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-session')[0]!.id, 'deny')
      expect(((await otherTool)[0] as { kind: string }).kind).toBe('deny')

      // Another Session still asks for the same tool.
      const otherSession = callWith('sess-other')
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-other')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-other')[0]!.id, 'allow')
      expect(((await otherSession)[0] as { kind: string }).kind).toBe('allow')

      // Revoking turns the next call back into a card.
      revokeToolForSession('sess-session', 'srv', 'b')
      const afterRevoke = callWith('sess-session')
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-session')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-session')[0]!.id, 'allow')
      expect(((await afterRevoke)[0] as { kind: string }).kind).toBe('allow')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('fails closed and records no allowance when the session decision cannot be audited', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      let writes = 0
      const auditSink = (): void => {
        writes += 1
        if (writes > 1) throw new Error('disk full')
      }
      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, {
        auditDir: auditDirOf(dir),
        auditSink,
      })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const running = h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-session-fail', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      )
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-session-fail')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-session-fail')[0]!.id, 'session')
      const result = (await running)[0] as { kind: string; info?: { readonly code?: string } }
      expect(result.kind).toBe('deny')
      expect(result.info?.code).toBe('APPROVAL_UNAVAILABLE')
      expect(next).not.toHaveBeenCalled()
      expect(isToolAllowedInSession('sess-session-fail', 'srv', 'b')).toBe(false)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('settles a parallel queued call for the same Session and tool', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const run = () => h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-parallel', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      )
      const first = run()
      const second = run()
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-parallel')).toHaveLength(2)
      })
      answerPendingApproval(listPendingApprovals('sess-parallel')[0]!.id, 'session')
      const results = await Promise.all([first, second])
      expect(results.map(item => (item[0] as { kind: string }).kind)).toEqual(['allow', 'allow'])
      expect(next).toHaveBeenCalledTimes(2)
      expect(listPendingApprovals('sess-parallel')).toHaveLength(0)

      const decided = readApprovalAudit(auditDirOf(dir), 'sess-parallel')
        .filter(record => record.kind === 'decided')
      expect(decided.map(record => (record as { outcome?: string }).outcome))
        .toEqual(['session', 'session'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('prunes a session allowance when the policy stops asking', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)
      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      allowToolForSession('sess-prune', 'srv', 'b')

      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'allow' } } },
      })
      await reloadGatePolicy(dir)
      expect(isToolAllowedInSession('sess-prune', 'srv', 'b')).toBe(false)

      // Going back to 「问我」 must not revive the old allowance.
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)
      const next = vi.fn(async () => ({ kind: 'allow' }))
      const running = h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-prune', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      )
      await vi.waitFor(() => {
        expect(listPendingApprovals('sess-prune')).toHaveLength(1)
      })
      answerPendingApproval(listPendingApprovals('sess-prune')[0]!.id, 'deny')
      expect(((await running)[0] as { kind: string }).kind).toBe('deny')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('keeps a hidden Session deny above a session allowance', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)
      const h = harness(['mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      allowToolForSession('sess-hidden', 'srv', 'b')
      await setSessionHidden(dir, 'sess-hidden', ['srv'])

      const next = vi.fn(async () => ({ kind: 'allow' }))
      const result = (await h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-hidden', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      ))[0] as { kind: string; reason?: string }
      expect(result.kind).toBe('deny')
      expect(result.reason).toContain('隐藏')
      expect(listPendingApprovals('sess-hidden')).toHaveLength(0)
      expect(next).not.toHaveBeenCalled()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('installMcpToolGate', () => {
  it('does not re-enter itself when restrict() emits tools/change synchronously', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { a: 'allow' } } },
      })
      // Load the policy first, so the install below sees a non-empty deny list
      // and therefore actually calls restrict().
      await reloadGatePolicy(dir)

      const { calls, scope } = harness(['mcp__srv__a', 'mcp__srv__b'])
      installMcpToolGate(scope as unknown as Context, dir)

      // Three passes at most: the initial apply, the change it caused, and the
      // change from replacing the previous entry. A fourth means re-entry.
      expect(calls.length).toBeGreaterThan(0)
      expect(calls.length).toBeLessThanOrEqual(3)
      expect(calls[0]).toEqual(['mcp__srv__b'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('still reads the legacy definitions() registry API', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { a: 'allow' } } },
      })
      await reloadGatePolicy(dir)

      const { calls, scope } = harness(['mcp__srv__a', 'mcp__srv__b'], 'definitions')
      installMcpToolGate(scope as unknown as Context, dir)
      expect(calls[0]).toEqual(['mcp__srv__b'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('hides a tool the policy never named, not only the ones written down', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { a: 'allow' } } },
      })
      await reloadGatePolicy(dir)

      const { calls, scope } = harness(['mcp__srv__a', 'mcp__srv__b', 'mcp__other__c'])
      installMcpToolGate(scope as unknown as Context, dir)

      // `b` is unnamed and therefore denied; `other` is not gated at all and
      // must stay untouched.
      expect(calls[0]).toEqual(['mcp__srv__b'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('hides exactly the denied tools when everything else is allowed', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: {
          srv: {
            fallback: 'allow',
            tools: { a: 'allow', b: 'allow', c: 'deny', d: 'ask' },
          },
        },
      })
      await reloadGatePolicy(dir)

      const { calls, scope } = harness([
        'mcp__srv__a',
        'mcp__srv__b',
        'mcp__srv__c',
        'mcp__srv__d',
      ])
      installMcpToolGate(scope as unknown as Context, dir)

      // Only `c` is hidden. `ask` stays visible on purpose: it is how the
      // model gets to raise its hand.
      expect(calls[0]).toEqual(['mcp__srv__c'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('keeps the last restriction when the registry read fails', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'deny', tools: { a: 'allow' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__a', 'mcp__srv__b'])
      installMcpToolGate(h.scope as unknown as Context, dir)
      expect(h.calls[0]).toEqual(['mcp__srv__b'])

      const applied = h.calls.length
      h.failReads(true)
      h.emit('tools/change')
      // A failed read must not lift the restriction it cannot rebuild.
      expect(h.calls.length).toBe(applied)
      expect(h.disposals()).toBe(0)
      expect(mcpGateHealth().reason).toContain('保留')

      h.failReads(false)
      h.emit('tools/change')
      expect(h.calls.length).toBe(applied)
      expect(mcpGateHealth().reason).toBeUndefined()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('reports health instead of hiding the failure when no read exists', async () => {
    const dir = await gateDir()
    try {
      await reloadGatePolicy(dir)
      const h = harness(['mcp__srv__a'], 'none')
      installMcpToolGate(h.scope as unknown as Context, dir)
      expect(mcpGateHealth().active).toBe(true)
      expect(mcpGateHealth().reason).toContain('注册表')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('leaves a profile with no policy completely alone', async () => {
    const dir = await gateDir()
    try {
      await reloadGatePolicy(dir)
      const { calls, scope } = harness(['mcp__srv__a'])
      installMcpToolGate(scope as unknown as Context, dir)
      expect(calls).toEqual([])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('session visibility gate', () => {
  it('hides every tool of a server this Session hid, and lifts it again', async () => {
    const dir = await gateDir()
    try {
      const h = harness(
        ['mcp__grafana__query', 'mcp__dbx__sql', 'bash'],
        'getAll',
        'sess-visible',
      )
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })

      await setSessionHidden(dir, 'sess-visible', ['grafana'])
      expect(h.calls.at(-1)).toEqual(['mcp__grafana__query'])

      const before = h.calls.length
      await setSessionHidden(dir, 'sess-visible', [])
      // Lifting a restriction disposes it; an empty deny list never calls
      // restrict() again, because the registry refuses an empty filter.
      expect(h.disposals()).toBeGreaterThanOrEqual(1)
      expect(h.calls.length).toBe(before)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('keeps the profile-wide deny next to the Session hidden server', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { dbx: { fallback: 'deny', tools: { sql: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(
        ['mcp__dbx__sql', 'mcp__dbx__other', 'mcp__grafana__query'],
        'getAll',
        'sess-both',
      )
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      await setSessionHidden(dir, 'sess-both', ['grafana'])

      expect(h.calls.at(-1)).toEqual(['mcp__dbx__other', 'mcp__grafana__query'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('refuses a call to a hidden server even for a step that already declared it', async () => {
    const dir = await gateDir()
    try {
      const h = harness(['mcp__grafana__query'], 'getAll', 'sess-guard')
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      await setSessionHidden(dir, 'sess-guard', ['grafana'])

      const guard = h.guards[0]
      expect(guard).toBeDefined()
      const denied = guard!({ name: 'mcp__grafana__query', agent: { id: 'sess-guard' } }) as
        | { readonly reason?: string }
        | undefined
      expect(denied?.reason).toContain('grafana')
      // Another Session is untouched by that setting.
      expect(guard!({ name: 'mcp__grafana__query', agent: { id: 'sess-other' } })).toBeUndefined()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('hides every MCP tool for a Session following the default-off policy', async () => {
    const dir = await gateDir()
    try {
      await setDefaultEnabled(dir, false)
      const h = harness(['mcp__grafana__query', 'read'], 'getAll', 'sess-default')
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      h.emit('tools/change')
      expect(h.calls.at(-1)).toEqual(['mcp__grafana__query'])

      const guard = h.guards[0]
      const denied = guard!({ name: 'mcp__grafana__query', agent: { id: 'sess-default' } }) as
        | { readonly reason?: string }
        | undefined
      expect(denied?.reason).toContain('默认不启用')
      // Non-MCP tools and other Sessions stay untouched.
      expect(guard!({ name: 'read', agent: { id: 'sess-default' } })).toBeUndefined()
      expect(h.calls.at(-1)).not.toContain('read')

      // An explicit empty entry lifts the default for this Session.
      await setSessionHidden(dir, 'sess-default', [])
      expect(h.disposals()).toBeGreaterThan(0)
      expect(guard!({ name: 'mcp__grafana__query', agent: { id: 'sess-default' } })).toBeUndefined()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('applies the setting to an Agent created after the toggle', async () => {
    const dir = await gateDir()
    try {
      const h = harness(['mcp__grafana__query'], 'getAll', 'sess-first')
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      await setSessionHidden(dir, 'sess-later', ['grafana'])

      const toolsService = h.scope.get('tools')
      const later = {
        id: 'sess-later',
        ctx: { get: (name: string) => (name === 'tools' ? toolsService : undefined) },
      }
      await h.call('agent/created', { agent: later })
      expect(h.calls.at(-1)).toEqual(['mcp__grafana__query'])
      expect(mcpGateHealth().active).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('session visibility ordering', () => {
  it('refuses a hidden ask tool before opening the approval card', async () => {
    const dir = await gateDir()
    try {
      await writePolicy(dir, {
        version: 1,
        servers: { srv: { fallback: 'allow', tools: { b: 'ask' } } },
      })
      await reloadGatePolicy(dir)

      const h = harness(['mcp__srv__b'], 'getAll', 'sess-hidden-ask')
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      await setSessionHidden(dir, 'sess-hidden-ask', ['srv'])

      const next = vi.fn(async () => ({ kind: 'allow' }))
      const result = (await h.call(
        'tools/pre-execute',
        {
          name: 'mcp__srv__b',
          arguments: {},
          agent: { id: 'sess-hidden-ask', inject: vi.fn() },
          signal: new AbortController().signal,
        },
        next,
      ))[0] as { readonly kind?: string; readonly reason?: string }

      expect(result.kind).toBe('deny')
      expect(result.reason).toContain('srv')
      expect(next).not.toHaveBeenCalled()
      expect(listPendingApprovals('sess-hidden-ask')).toHaveLength(0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('forgets a disposed Agent instead of restricting it again', async () => {
    const dir = await gateDir()
    try {
      const h = harness(['mcp__grafana__query'], 'getAll', 'sess-disposed')
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })

      await h.call('agent/disposed', { agent: h.agent })
      const before = h.calls.length
      await setSessionHidden(dir, 'sess-disposed', ['grafana'])
      // The disposed Agent is still what `agents.list()` returns in this
      // harness; a late re-apply would add a restriction for it.
      expect(h.calls.length).toBe(before)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('ambiguous server names', () => {
  const manager = {
    list: () => [{ name: 'a' }, { name: 'a__b' }],
  }

  it('leaves a longer server visible when only the shorter name is hidden', async () => {
    const dir = await gateDir()
    try {
      const h = harness(
        ['mcp__a__x', 'mcp__a__b__y'],
        'getAll',
        'sess-short',
        { mcpManager: manager },
      )
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      await setSessionHidden(dir, 'sess-short', ['a'])
      expect(h.calls.at(-1)).toEqual(['mcp__a__x'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('hides the longer server when that is the hidden one', async () => {
    const dir = await gateDir()
    try {
      const h = harness(
        ['mcp__a__x', 'mcp__a__b__y'],
        'getAll',
        'sess-long',
        { mcpManager: manager },
      )
      installMcpToolGate(h.scope as unknown as Context, dir, { auditDir: auditDirOf(dir) })
      await setSessionHidden(dir, 'sess-long', ['a__b'])
      expect(h.calls.at(-1)).toEqual(['mcp__a__b__y'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
