/**
 * Browser-side transport for the MCP manager tab.
 *
 * Owns the same-origin fetch calls, envelope decoding and the AbortSignal
 * plumbing. Split out of `client.ts` so a wire change and a layout change never
 * touch the same file.
 *
 * @module dsh-session-map/mcp-manager/runtime
 */
import type { Context } from '@deepseek-ai/cordis'
import {
  MCP_MANAGER_ROUTE,
  adoptFromEnvelope,
  checkOkEnvelope,
  diagnoseFromEnvelope,
  exportFromEnvelope,
  oauthPollFromEnvelope,
  oauthStartFromEnvelope,
  stateFromEnvelope,
  sessionAllowedToolsFromEnvelope,
  sessionStateFromEnvelope,
  type McpAdoptEnvelope,
  type McpAdoptResult,
  type McpDefaultEnvelope,
  type McpDiagnoseEnvelope,
  type McpDiagnoseResult,
  type McpExportEnvelope,
  type McpExportResult,
  type McpManagerState,
  type McpOAuthPollEnvelope,
  type McpOAuthPollResult,
  type McpOAuthStartEnvelope,
  type McpOAuthStartResult,
  type McpOkEnvelope,
  type McpServerInput,
  type McpSessionAllowedTool,
  type McpSessionAllowedToolsEnvelope,
  type McpSessionState,
  type McpSessionStateEnvelope,
  type McpStateEnvelope,
  type McpWarning,
  type ToolPermission,
} from './model'

/** Everything the tab needs from its Host. */
export interface McpActionResult {
  /** Present when the patch was written but the loader could not apply it. */
  readonly warning?: McpWarning
}

export interface McpManagerRuntime {
  /** Read the assembled MCP manager state; `fresh` bypasses the probe cache. */
  loadState(signal: AbortSignal, fresh?: boolean): Promise<McpManagerState>
  /** Create or update one server. */
  saveServer(input: McpServerInput, signal: AbortSignal): Promise<McpActionResult>
  /** Enable or disable one server by name. */
  toggleServer(name: string, enabled: boolean, signal: AbortSignal): Promise<McpActionResult>
  /** Retry one server: re-probe and re-apply its loader entry. */
  reconnect(name: string, signal: AbortSignal): Promise<McpManagerState>
  /** Remove one server by name. */
  removeServer(name: string, signal: AbortSignal): Promise<McpActionResult>
  /** Adopt out-of-block rows into the managed block. */
  adoptUnmanaged(
    names: readonly string[] | undefined,
    signal: AbortSignal,
  ): Promise<McpAdoptResult>
  /** Import Claude/Codex-style JSON text. */
  importText(text: string, signal: AbortSignal): Promise<McpActionResult>
  /** Export current servers as mcpServers JSON. */
  exportText(signal: AbortSignal): Promise<McpExportResult>
  /** Run a one-shot diagnose probe. */
  diagnose(name: string, signal: AbortSignal): Promise<McpDiagnoseResult>
  /** Start an OAuth flow for an HTTP server. */
  oauthStart(name: string, signal: AbortSignal): Promise<McpOAuthStartResult>
  /** Poll an OAuth flow until done/error. */
  oauthPoll(flowId: string, signal: AbortSignal): Promise<McpOAuthPollResult>
  /** Refresh one HTTP server's token with its stored refresh token. */
  oauthRefresh(name: string, signal: AbortSignal): Promise<McpManagerState>
  /** Answer one tool of one server. */
  setToolPermission(
    name: string,
    tool: string,
    permission: ToolPermission,
    signal: AbortSignal,
  ): Promise<McpManagerState>
  /** Answer every tool of one server at once. */
  setAllToolPermissions(
    name: string,
    permission: ToolPermission,
    signal: AbortSignal,
  ): Promise<McpManagerState>
  /** Read one Session's MCP visibility for the composer chip. */
  loadSessionState(sessionId: string, signal: AbortSignal): Promise<McpSessionState>
  /** Replace one Session's hidden server set; answers the new state. */
  setSessionHidden(
    sessionId: string,
    hidden: readonly string[],
    signal: AbortSignal,
  ): Promise<McpSessionState>
  /** Read one Session's temporary tool allowances for the composer strip. */
  loadSessionAllowedTools(
    sessionId: string,
    signal: AbortSignal,
  ): Promise<readonly McpSessionAllowedTool[]>
  /** Revoke one temporary allowance; answers the remaining allowances. */
  revokeSessionAllowedTool(
    sessionId: string,
    server: string,
    tool: string,
    signal: AbortSignal,
  ): Promise<readonly McpSessionAllowedTool[]>
  /** Set the profile-wide default for Sessions without their own entry. */
  setSessionDefault(enabled: boolean, signal: AbortSignal): Promise<boolean>
}

/** One Host request description. */
interface HostRequest {
  readonly method: 'GET' | 'POST'
  readonly body?: unknown
}

/** Absolute same-origin URL, or the path under SSR/tests. */
function routeUrl(path: string): string {
  const base = typeof document === 'undefined' ? undefined : document.baseURI
  return base === undefined ? path : new URL(path, base).toString()
}

/** Whether an unknown thrown value is an abort. */
export function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null
    && (error as { readonly name?: unknown }).name === 'AbortError'
}

/** Whether the caller's signal cancelled the request. */
export function aborted(signal: AbortSignal, error: unknown): boolean {
  return signal.aborted || isAbortError(error)
}

/** Untyped body to one envelope type after a shape guard. */
function envelopeOf<T>(body: unknown): T {
  if (typeof body !== 'object' || body === null) {
    throw new Error('Host 返回的 MCP 数据格式不正确')
  }
  return body as T
}

/** Fetch one Host route and decode its JSON body. */
async function requestHost(path: string, request: HostRequest, signal: AbortSignal): Promise<unknown> {
  try {
    const init: RequestInit = { method: request.method, cache: 'no-store', signal }
    if (request.method === 'POST') {
      init.headers = { 'Content-Type': 'application/json' }
      if (request.body !== undefined) init.body = JSON.stringify(request.body)
    }
    const response = await fetch(routeUrl(path), init)
    const text = await response.text()
    if (text === '') {
      throw new Error(`Host 没有返回 MCP 数据（HTTP ${response.status}）`)
    }
    try {
      return JSON.parse(text) as unknown
    } catch {
      throw new Error(`Host 返回了无法解析的响应（HTTP ${response.status}）`)
    }
  } catch (error) {
    if (aborted(signal, error)) throw error
    throw error instanceof Error ? error : new Error(String(error))
  }
}

/**
 * Build the tab runtime over the running page.
 * @param _ctx - browser root context (unused; same-origin HTTP only).
 */
export function createMcpManagerRuntime(_ctx: Context): McpManagerRuntime {
  return {
    async loadState(signal, fresh) {
      const query = fresh === true ? '?fresh=1' : ''
      const body = await requestHost(`${MCP_MANAGER_ROUTE}/state${query}`, { method: 'GET' }, signal)
      return stateFromEnvelope(envelopeOf<McpStateEnvelope>(body))
    },
    async saveServer(input, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/server`,
        { method: 'POST', body: input },
        signal,
      )
      return { warning: checkOkEnvelope(envelopeOf<McpOkEnvelope>(body)) }
    },
    async toggleServer(name, enabled, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/toggle`,
        { method: 'POST', body: { name, enabled } },
        signal,
      )
      return { warning: checkOkEnvelope(envelopeOf<McpOkEnvelope>(body)) }
    },
    async reconnect(name, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/reconnect`,
        { method: 'POST', body: { name } },
        signal,
      )
      return stateFromEnvelope(envelopeOf<McpStateEnvelope>(body))
    },
    async removeServer(name, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/remove`,
        { method: 'POST', body: { name } },
        signal,
      )
      return { warning: checkOkEnvelope(envelopeOf<McpOkEnvelope>(body)) }
    },
    async adoptUnmanaged(names, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/adopt`,
        { method: 'POST', body: names === undefined ? {} : { names } },
        signal,
      )
      return adoptFromEnvelope(envelopeOf<McpAdoptEnvelope>(body))
    },
    async importText(text, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/import`,
        { method: 'POST', body: { text } },
        signal,
      )
      return { warning: checkOkEnvelope(envelopeOf<McpOkEnvelope>(body)) }
    },
    async exportText(signal) {
      const body = await requestHost(`${MCP_MANAGER_ROUTE}/export`, { method: 'GET' }, signal)
      return exportFromEnvelope(envelopeOf<McpExportEnvelope>(body))
    },
    async diagnose(name, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/diagnose`,
        { method: 'POST', body: { name } },
        signal,
      )
      return diagnoseFromEnvelope(envelopeOf<McpDiagnoseEnvelope>(body))
    },
    async oauthStart(name, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/oauth/start`,
        { method: 'POST', body: { name } },
        signal,
      )
      return oauthStartFromEnvelope(envelopeOf<McpOAuthStartEnvelope>(body))
    },
    async oauthPoll(flowId, signal) {
      const query = new URLSearchParams({ flowId })
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/oauth/poll?${query.toString()}`,
        { method: 'GET' },
        signal,
      )
      return oauthPollFromEnvelope(envelopeOf<McpOAuthPollEnvelope>(body))
    },
    async oauthRefresh(name, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/oauth/refresh`,
        { method: 'POST', body: { name } },
        signal,
      )
      return stateFromEnvelope(envelopeOf<McpStateEnvelope>(body))
    },
    async setToolPermission(name, tool, permission, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/tools`,
        { method: 'POST', body: { name, tool, permission } },
        signal,
      )
      return stateFromEnvelope(envelopeOf<McpStateEnvelope>(body))
    },
    async setAllToolPermissions(name, permission, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/tools`,
        { method: 'POST', body: { name, bulk: permission } },
        signal,
      )
      return stateFromEnvelope(envelopeOf<McpStateEnvelope>(body))
    },
    async loadSessionState(sessionId, signal) {
      const query = new URLSearchParams({ sessionId }).toString()
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/session-state?${query}`,
        { method: 'GET' },
        signal,
      )
      return sessionStateFromEnvelope(envelopeOf<McpSessionStateEnvelope>(body))
    },
    async setSessionHidden(sessionId, hidden, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/session-visibility`,
        { method: 'POST', body: { sessionId, hidden } },
        signal,
      )
      return sessionStateFromEnvelope(envelopeOf<McpSessionStateEnvelope>(body))
    },
    async loadSessionAllowedTools(sessionId, signal) {
      const query = new URLSearchParams({ sessionId }).toString()
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/session-allows?${query}`,
        { method: 'GET' },
        signal,
      )
      return sessionAllowedToolsFromEnvelope(envelopeOf<McpSessionAllowedToolsEnvelope>(body))
    },
    async revokeSessionAllowedTool(sessionId, server, tool, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/session-allows/revoke`,
        { method: 'POST', body: { sessionId, server, tool } },
        signal,
      )
      return sessionAllowedToolsFromEnvelope(envelopeOf<McpSessionAllowedToolsEnvelope>(body))
    },
    async setSessionDefault(enabled, signal) {
      const body = await requestHost(
        `${MCP_MANAGER_ROUTE}/session-default`,
        { method: 'POST', body: { enabled } },
        signal,
      )
      const envelope = envelopeOf<McpDefaultEnvelope>(body)
      if (!envelope.ok) throw new Error(envelope.error.message)
      return envelope.defaultEnabled
    },
  }
}
