/**
 * Host-side queue of MCP tool calls waiting for a human answer.
 *
 * The product's approval service rejects every ask when the session policy is
 * `'never'` (the Full access preset), which is exactly when a tool whose own
 * permission is 「问我」 should still stop. So the permission gate asks here
 * instead: `tools/pre-execute` waits for one browser decision, and the browser
 * polls this queue through the manager's same-origin routes.
 *
 * A request that nobody answers settles as a timeout after
 * {@link MCP_APPROVAL_TIMEOUT_MS}; an aborted call settles as cancelled and a
 * browser that never polls settles as unavailable after a short grace, so a
 * closed page does not leave the tool waiting for minutes.
 *
 * @module dsh-session-map/mcp-manager/approval-broker
 */
import { randomUUID } from 'node:crypto'
import {
  isObject,
  type McpApprovalDecision,
  type McpApprovalField,
  type McpPendingApproval,
} from './model'

/** How long a pending approval waits for the browser before timing out. */
export const MCP_APPROVAL_TIMEOUT_MS = 300_000

/** How long a new request waits for the first browser poll before failing closed. */
export const MCP_APPROVAL_CLIENT_GRACE_MS = 3_000

/** A browser poll older than this counts as no attached approval UI. */
export const MCP_APPROVAL_CLIENT_FRESH_MS = 5_000

/** Argument rows the card shows before falling back to the raw block. */
const MAX_FIELDS = 6

/** Longest single argument value sent to the card. */
const MAX_FIELD_CHARS = 180

/** Longest raw argument document sent to the card. */
const MAX_RAW_CHARS = 4_000

/** One pending request plus its settlement handle. */
interface PendingEntry {
  readonly view: McpPendingApproval
  settle(result: McpApprovalResult): void
}

/** Why a request ended without a grant or an explicit refusal. */
export type McpApprovalStopReason = 'timeout' | 'cancelled' | 'no-session' | 'no-client' | 'audit'

/** Closed outcome of one approval request. */
export type McpApprovalResult =
  | { readonly kind: 'allow' }
  | { readonly kind: 'deny' }
  | { readonly kind: 'always' }
  | { readonly kind: 'session' }
  | { readonly kind: 'timeout' }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'unavailable'; readonly reason: McpApprovalStopReason }

/** Requests currently waiting for an answer, keyed by id. */
const PENDING = new Map<string, PendingEntry>()

/** One call the gate wants a human to decide. */
export interface ApprovalRequestInput {
  /** Session the call belongs to; a call without one fails closed. */
  readonly sessionId: string | undefined
  readonly server: string
  readonly tool: string
  readonly toolName: string
  readonly arguments: unknown
  /** Correlated tool call, kept for the audit trail. */
  readonly callId?: string | undefined
  /** Argument names only; values never enter the audit log. */
  readonly argKeys?: readonly string[]
  readonly signal?: AbortSignal | undefined
  /**
   * Audit the request before it becomes visible. A throw fails the request
   * closed: no unlogged approval is ever queued.
   */
  readonly onAsked?: ((view: McpPendingApproval) => void) | undefined
}

/** Wall-clock of the last browser poll; undefined until one connects. */
let lastClientSeenAt: number | undefined

/** Record one browser poll of the approval queue. */
export function noteApprovalClientSeen(now = Date.now()): void {
  lastClientSeenAt = now
}

/** Whether a browser polled recently enough to own a card. */
function clientIsFresh(now = Date.now()): boolean {
  return lastClientSeenAt !== undefined && now - lastClientSeenAt <= MCP_APPROVAL_CLIENT_FRESH_MS
}

/**
 * Ask the browser for one decision.
 * @param input - call identity, arguments and cancellation.
 * @returns the decision; denial is also the timeout and abort outcome.
 */
export function requestToolApproval(input: ApprovalRequestInput): Promise<McpApprovalResult> {
  const sessionId = input.sessionId
  if (sessionId === undefined || sessionId === '') {
    return Promise.resolve({ kind: 'unavailable', reason: 'no-session' })
  }

  const id = randomUUID()
  const { fields, raw } = summarizeArguments(input.arguments)
  const view: McpPendingApproval = {
    id,
    sessionId,
    server: input.server,
    tool: input.tool,
    toolName: input.toolName,
    fields,
    raw,
    createdAt: new Date().toISOString(),
  }

  try {
    input.onAsked?.(view)
  } catch {
    return Promise.resolve({ kind: 'unavailable', reason: 'audit' })
  }

  return new Promise<McpApprovalResult>((resolve) => {
    let timeout: ReturnType<typeof setTimeout> | undefined
    let grace: ReturnType<typeof setTimeout> | undefined
    let settled = false

    const settle = (result: McpApprovalResult): void => {
      if (settled) return
      settled = true
      if (timeout !== undefined) clearTimeout(timeout)
      if (grace !== undefined) clearTimeout(grace)
      input.signal?.removeEventListener('abort', onAbort)
      PENDING.delete(id)
      resolve(result)
    }
    const onAbort = (): void => { settle({ kind: 'cancelled' }) }

    // A page that never polls means no card can be shown. Give the tab one
    // poll interval to announce itself, then fail closed instead of waiting
    // the full five minutes for an answer that cannot arrive.
    grace = setTimeout(() => {
      if (!clientIsFresh()) settle({ kind: 'unavailable', reason: 'no-client' })
    }, MCP_APPROVAL_CLIENT_GRACE_MS)
    grace.unref?.()

    timeout = setTimeout(() => { settle({ kind: 'timeout' }) }, MCP_APPROVAL_TIMEOUT_MS)
    timeout.unref?.()

    if (input.signal !== undefined) {
      if (input.signal.aborted) {
        settle({ kind: 'cancelled' })
        return
      }
      input.signal.addEventListener('abort', onAbort, { once: true })
    }

    PENDING.set(id, {
      view,
      settle: (result) => { settle(result) },
    })
  })
}

/**
 * List pending requests, oldest first.
 * @param sessionId - optional session filter.
 */
export function listPendingApprovals(sessionId?: string): McpPendingApproval[] {
  const out: McpPendingApproval[] = []
  for (const entry of PENDING.values()) {
    if (sessionId !== undefined && entry.view.sessionId !== sessionId) continue
    out.push(entry.view)
  }
  return out.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/**
 * Answer one pending request.
 * @param id - request id.
 * @param decision - the human's answer.
 * @returns whether a live request consumed the answer.
 */
export function answerPendingApproval(id: string, decision: McpApprovalDecision): boolean {
  const entry = PENDING.get(id)
  if (entry === undefined) return false
  entry.settle({ kind: decision })
  return true
}

/**
 * Settle every other pending request for one Session's exact tool.
 *
 * Answering「仅本会话允许」grants the tool for the rest of the Session, so a
 * second call to the same tool that was already waiting for its own card must
 * not ask again. Requests from other Sessions, or for other tools, are left
 * untouched.
 *
 * @param sessionId - Session that just gained the allowance.
 * @param server - MCP server name.
 * @param tool - raw tool name on that server.
 * @param result - settlement to apply; defaults to the session grant.
 * @returns how many queued requests were settled.
 */
export function settlePendingApprovalsForTool(
  sessionId: string,
  server: string,
  tool: string,
  result: McpApprovalResult = { kind: 'session' },
): number {
  let settled = 0
  for (const entry of [...PENDING.values()]) {
    const view = entry.view
    if (view.sessionId !== sessionId || view.server !== server || view.tool !== tool) continue
    entry.settle(result)
    settled += 1
  }
  return settled
}

/** Settle every request as cancelled; used when the Host tears down or in tests. */
export function clearPendingApprovals(): void {
  for (const entry of [...PENDING.values()]) entry.settle({ kind: 'cancelled' })
}

/**
 * Render lossless call arguments as compact rows plus a truncated document.
 * @param value - parsed tool arguments.
 */
function summarizeArguments(value: unknown): {
  readonly fields: readonly McpApprovalField[]
  readonly raw: string
} {
  const raw = truncate(safeJson(value), MAX_RAW_CHARS)
  const fields: McpApprovalField[] = []
  if (isObject(value)) {
    for (const [key, item] of Object.entries(value).slice(0, MAX_FIELDS)) {
      const text = typeof item === 'string' ? item : safeJson(item)
      fields.push({ key, value: truncate(text, MAX_FIELD_CHARS) })
    }
  }
  return { fields, raw }
}

/**
 * JSON-stringify without throwing on a value JSON cannot carry.
 * @param value - any argument value.
 */
function safeJson(value: unknown): string {
  try {
    const text = JSON.stringify(value, null, 2)
    return text === undefined ? String(value) : text
  } catch {
    return String(value)
  }
}

/**
 * Cut a long value at a readable boundary.
 * @param text - source text.
 * @param max - maximum characters.
 */
function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}…`
}
