/**
 * Host-side gate that enforces the MCP tool policy.
 *
 * Three seams, from weakest to strongest, exactly as the tools subsystem
 * intends them:
 *
 * - `ctx.tools.restrict()` removes the denied tools from ONE agent's visible
 *   set, so the model never receives their schemas. This is the "you cannot
 *   see it" half.
 * - `tools/pre-execute` answers `ask`, so a call to a gated tool stops and DSH
 *   shows its own approval card before anything reaches the server.
 * - `ctx.tools.guard()` refuses the call outright. A guard runs after the
 *   pre-execute waterfall and after an approval resolves, and no later
 *   listener can turn a denial back into permission — this is the floor that
 *   holds even if the visible set lags behind a server reconnect.
 *
 * Hidden tools are computed as a complement: every tool the registry knows for
 * a gated server, minus the ones the policy names as `allow` or `ask`. A tool
 * the server adds later therefore arrives denied, which is the property a
 * deny-list can never have.
 *
 * @module dsh-session-map/mcp-manager/gate
 */
import type { Context } from '@deepseek-ai/cordis'
import { watch } from 'node:fs'
import { POLICY_FILE_NAME, readPolicy, permissionOf, updateServerPolicy, type PolicyFile } from './policy'
import { requestToolApproval, settlePendingApprovalsForTool } from './approval-broker'
import { argumentKeys, createApprovalAudit, type ApprovalAuditSink, type McpApprovalAuditOutcome } from './approval-audit'
import { notifyMcpToolAllowed } from './approval-notice'
import type { McpGateHealth, ToolPermission } from './model'
import { approvalAuditDir, resolveDshHome } from '../dsh-home'
import {
  allowToolForSession,
  isToolAllowedInSession,
  pruneSessionAllows,
} from './session-allows'
import {
  defaultHidesSession,
  hiddenServersOf,
  onSessionVisibilityChanged,
} from './session-visibility'

/** Structural face of the tool registry this gate needs. */
interface ToolsLike {
  /** dsh-tools 0.2.3+: entries the unscoped root lists. */
  getAll?(scope?: unknown): readonly { readonly name: string }[]
  /** Older products: every registered definition. */
  definitions?(scope?: unknown): readonly { readonly name: string }[]
  restrict(filter: {
    readonly allow?: readonly string[]
    readonly deny?: readonly string[]
  }): () => void
  guard(
    guard: (exec: ToolCallLike) => string | { readonly reason: string } | undefined,
  ): () => void
}

/** One pending call as the policy seams see it. */
interface ToolCallLike {
  readonly name: string
  readonly callId?: string
  readonly arguments?: unknown
  /** Session-backed agent identity, used to route the approval card. */
  readonly agent?: {
    readonly id?: unknown
    /** Queue model-facing context for a later pre-step. */
    inject?(message: unknown): void
  }
  /** Caller cancellation; an aborted call cancels instead of leaving a card. */
  readonly signal?: AbortSignal
}

/** Structural face of the agent registry. */
interface AgentsLike {
  list(): readonly AgentLike[]
}

/** Structural face of the product's MCP manager (optional). */
interface McpManagerLike {
  list(): readonly { readonly name?: unknown }[]
}

/** One live agent. */
interface AgentLike {
  readonly ctx: Context
  /** Session id the agent belongs to; used to read this Session's hidden set. */
  readonly id?: unknown
}

/** The part of an agent the Session-visibility seams need. */
interface AgentIdentity {
  readonly id?: unknown
}

/** Structural face of a scoped context's service lookup. */
interface ServiceLocator {
  get(name: string): unknown
}

/** Read one optional service from a context without an inject requirement. */
function lookup<T>(ctx: Context, name: string): T | undefined {
  return (ctx as unknown as ServiceLocator).get(name) as T | undefined
}

/** A disposer that does nothing; used while an entry is being replaced. */
function noop(): void {}

/**
 * The Session id an Agent carries, when it has one.
 * @param agent - live agent or the call's owning agent.
 */
function sessionIdOf(agent: AgentIdentity | undefined): string | undefined {
  const id = agent?.id
  if (typeof id === 'string' && id !== '') return id
  if (typeof id === 'number') return String(id)
  return undefined
}

/**
 * The hidden server that owns one model-facing tool name, if any.
 *
 * `a` and `a__b` are both valid server names, so `mcp__a__b__x` prefixes both
 * `mcp__a__` and `mcp__a__b__`. The longest name that prefixes the tool is its
 * owner; the server is hidden only when that owner is in this Session's hidden
 * set. When the composition has no MCP manager, the hidden names are the only
 * candidates there are.
 *
 * @param name - `mcp__<server>__<tool>`.
 * @param hidden - server names this Session hides.
 * @param known - every MCP server name the composition knows, longest first.
 */
function hiddenServerOf(
  name: string,
  hidden: ReadonlySet<string>,
  known: readonly string[] = [],
): string | undefined {
  const candidates = known.length > 0 ? known : [...hidden]
  let match: string | undefined
  for (const server of candidates) {
    if (!name.startsWith(`mcp__${server}__`)) continue
    if (match === undefined || server.length > match.length) match = server
  }
  return match !== undefined && hidden.has(match) ? match : undefined
}

/**
 * Read the tool registry from one agent's own scope.
 *
 * The scoped read matters: `restrict()` reads the CALLING context's scope, so
 * a registry taken from anywhere else would restrict the wrong view.
 *
 * @param agent - the agent whose visible set is being narrowed.
 */
function scopedTools(agent: AgentLike): ToolsLike | undefined {
  try {
    return lookup<ToolsLike>(agent.ctx, 'tools')
  } catch {
    return undefined
  }
}

/**
 * List every tool name through whichever registry API this product exposes.
 *
 * `definitions()` disappeared in dsh-tools 0.2.3, where the public read is
 * `getAll(scope)`. Reading a missing method used to throw inside the caller's
 * try/catch, which silently left every denied tool visible.
 *
 * @param tools - the registry from the gate's scope.
 */
function toolDefinitions(
  tools: ToolsLike,
): readonly { readonly name: string }[] | undefined {
  const readers: ReadonlyArray<() => readonly { readonly name: string }[] | undefined> = [
    () => (typeof tools.getAll === 'function' ? tools.getAll() : undefined),
    () => (typeof tools.definitions === 'function' ? tools.definitions() : undefined),
  ]
  for (const read of readers) {
    try {
      const value = read()
      // An empty array is a real answer ("this registry has no tools"), while
      // undefined or a throw means the read failed. The caller must not treat
      // those two cases the same: one hides nothing, the other must hide
      // nothing *new* but keep the restriction already in force.
      if (value !== undefined) return value
    } catch {
      // No root selected yet, or this product version has no such read.
    }
  }
  return undefined
}

/** Register one event listener on a context without widening its event map. */
function onEvent<A extends unknown[]>(
  ctx: Context,
  name: string,
  listener: (...args: A) => void,
): () => void {
  return (ctx as unknown as {
    on(event: string, handler: (...args: A) => void): () => void
  }).on(name, listener)
}

/** The policy every gate in this process reads. */
let POLICY: PolicyFile = { version: 1, servers: {} }

/** Last known health of the visibility seam, exposed to the manager state. */
let HEALTH: McpGateHealth = { active: false, reason: '权限门尚未安装' }


/** Read the current gate health for the MCP page. */
export function mcpGateHealth(): McpGateHealth {
  return HEALTH
}

/** Replace the gate health. */
function setHealth(next: McpGateHealth): void {
  HEALTH = next
}

/** Sinks that re-apply the policy after it changes. */
const GATES = new Set<() => void>()

/** Serialises policy reloads so two route writes cannot interleave. */
let loading: Promise<void> | undefined

/**
 * Reload the policy and re-apply it to every live agent.
 *
 * The tool seams are synchronous (`guard` in particular cannot await), so the
 * policy is kept in memory and refreshed here whenever the file changes.
 *
 * @param profileDir - profile directory holding the policy file.
 */
export function reloadGatePolicy(profileDir: string): Promise<void> {
  loading = (loading ?? Promise.resolve())
    .then(async () => {
      POLICY = await readPolicy(profileDir)
      // A temporary grant only means something while the tool is still
      // 「问我」. Reloading the policy is the one moment every source of change
      // (the MCP page, 总是放行, an external edit, removing a server) passes
      // through, so stale grants are dropped here instead of reviving later.
      pruneSessionAllows((server, tool) => permissionOf(POLICY, server, tool) === 'ask')
      for (const apply of GATES) apply()
    })
    .catch(() => undefined)
  return loading
}

/** Re-apply the current in-memory policy without touching the filesystem. */
export function refreshGates(): void {
  for (const apply of GATES) apply()
}

/**
 * Read the permission that decides one registered tool.
 * @param name - model-facing tool name (`mcp__<server>__<tool>`).
 * @returns the decision, or `undefined` when no policy governs this tool.
 */
function decisionFor(name: string): {
  readonly server: string
  readonly tool: string
  readonly permission: ToolPermission
} | undefined {
  for (const server of Object.keys(POLICY.servers)) {
    const prefix = `mcp__${server}__`
    if (!name.startsWith(prefix)) continue
    const tool = name.slice(prefix.length)
    const permission = permissionOf(POLICY, server, tool)
    if (permission === undefined) return undefined
    return { server, tool, permission }
  }
  return undefined
}

/** Why the gate refused a call, in the vocabulary the tool pipeline routes. */
function approvalDenial(
  reason: string,
  code: 'APPROVAL_REJECTED' | 'APPROVAL_CANCELLED' | 'APPROVAL_UNAVAILABLE',
): { readonly kind: 'deny'; readonly reason: string; readonly info: { readonly name: string; readonly code: string } } {
  return { kind: 'deny', reason, info: { name: 'ApprovalError', code } }
}

/**
 * Install the gate on a context that provides `tools` and `agents`.
 *
 * A composition without either one keeps every other seat: the gate simply
 * never activates, and MCP tools behave as they did before.
 *
 * @param ctx - plugin context.
 * @param profileDir - profile directory holding the policy file.
 * @param options - audit location and writer override.
 */
export function installMcpToolGate(ctx: Context, profileDir: string, options: McpGateOptions = {}): void {
  try {
    void reloadGatePolicy(profileDir)
    installGate(ctx, profileDir, options)
    watchPolicyFile(ctx, profileDir)
  } catch (error: unknown) {
    // A gate that cannot install must not take this plugin, and the Host's
    // other seats, down with it — but it must not look installed either.
    const message = error instanceof Error ? error.message : String(error)
    setHealth({ active: false, reason: `权限门安装失败：${message}` })
  }
}

/** What the gate may tune; production passes nothing. */
export interface McpGateOptions {
  /**
   * Directory receiving one `<sessionId>.jsonl` audit file per session;
   * defaults to `$DSH_HOME/session-map/approvals`.
   */
  readonly auditDir?: string
  /** Test seam for the one line writer; defaults to the on-disk appender. */
  readonly auditSink?: ApprovalAuditSink
}

/**
 * Reload the policy when the file is edited outside this plugin.
 *
 * The routes reload after their own writes, but a human editing
 * `mcp-tool-policy.json` (or a second window doing it) used to need a full
 * restart before the gate noticed. Watching the profile directory rather than
 * the file keeps the watcher alive across the atomic rename the writer uses.
 *
 * @param ctx - plugin context, for lifetime ownership.
 * @param profileDir - profile directory holding the policy file.
 */
function watchPolicyFile(ctx: Context, profileDir: string): void {
  try {
    let timer: ReturnType<typeof setTimeout> | undefined
    const watcher = watch(profileDir, { persistent: false }, (_event, filename) => {
      if (filename !== null && String(filename) !== POLICY_FILE_NAME) return
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        void reloadGatePolicy(profileDir)
      }, 150)
      timer.unref?.()
    })
    watcher.on('error', () => {
      watcher.close()
    })
    ctx.effect(() => () => {
      if (timer !== undefined) clearTimeout(timer)
      watcher.close()
    })
  } catch {
    // No watcher (missing directory, unsupported platform): the routes still
    // reload after their own writes, which covers every edit made in the UI.
  }
}

/** Register the three seams; kept separate so one failure cannot escape `apply`. */
function installGate(ctx: Context, profileDir: string, options: McpGateOptions): void {
  ctx.inject(['tools', 'agents'], (scope) => {
    const tools = lookup<ToolsLike>(scope, 'tools')
    const agents = lookup<AgentsLike>(scope, 'agents')
    if (tools === undefined || agents === undefined) {
      setHealth({ active: false, reason: '当前 profile 没有 tools / agents 服务' })
      return
    }
    const auditDir = options.auditDir ?? approvalAuditDir(resolveDshHome())
    if (
      typeof tools.getAll !== 'function'
      && typeof tools.definitions !== 'function'
    ) {
      setHealth({
        active: true,
        reason: '工具注册表没有 getAll() / definitions()，禁止的工具可能仍然可见',
      })
    } else {
      // The seams are installed as soon as this callback runs; `active` must not
      // wait for the first Agent, or a fresh Host reports "not installed".
      setHealth({ active: true })
    }

    /** One agent's applied restriction, so a re-apply replaces instead of stacking. */
    const applied = new Map<AgentLike, { key: string; dispose: () => void }>()

    /** Agents that were disposed; a late `tools/change` must not re-restrict them. */
    const disposedAgents = new WeakSet<AgentLike>()

    /**
     * Every MCP server name the composition knows, longest first.
     *
     * The names disambiguate `a` from `a__b`: a tool name alone cannot say
     * which one it belongs to. Refreshed whenever tools change, which is also
     * when servers appear or disappear.
     */
    let knownServers: readonly string[] = []
    const refreshKnownServers = (): void => {
      const manager = lookup<McpManagerLike>(scope, 'mcpManager')
      if (manager === undefined || typeof manager.list !== 'function') {
        knownServers = []
        return
      }
      try {
        const names: string[] = []
        for (const view of manager.list()) {
          const name = typeof view?.name === 'string' ? view.name : ''
          if (name !== '') names.push(name)
        }
        knownServers = names.sort((a, b) => b.length - a.length)
      } catch {
        knownServers = []
      }
    }

    /**
     * Hidden tool names for one Agent, from the unrestricted global view.
     *
     * Two sources compose here: the profile-wide per-tool policy, and the
     * Session's own hidden server set. A server's tools arrive and leave as it
     * connects, so the answer is recomputed from the registry instead of being
     * stored.
     *
     * Returns undefined when the registry cannot be read. `sync` keeps the
     * previous restriction in that case instead of lifting it: a failed read
     * must never reveal a tool an earlier pass had hidden.
     *
     * @param agent - agent whose Session-scoped part is being answered.
     */
    const hiddenNames = (agent: AgentLike): string[] | undefined => {
      const definitions = toolDefinitions(tools)
      if (definitions === undefined) {
        setHealth({
          active: true,
          reason: '读取工具注册表失败，已保留上一次的可见性限制',
        })
        return undefined
      }
      const sessionId = sessionIdOf(agent)
      const sessionHidden = hiddenServersOf(sessionId)
      const hideEveryMcp = defaultHidesSession(sessionId)
      const hidden: string[] = []
      for (const definition of definitions) {
        const decision = decisionFor(definition.name)
        if (decision !== undefined && decision.permission === 'deny') {
          hidden.push(definition.name)
          continue
        }
        // The profile default keeps every MCP tool out of a Session that never
        // chose its own visibility. The namespace prefix is the only marker the
        // registry offers; a non-MCP tool is never touched.
        if (hideEveryMcp && definition.name.startsWith('mcp__')) {
          hidden.push(definition.name)
          continue
        }
        if (sessionHidden.size > 0 && hiddenServerOf(definition.name, sessionHidden, knownServers) !== undefined) {
          hidden.push(definition.name)
        }
      }
      setHealth({ active: true })
      return hidden.sort()
    }

    /**
     * Re-entrancy latch.
     *
     * `restrict()` and its disposer emit `tools/change` SYNCHRONOUSLY, so the
     * listener below runs again inside the very call that is changing the
     * restriction. Without this latch the gate re-enters itself forever.
     */
    let applying = false

    /** Set once the owning scope tears down, so late emissions do nothing. */
    let toreDown = false

    /** Apply the visible-set restriction to one agent. */
    const sync = (agent: AgentLike): void => {
      if (applying || toreDown || disposedAgents.has(agent)) return
      const previous = applied.get(agent)
      let deny: string[] | undefined
      try {
        deny = hiddenNames(agent)
      } catch {
        return
      }
      // Keep the restriction already in force when the registry read failed.
      if (deny === undefined) return
      const key = deny.join('\n')
      if (previous !== undefined && previous.key === key) return
      // Nothing to hide: lift an earlier restriction instead of asking the
      // registry for an empty one (which `restrict()` rejects as a filter).
      if (deny.length === 0) {
        previous?.dispose()
        applied.delete(agent)
        return
      }

      applying = true
      try {
        previous?.dispose()
        // Record the intent BEFORE the call: `restrict()` emits on the way in,
        // and the listener would otherwise see the stale (or absent) entry and
        // start a second pass.
        applied.set(agent, { key, dispose: noop })
        const dispose = scopedTools(agent)?.restrict({ deny })
        if (dispose === undefined) {
          applied.delete(agent)
          return
        }
        applied.set(agent, { key, dispose })
      } catch {
        // A tool that vanished between the read and the restrict must never
        // take the agent loop down with it.
        applied.delete(agent)
      } finally {
        applying = false
      }
    }

    /** Re-apply to every agent this gate has already seen. */
    const syncAll = (): void => {
      if (applying || toreDown) return
      refreshKnownServers()
      for (const agent of agents.list()) sync(agent)
      for (const agent of applied.keys()) sync(agent)
    }

    // 1. Visibility: the model never receives a schema for a hidden tool.
    onEvent(scope, 'agent/created', (payload: { agent: AgentLike }) => {
      sync(payload.agent)
    })
    // A disposed Agent keeps no scope to restrict; dropping its entry keeps
    // long-running Hosts from accumulating dead Agents in this map.
    onEvent(scope, 'agent/disposed', (payload: { agent: AgentLike }) => {
      disposedAgents.add(payload.agent)
      const entry = applied.get(payload.agent)
      if (entry === undefined) return
      applied.delete(payload.agent)
      try {
        entry.dispose()
      } catch {
        // The Agent's scope may already be torn down.
      }
    })
    // Tool registrations come and go (server connect, reconnect, tool-list
    // change), and asynchronously after the first agent exists.
    onEvent(scope, 'tools/change', syncAll)

    // 2. Approval: an `ask` tool waits for this plugin's own card.
    //
    // This deliberately does not return `{ kind: 'ask' }`: the product's
    // approval service rejects every ask under the Full access preset
    // (`approval: 'never'`) before an answerer is consulted. Doing the
    // round-trip here keeps a tool whose own permission is 「问我」 interactive
    // in every preset, and lets the card offer a persistent 总是放行 answer.
    onEvent(
      scope,
      'tools/pre-execute',
      async (
        exec: ToolCallLike,
        next: () => Promise<unknown>,
      ): Promise<unknown> => {
        // A Session-hidden server is refused before the approval card: asking
        // the user to allow a tool they just hid, and recording that allow
        // against a call the guard then refuses, is worse than the refusal.
        const agentSessionId = sessionIdOf(exec.agent)
        if (defaultHidesSession(agentSessionId) && exec.name.startsWith('mcp__')) {
          return {
            kind: 'deny',
            reason: 'MCP 工具在本会话默认不启用；在会话的 MCP 面板里打开需要的那台',
          }
        }
        const hiddenServer = hiddenServerOf(
          exec.name,
          hiddenServersOf(agentSessionId),
          knownServers,
        )
        if (hiddenServer !== undefined) {
          return { kind: 'deny', reason: `MCP 服务器 ${hiddenServer} 在本会话被隐藏了` }
        }
        const decision = decisionFor(exec.name)
        if (decision === undefined || decision.permission !== 'ask') return next()
        if (exec.signal?.aborted === true) return { kind: 'cancel' }

        const sessionId = exec.agent?.id === undefined ? undefined : String(exec.agent.id)
        // 「仅本会话允许」 answered an earlier card for this exact Session and
        // tool: skip the card, leaving the profile policy at `ask`.
        if (isToolAllowedInSession(sessionId, decision.server, decision.tool)) return next()

        const argKeys = argumentKeys(exec.arguments)
        const audit = createApprovalAudit(
          sessionId === undefined ? undefined : { dir: auditDir, sessionId },
          {
            server: decision.server,
            tool: decision.tool,
            toolName: exec.name,
            ...exec.callId === undefined ? {} : { callId: exec.callId },
            argKeys,
          },
          options.auditSink,
        )
        const askedAt = new Date().toISOString()
        let approvalId: string | undefined
        const result = await requestToolApproval({
          sessionId,
          server: decision.server,
          tool: decision.tool,
          toolName: exec.name,
          ...exec.callId === undefined ? {} : { callId: exec.callId },
          argKeys,
          arguments: exec.arguments,
          signal: exec.signal,
          onAsked: audit === undefined
            ? undefined
            : (view) => {
                audit.asked(view.id, askedAt)
                // Publish the id only after the append succeeds: a decided
                // event without its asked pair is worse than no audit at all.
                approvalId = view.id
              },
        })

        /**
         * Append the decided event. A failed append on a grant fails the call
         * closed: a decision that cannot be logged must not authorize a tool.
         */
        const auditDecision = (outcome: McpApprovalAuditOutcome, policyWritten = false): string | undefined => {
          if (audit === undefined || approvalId === undefined) return undefined
          try {
            audit.decided(approvalId, outcome, policyWritten, new Date().toISOString())
            return undefined
          } catch (error) {
            return `审批结果记录失败：${error instanceof Error ? error.message : String(error)}`
          }
        }

        if (result.kind === 'allow') {
          const failure = auditDecision('allow')
          if (failure !== undefined) return approvalDenial(failure, 'APPROVAL_UNAVAILABLE')
          return next()
        }

        if (result.kind === 'session') {
          // Fail closed like every other grant: a decision that cannot be
          // recorded must not leave an allowance behind.
          const failure = auditDecision('session')
          if (failure !== undefined) return approvalDenial(failure, 'APPROVAL_UNAVAILABLE')
          if (sessionId !== undefined) {
            allowToolForSession(sessionId, decision.server, decision.tool)
            // A parallel call to the same tool may already be waiting on its
            // own card; the grant covers it too.
            settlePendingApprovalsForTool(sessionId, decision.server, decision.tool)
          }
          return next()
        }

        if (result.kind === 'always') {
          let policyWritten = false
          let policyAudited = false
          try {
            await updateServerPolicy(profileDir, decision.server, (current) => ({
              fallback: current.fallback,
              tools: { ...current.tools, [decision.tool]: 'allow' },
            }))
            policyWritten = true
            await reloadGatePolicy(profileDir)
            audit?.policyChanged({
              from: 'ask',
              to: 'allow',
              ...approvalId === undefined ? {} : { approvalId },
              at: new Date().toISOString(),
            })
            policyAudited = true
            notifyMcpToolAllowed(exec.agent, decision.server, decision.tool)
          } catch {
            // The current call stays allowed even if persistence failed; a
            // write error must not turn an explicit allow into a denial.
          }
          if (policyWritten && audit !== undefined && !policyAudited) {
            // The permission changed, but the change itself could not be
            // audited; refuse this call rather than leave a misleading trail.
            auditDecision('unavailable', true)
            return approvalDenial(
              `权限已写入，但变更审计失败：${decision.server} 上的 ${decision.tool} 未被执行`,
              'APPROVAL_UNAVAILABLE',
            )
          }
          const failure = auditDecision('always', policyWritten)
          if (failure !== undefined) return approvalDenial(failure, 'APPROVAL_UNAVAILABLE')
          return next()
        }

        if (result.kind === 'deny') {
          auditDecision('deny')
          return approvalDenial(
            `用户拒绝了在 ${decision.server} 上执行 ${decision.tool}`,
            'APPROVAL_REJECTED',
          )
        }

        if (result.kind === 'cancelled') {
          auditDecision('cancel')
          return { kind: 'cancel' }
        }

        if (result.kind === 'timeout') {
          auditDecision('timeout')
          return approvalDenial(
            `等待审批超时：${decision.server} 上的 ${decision.tool} 未被执行`,
            'APPROVAL_UNAVAILABLE',
          )
        }

        // result.kind === 'unavailable'
        auditDecision('unavailable')
        const why = result.reason === 'no-client'
          ? '没有可用的审批界面（页面未连接或已关闭）'
          : result.reason === 'no-session'
            ? '这次调用没有可路由的会话'
            : result.reason === 'audit'
              ? '审批审计写入失败'
              : '审批请求未能建立'
        return approvalDenial(`${why}：${decision.server} 上的 ${decision.tool} 未被执行`, 'APPROVAL_UNAVAILABLE')
      },
    )

    // 3. Floor: a denied tool cannot run even if it is somehow still visible.
    //    The Session's hidden set is part of the same floor: a step that
    //    declared these tools before the toggle must not reach the server.
    tools.guard((exec) => {
      const decision = decisionFor(exec.name)
      if (decision !== undefined && decision.permission === 'deny') {
        return { reason: `工具 ${decision.tool} 未在 ${decision.server} 上开启` }
      }
      const agentSessionId = sessionIdOf(exec.agent)
      if (defaultHidesSession(agentSessionId) && exec.name.startsWith('mcp__')) {
        return { reason: '本会话默认不启用 MCP 工具；在 MCP 面板里打开需要的那台' }
      }
      const hiddenServer = hiddenServerOf(exec.name, hiddenServersOf(agentSessionId), knownServers)
      if (hiddenServer !== undefined) {
        return { reason: `MCP 服务器 ${hiddenServer} 在本会话被隐藏了` }
      }
      return undefined
    })

    // 4. Session visibility: a toggle from the composer re-applies at once, so
    //    the next model step declares the narrowed set.
    const unsubscribeVisibility = onSessionVisibilityChanged(syncAll)

    GATES.add(syncAll)
    scope.effect(() => () => {
      // Mark the latch first: disposing a restriction emits `tools/change`,
      // and the listener is still attached while this loop runs.
      toreDown = true
      GATES.delete(syncAll)
      unsubscribeVisibility()
      for (const entry of applied.values()) entry.dispose()
      applied.clear()
    })

    refreshKnownServers()
    for (const agent of agents.list()) sync(agent)
  })
}
