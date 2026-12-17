/**
 * Per-Session MCP tool allowances.
 *
 * 「仅本会话允许」 answers one approval card for the rest of the live Session
 * only: the tool stays `ask` in `mcp-tool-policy.json`, other Sessions keep
 * asking, and nothing is written to disk. The gate reads this map
 * synchronously before it opens a card, so the store lives in Host memory,
 * keyed by sessionId and then by (server, tool).
 *
 * Scope rules:
 * - A Session gets a fresh id, so a new conversation starts with no grants.
 * - A page reload keeps the grants (the Host process still holds them).
 * - A Host or plugin restart drops every grant.
 * - Grants exist only for tools whose current profile policy is `ask`;
 *   `pruneSessionAllows` clears the rest whenever the policy is reloaded.
 *
 * @module dsh-session-map/mcp-manager/session-allows
 */
import { MCP_SERVER_NAME_RE, type McpSessionAllowedTool } from './model'

/** Longest Session id accepted as a map key. */
const MAX_SESSION_ID = 200

/** Longest raw tool name accepted as a map key. */
const MAX_TOOL_NAME = 200

/** Separator that can never appear in a validated server or tool name. */
const KEY_SEP = '\u0000'

/** sessionId -> (server\0tool -> allowance). */
const ALLOWS = new Map<string, Map<string, McpSessionAllowedTool>>()

/** Whether one untrusted Session id may key the table. */
function validSessionId(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const id = value.trim()
  if (id.length === 0 || id.length > MAX_SESSION_ID) return false
  return !/[\s"'<>]/.test(id)
}

/** A normalized raw tool name, or undefined when it cannot be one. */
function validToolName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const tool = value.trim()
  if (tool.length === 0 || tool.length > MAX_TOOL_NAME) return undefined
  if (tool.includes(KEY_SEP)) return undefined
  return tool
}

/** Resolve one exact (server, tool) pair, or undefined when malformed. */
function pairOf(server: unknown, tool: unknown): McpSessionAllowedTool | undefined {
  if (typeof server !== 'string' || !MCP_SERVER_NAME_RE.test(server)) return undefined
  const name = validToolName(tool)
  if (name === undefined) return undefined
  return { server, tool: name }
}

/** Stable map key for one pair. */
function keyOf(pair: McpSessionAllowedTool): string {
  return `${pair.server}${KEY_SEP}${pair.tool}`
}

/**
 * Allow one tool for the rest of one Session. Idempotent; invalid input is
 * ignored so a malformed wire value cannot create an entry that never matches.
 */
export function allowToolForSession(sessionId: string, server: string, tool: string): void {
  if (!validSessionId(sessionId)) return
  const pair = pairOf(server, tool)
  if (pair === undefined) return
  let entries = ALLOWS.get(sessionId)
  if (entries === undefined) {
    entries = new Map<string, McpSessionAllowedTool>()
    ALLOWS.set(sessionId, entries)
  }
  entries.set(keyOf(pair), pair)
}

/**
 * Revoke one tool from one Session.
 * @returns whether an entry was removed.
 */
export function revokeToolForSession(sessionId: string, server: string, tool: string): boolean {
  if (!validSessionId(sessionId)) return false
  const pair = pairOf(server, tool)
  if (pair === undefined) return false
  const entries = ALLOWS.get(sessionId)
  if (entries === undefined) return false
  const removed = entries.delete(keyOf(pair))
  if (entries.size === 0) ALLOWS.delete(sessionId)
  return removed
}

/**
 * Whether one Session currently has a temporary allowance for this tool.
 */
export function isToolAllowedInSession(
  sessionId: string | undefined,
  server: string,
  tool: string,
): boolean {
  if (sessionId === undefined || !validSessionId(sessionId)) return false
  return ALLOWS.get(sessionId.trim())?.has(`${server}${KEY_SEP}${tool}`) === true
}

/**
 * Every temporary allowance of one Session, sorted by server then tool.
 */
export function listSessionAllows(sessionId: string | undefined): readonly McpSessionAllowedTool[] {
  if (sessionId === undefined || !validSessionId(sessionId)) return []
  const entries = ALLOWS.get(sessionId.trim())
  if (entries === undefined) return []
  return [...entries.values()].sort(
    (a, b) => a.server.localeCompare(b.server, 'en') || a.tool.localeCompare(b.tool, 'en'),
  )
}

/**
 * Drop every allowance that no longer satisfies `keep`.
 *
 * Called after the profile policy is loaded or reloaded: a tool that became
 * `allow` or `deny` (or was removed with its server) must not keep a stale
 * grant that would revive if the policy later returns to `ask`.
 *
 * @param keep - predicate over the (server, tool) pair.
 * @returns how many entries were removed.
 */
export function pruneSessionAllows(keep: (server: string, tool: string) => boolean): number {
  let removed = 0
  for (const [sessionId, entries] of ALLOWS) {
    for (const [key, pair] of entries) {
      if (keep(pair.server, pair.tool)) continue
      entries.delete(key)
      removed += 1
    }
    if (entries.size === 0) ALLOWS.delete(sessionId)
  }
  return removed
}

/** Test-only: drop every allowance. */
export function resetSessionAllowsForTests(): void {
  ALLOWS.clear()
}
