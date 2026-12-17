/**
 * Shared vocabulary for the Conversation → MCP tab.
 *
 * Manages native `@deepseek-ai/dsh-mcp-client` rows in the current profile's
 * `cordis.patch.yml`, kept inside a marker-delimited block owned by this plugin.
 * The Host half owns filesystem I/O, probes, OAuth, and loader hot-apply; the
 * browser half renders the approved design screens and talks only through the
 * same-origin route family below.
 *
 * This module stays platform-neutral — no Node imports — because the browser
 * bundle imports it too.
 *
 * @module dsh-session-map/mcp-manager/model
 */

/** Route family shared by the Host routes and the browser tab. */
export const MCP_MANAGER_ROUTE = '/plugin-mcp-manager'

/** Marker that opens this plugin's managed block inside cordis.patch.yml. */
export const MCP_BLOCK_BEGIN = '# >>> dsh-session-map:mcp:begin'

/** Marker that closes this plugin's managed block inside cordis.patch.yml. */
export const MCP_BLOCK_END = '# <<< dsh-session-map:mcp:end'

/** Package name every managed row must carry. */
export const MCP_CLIENT_PACKAGE = '@deepseek-ai/dsh-mcp-client'

/** Prefix for row ids this plugin creates (`mcp-session-map-<serverName>`). */
export const MCP_ROW_ID_PREFIX = 'mcp-session-map-'

/** serverName / namespace rule from dsh-mcp-client. */
export const MCP_SERVER_NAME_RE = /^[A-Za-z0-9_-]{1,32}$/

/** Default tools/call timeout, matching the product. */
export const MCP_DEFAULT_TIMEOUT_MS = 60_000

/**
 * Display stand-in for a secret-looking env / header value.
 *
 * The browser never receives the real secret. When a form saves a value equal
 * to this mask, the Host reads it as "leave the stored value alone" instead of
 * writing eight bullets over the token.
 */
export const MCP_SECRET_MASK = '••••••••'

/** Client version reported to MCP servers by the probe and diagnose calls. */
export const MCP_CLIENT_VERSION = '0.12.1'

/**
 * A form / import payload this plugin can explain to a human.
 *
 * The route layer maps this straight onto HTTP 400, so it never has to guess
 * from the Chinese message whether the caller or the server is at fault.
 */
export class McpInputError extends Error {
  readonly code = 'bad-request' as const

  constructor(message: string) {
    super(message)
    this.name = 'McpInputError'
  }
}

/** Largest JSON body any MCP manager route accepts. */
export const MCP_MAX_BODY_BYTES = 1024 * 1024

/** Transport the UI and wire use (maps to stdio / streamable-http on disk). */
export type McpTransport = 'stdio' | 'http'

/**
 * Connection state shown as the status dot.
 *
 * - `online` — tools are registered / probe succeeded
 * - `auth` — HTTP 401/403, needs OAuth login
 * - `idle` — enabled but still starting or reachable without tools yet
 * - `down` — unreachable or failed
 * - `off` — disabled in the patch
 */
export type McpServerState = 'online' | 'auth' | 'idle' | 'down' | 'off'

/**
 * The three answers a tool permission can be.
 *
 * - `allow` — the model sees the tool and may call it directly
 * - `ask` — the model sees it, and every call waits for one approval
 * - `deny` — the model never sees it, and a call that arrives anyway is refused
 */
export type ToolPermission = 'allow' | 'ask' | 'deny'

/** One tool the Host observed for a connected server (optional detail). */
export interface McpToolSummary {
  /** Raw tool name on the server (without mcp__ns__ prefix). */
  readonly name: string
  /** Short description, may be empty. */
  readonly description: string
  /**
   * JSON Schema for the tool arguments when the Host could read it.
   * Usually `{ type: 'object', properties, required }`.
   */
  readonly parameters?: unknown
  /** The answer that decides this tool, when its server is gated. */
  readonly permission?: ToolPermission
}

/** One compact parameter line for the tool list. */
export interface McpParamSummary {
  readonly name: string
  readonly type: string
  readonly required: boolean
}

/**
 * Summarise a tool parameters schema into name/type/required rows.
 * @param parameters - JSON Schema-like object from tools.schemas().
 */
export function summariseParameters(parameters: unknown): McpParamSummary[] {
  if (!isObject(parameters)) return []
  const properties = isObject(parameters.properties) ? parameters.properties : undefined
  if (properties === undefined) return []
  const required = new Set(
    Array.isArray(parameters.required)
      ? parameters.required.filter((item): item is string => typeof item === 'string')
      : [],
  )
  const rows: McpParamSummary[] = []
  for (const [name, schema] of Object.entries(properties)) {
    rows.push({
      name,
      type: parameterTypeLabel(schema),
      required: required.has(name),
    })
  }
  return rows
}

/**
 * Compact type label for one JSON Schema node.
 * @param schema - property schema.
 */
function parameterTypeLabel(schema: unknown): string {
  if (!isObject(schema)) return 'any'
  if (typeof schema.type === 'string') {
    if (schema.type === 'array') {
      const items = isObject(schema.items) ? parameterTypeLabel(schema.items) : 'any'
      return `${items}[]`
    }
    return schema.type
  }
  if (Array.isArray(schema.type)) {
    return schema.type.map((item) => String(item)).join('|')
  }
  if (Array.isArray(schema.enum)) return 'enum'
  if (schema.anyOf !== undefined || schema.oneOf !== undefined) return 'union'
  return 'object'
}

/**
 * One-line parameter summary: `path: string · session?: string`.
 * @param parameters - JSON Schema-like object.
 */
export function formatParameterSummary(parameters: unknown): string {
  const rows = summariseParameters(parameters)
  if (rows.length === 0) return ''
  return rows
    .map((row) => `${row.name}${row.required ? '' : '?'}: ${row.type}`)
    .join(' · ')
}

/** One MCP server as the browser list/detail screens render it. */
export interface McpServerView {
  /** Patch row id, e.g. `mcp-session-map-github`. */
  readonly id: string
  /** Tool namespace / serverName. */
  readonly name: string
  /** UI transport. */
  readonly transport: McpTransport
  /** Whether the row is enabled (not `disabled: true`). */
  readonly enabled: boolean
  /** Status dot. */
  readonly state: McpServerState
  /** Optional status hint under the name. */
  readonly message: string
  /** Registered tool count for this namespace, or 0. */
  readonly tools: number
  /** Whether the loader currently holds a live entry. */
  readonly live: boolean
  /** Whether the UI should offer the OAuth login button. */
  readonly oauth: boolean
  /** Whether the stored token has a refresh token the UI may use. */
  readonly oauthRefreshable: boolean
  /**
   * How many env / header values are `!!js` expressions.
   *
   * Those never reach the browser (they evaluate inside the loader), so the
   * form can only say they exist and leave them untouched.
   */
  readonly expressionCount: number
  /** stdio command. */
  readonly command: string
  /** stdio args. */
  readonly args: readonly string[]
  /** stdio env (secrets may be masked by the Host). */
  readonly env: Readonly<Record<string, string>>
  /** stdio working directory. */
  readonly cwd: string
  /** HTTP endpoint. */
  readonly url: string
  /** HTTP headers (Authorization may be masked). */
  readonly headers: Readonly<Record<string, string>>
  /** tools/call timeout. */
  readonly timeoutMs: number
  /** Whether reconnect is enabled in config (default true). */
  readonly reconnectEnabled: boolean
  /** Optional tool list when the Host expanded detail. */
  readonly toolList?: readonly McpToolSummary[]
  /** Per-tool answers for this server; absent when the server is not gated. */
  readonly policy?: McpServerPolicyView
}

/** One gated server's tool counts, as the list row and filter chips show them. */
export interface McpServerPolicyView {
  /** Answer for tools the policy does not name. */
  readonly fallback: ToolPermission
  /** Tools explicitly allowed. */
  readonly allow: number
  /** Tools that ask before every call. */
  readonly ask: number
  /** Tools explicitly denied. */
  readonly deny: number
  /** Tools the policy does not name (they take the fallback). */
  readonly unnamed: number
}

/**
 * One `@deepseek-ai/dsh-mcp-client` row found outside the managed block of
 * `cordis.patch.yml`, offered for adoption into it.
 */
export interface McpUnmanagedView {
  /** Patch row id as written in the file. */
  readonly id: string
  /** serverName. */
  readonly name: string
  /** UI transport. */
  readonly transport: McpTransport
  /** Whether the row is enabled (not `disabled: true`). */
  readonly enabled: boolean
  /** HTTP url or stdio command summary for the confirm card. */
  readonly endpoint: string
  /** Why the row cannot be adopted yet; undefined when it can. */
  readonly conflict?: string
}

/** Assembled list payload for the MCP tab. */
export interface McpManagerState {
  /** Absolute path of the profile patch file. */
  readonly patchFile: string
  /** Profile directory display label. */
  readonly profileDir: string
  /** ISO timestamp of this assembly. */
  readonly updatedAt: string
  /** Servers in display order (name ascending). */
  readonly servers: readonly McpServerView[]
  /** dsh-mcp-client rows living outside the managed block. */
  readonly unmanaged: readonly McpUnmanagedView[]
  /** Whether the permission gate can actually enforce the saved policy. */
  readonly gate: McpGateHealth
  /**
   * Whether a Session without its own visibility entry starts with every MCP
   * server enabled. Off by default: MCP tools are opt-in per Session.
   */
  readonly defaultEnabled: boolean
}

/**
 * One MCP server as the per-Session chip renders it.
 *
 * `tools` counts what the registry knows for the namespace, `visibleTools`
 * counts what THIS Session can see after the global policy and its own hidden
 * set, and `policyDenied` is the part the profile-wide tool policy already
 * hides. The three together let the row explain a zero without pretending the
 * server is off.
 */
export interface McpSessionServerView {
  /** Tool namespace / serverName. */
  readonly name: string
  /** UI transport; absent when only the MCP manager knew the server. */
  readonly transport?: McpTransport
  /** Whether the server is enabled at the profile level. */
  readonly enabled: boolean
  /** Status dot: online / needs auth / starting / down / off. */
  readonly state: McpServerState
  /** Optional status hint, empty when there is nothing to say. */
  readonly message: string
  /** Registered tools under this namespace. */
  readonly tools: number
  /** Tools this Session can see now. */
  readonly visibleTools: number
  /** Whether this Session hides the whole server. */
  readonly hidden: boolean
  /** Tools already hidden by the profile-wide tool policy. */
  readonly policyDenied: number
}

/** What the composer chip and its popover render for one Session. */
export interface McpSessionState {
  /** Session this answer belongs to. */
  readonly sessionId: string
  /** Every MCP server the composition knows, name ascending. */
  readonly servers: readonly McpSessionServerView[]
  /** Server names this Session hides. */
  readonly hidden: readonly string[]
  /** Total configured servers. */
  readonly total: number
  /** Servers this Session can actually see (enabled, not hidden, tools > 0). */
  readonly visible: number
  /** Tool totals across every server. */
  readonly tools: { readonly total: number; readonly visible: number }
  /** Whether a live Agent answered the visible-tool question. */
  readonly agentLive: boolean
  /**
   * `agent` when a live Agent's registry was read (exact, includes preset
   * restrictions); `computed` when the answer is policy + hidden set.
   */
  readonly source: 'agent' | 'computed'
  /** Whether the Host-side gate can enforce the answer. */
  readonly gate: McpGateHealth
  /** The profile-wide default for new Sessions. */
  readonly defaultEnabled: boolean
  /**
   * Whether this Session has no entry of its own and therefore follows
   * {@link defaultEnabled}. A toggle writes an entry and clears this.
   */
  readonly defaultApplied: boolean
}

/**
 * Health of the Host-side permission gate.
 *
 * `active` says the tool seams are installed. A `reason` means they are not
 * enforcing visibility right now (or cannot be read), which the page must show:
 * a policy that silently does nothing is worse than no policy at all.
 */
export interface McpGateHealth {
  readonly active: boolean
  readonly reason?: string
}

/** One answer the interactive MCP approval card can return. */
export type McpApprovalDecision = 'allow' | 'deny' | 'always' | 'session'

/** One tool allowed only inside the Session that granted it. */
export interface McpSessionAllowedTool {
  /** MCP server name. */
  readonly server: string
  /** Raw tool name on the server. */
  readonly tool: string
}

/** One argument row shown on the approval card. */
export interface McpApprovalField {
  readonly key: string
  readonly value: string
}

/** One pending tool approval, as the browser renders it. */
export interface McpPendingApproval {
  readonly id: string
  /** Session the call belongs to. */
  readonly sessionId: string
  /** MCP server name. */
  readonly server: string
  /** Raw tool name on the server. */
  readonly tool: string
  /** Model-facing tool name (`mcp__server__tool`). */
  readonly toolName: string
  /** Up to six compact argument rows. */
  readonly fields: readonly McpApprovalField[]
  /** Pretty-printed arguments, truncated for the wire. */
  readonly raw: string
  /** ISO timestamp the request was created at. */
  readonly createdAt: string
}

/** Create / update payload from the form. */
export interface McpServerInput {
  /** Optional existing row id; omit to create. */
  readonly id?: string
  /** serverName. */
  readonly name: string
  /** Transport. */
  readonly transport: McpTransport
  /** Enabled flag. */
  readonly enabled: boolean
  /** stdio command. */
  readonly command?: string
  /** stdio args. */
  readonly args?: readonly string[]
  /** stdio env. */
  readonly env?: Readonly<Record<string, string>>
  /** stdio cwd. */
  readonly cwd?: string
  /** HTTP url. */
  readonly url?: string
  /** HTTP headers. */
  readonly headers?: Readonly<Record<string, string>>
  /** Optional timeout override. */
  readonly timeoutMs?: number
  /** Optional reconnect flag; default true. */
  readonly reconnectEnabled?: boolean
}

/** Toggle request. */
export interface McpToggleRequest {
  readonly name: string
  readonly enabled: boolean
}

/** Remove / diagnose / oauth-start request keyed by serverName. */
export interface McpNameRequest {
  readonly name: string
}

/** Import request: a Claude/Codex mcpServers object, an array, or patch rows. */
export interface McpImportRequest {
  readonly text: string
}

/**
 * Adopt request: omit `names` to adopt every non-conflicting unmanaged row;
 * pass serverNames to adopt a subset.
 */
export interface McpAdoptRequest {
  readonly names?: readonly string[]
}

/** One row the adopt step left untouched, with the reason. */
export interface McpAdoptSkip {
  /** serverName of the skipped row. */
  readonly name: string
  /** Patch row id as written in the file. */
  readonly id: string
  /** Why the row was not adopted. */
  readonly reason: string
}

/** Adopt response payload. */
export interface McpAdoptResult {
  /** serverNames adopted into the managed block. */
  readonly adopted: readonly string[]
  /** Rows skipped, in scan order. */
  readonly skipped: readonly McpAdoptSkip[]
}

/** Diagnose response. */
export interface McpDiagnoseResult {
  readonly name: string
  readonly text: string
}

/** OAuth start response. */
export interface McpOAuthStartResult {
  readonly flowId: string
  readonly authorizationUrl: string
}

/** OAuth poll response. */
export interface McpOAuthPollResult {
  readonly status: 'pending' | 'done' | 'error'
  readonly message?: string
}

/** Export response. */
export interface McpExportResult {
  readonly text: string
  readonly format: 'mcpServers'
}

/** Failure codes the Host may return. */
export type McpFailureCode =
  | 'not-trusted'
  | 'bad-request'
  | 'not-found'
  | 'conflict'
  | 'patch-error'
  | 'loader-error'
  | 'oauth-error'
  | 'diagnose-error'
  | 'internal'

/** A non-fatal fault reported next to a successful write. */
export interface McpWarning {
  readonly code: McpFailureCode
  readonly message: string
}

/** Success / failure envelope. */
export type McpEnvelope<
  T extends Record<string, unknown> = Record<string, never>,
> =
  | ({ readonly ok: true } & T)
  | {
      readonly ok: false
      readonly error: { readonly code: McpFailureCode; readonly message: string }
    }

export type McpStateEnvelope = McpEnvelope<{ readonly state: McpManagerState }>
/** The profile-wide default answer. */
export type McpDefaultEnvelope = McpEnvelope<{ readonly defaultEnabled: boolean }>
export type McpServerEnvelope = McpEnvelope<{
  readonly server: McpServerView
  readonly warning?: McpWarning
}>
export type McpDiagnoseEnvelope = McpEnvelope<{ readonly result: McpDiagnoseResult }>
export type McpExportEnvelope = McpEnvelope<{ readonly result: McpExportResult }>
export type McpOAuthStartEnvelope = McpEnvelope<{ readonly result: McpOAuthStartResult }>
export type McpOAuthPollEnvelope = McpEnvelope<{ readonly result: McpOAuthPollResult }>
export type McpAdoptEnvelope = McpEnvelope<{
  readonly result: McpAdoptResult
  /** Present on the wire; the browser tab re-reads state on its own. */
  readonly state?: McpManagerState
}>
export type McpOkEnvelope = McpEnvelope<{ readonly warning?: McpWarning }>
/** One Session's MCP visibility, as the composer chip reads and writes it. */
export type McpSessionStateEnvelope = McpEnvelope<{ readonly state: McpSessionState }>
/** One Session's temporary tool allowances, as the composer strip reads them. */
export type McpSessionAllowedToolsEnvelope = McpEnvelope<{
  readonly allowedTools: readonly McpSessionAllowedTool[]
}>

/** Raw patch row shape (before UI mapping). */
export interface McpPatchRow {
  readonly id: string
  readonly name: typeof MCP_CLIENT_PACKAGE
  readonly disabled?: boolean
  readonly config: McpPatchConfig
}

/** Config object inside one patch row. */
export interface McpPatchConfig {
  readonly serverName: string
  readonly transport: 'stdio' | 'streamable-http'
  readonly command?: string
  readonly args?: readonly string[]
  readonly env?: Readonly<Record<string, string>>
  readonly cwd?: string
  readonly url?: string
  readonly headers?: Readonly<Record<string, string>>
  readonly toolCallTimeoutMs?: number
  readonly reconnect?: { readonly enabled?: boolean }
}

/**
 * Whether an unknown value is a plain object record.
 * @param value - candidate.
 */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Read one non-empty trimmed string, or undefined.
 * @param value - candidate.
 */
export function nonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * Keep only string→string entries from a map-like value.
 * @param value - candidate.
 */
export function stringMap(value: unknown): Record<string, string> {
  if (!isObject(value)) return {}
  const out: Record<string, string> = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item !== 'string') continue
    const name = key.trim()
    if (name === '') continue
    out[name] = item
  }
  return out
}

/**
 * Validate and normalize a create/update form payload.
 * @param input - raw form value.
 * @returns a clean input, or throws Error with a Chinese message.
 */
export function normalizeServerInput(input: unknown): McpServerInput {
  if (!isObject(input)) throw new McpInputError('请求体无效')
  const name = nonEmptyString(input.name)
  if (name === undefined || !MCP_SERVER_NAME_RE.test(name)) {
    throw new McpInputError('名称只能是 1–32 位字母、数字、下划线或连字符')
  }
  const transport: McpTransport = input.transport === 'http' ? 'http' : 'stdio'
  const enabled = input.enabled !== false
  const timeoutRaw = Number(input.timeoutMs)
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0
    ? Math.round(timeoutRaw)
    : undefined
  const reconnectEnabled = input.reconnectEnabled === false ? false : true
  const id = nonEmptyString(input.id)

  if (transport === 'http') {
    const url = nonEmptyString(input.url)
    if (url === undefined || !/^https?:\/\//i.test(url)) {
      throw new McpInputError('请填写以 http(s):// 开头的地址')
    }
    return {
      ...(id !== undefined ? { id } : {}),
      name,
      transport,
      enabled,
      url,
      headers: stringMap(input.headers),
      ...(timeoutMs !== undefined ? { timeoutMs } : {}),
      reconnectEnabled,
    }
  }

  const command = nonEmptyString(input.command)
  if (command === undefined) throw new McpInputError('请填写启动命令')
  const args = Array.isArray(input.args)
    ? input.args.map((item) => String(item)).filter((item) => item.length > 0)
    : []
  return {
    ...(id !== undefined ? { id } : {}),
    name,
    transport,
    enabled,
    command,
    args,
    env: stringMap(input.env),
    cwd: nonEmptyString(input.cwd) ?? '',
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    reconnectEnabled,
  }
}

/**
 * Merge submitted KEY=VALUE entries over the previously stored map.
 *
 * The form only ever sees masked secrets and never sees `!!js` expressions, so
 * a save must not treat their absence as deletion:
 *
 * - the masked value means "unchanged" and keeps whatever is stored;
 * - an omitted key keeps its previous value, including an expression object;
 * - an explicitly empty value (`KEY=`) deletes the key.
 *
 * @param previous - stored map, which may hold non-string expression values.
 * @param submitted - string map parsed from the form.
 * @returns the next map, or undefined when nothing is left.
 */
function mergeMapEntries(
  previous: unknown,
  submitted: Readonly<Record<string, string>>,
): Record<string, unknown> | undefined {
  const next: Record<string, unknown> = isObject(previous) ? { ...previous } : {}
  for (const [key, value] of Object.entries(submitted)) {
    if (value === MCP_SECRET_MASK) continue
    if (value === '') {
      delete next[key]
      continue
    }
    next[key] = value
  }
  return Object.keys(next).length > 0 ? next : undefined
}

/**
 * Count the values in one env / header map the browser can never render.
 * @param map - stored map from a patch row.
 */
function countExpressions(map: unknown): number {
  if (!isObject(map)) return 0
  let count = 0
  for (const value of Object.values(map)) {
    if (typeof value !== 'string') count += 1
  }
  return count
}

/**
 * Build a patch row from a normalized form input.
 * @param input - validated form.
 * @param previous - existing row when updating.
 */
export function buildPatchRow(
  input: McpServerInput,
  previous?: McpPatchRow,
): McpPatchRow {
  const previousConfig = previous?.config
  const config: Record<string, unknown> = previousConfig ? { ...previousConfig } : {}
  config.serverName = input.name

  if (input.transport === 'http') {
    config.transport = 'streamable-http'
    config.url = input.url
    const headers = mergeMapEntries(previousConfig?.headers, input.headers ?? {})
    if (headers !== undefined) config.headers = headers
    else delete config.headers
    for (const key of ['command', 'args', 'env', 'cwd'] as const) delete config[key]
  } else {
    config.transport = 'stdio'
    config.command = input.command
    const args = input.args ?? []
    if (args.length > 0) config.args = args
    else delete config.args
    const env = mergeMapEntries(previousConfig?.env, input.env ?? {})
    if (env !== undefined) config.env = env
    else delete config.env
    const cwd = input.cwd?.trim() ?? ''
    if (cwd !== '') config.cwd = cwd
    else delete config.cwd
    delete config.url
    delete config.headers
  }

  if (
    input.timeoutMs !== undefined
    && input.timeoutMs > 0
    && input.timeoutMs !== MCP_DEFAULT_TIMEOUT_MS
  ) {
    config.toolCallTimeoutMs = input.timeoutMs
  } else {
    delete config.toolCallTimeoutMs
  }

  if (input.reconnectEnabled === false) {
    config.reconnect = { ...(isObject(config.reconnect) ? config.reconnect : {}), enabled: false }
  } else if (isObject(config.reconnect)) {
    const next = { ...config.reconnect }
    delete next.enabled
    if (Object.keys(next).length === 0) delete config.reconnect
    else config.reconnect = next
  }

  const row: McpPatchRow = {
    id: previous?.id ?? `${MCP_ROW_ID_PREFIX}${input.name}`,
    name: MCP_CLIENT_PACKAGE,
    config: config as unknown as McpPatchConfig,
  }
  if (input.enabled === false) {
    return { ...row, disabled: true }
  }
  return row
}

/**
 * Map one patch row to a UI view without live/probe fields filled in.
 * @param row - patch row.
 */
export function viewFromPatchRow(row: McpPatchRow): McpServerView {
  const config = row.config
  const http = config.transport === 'streamable-http'
  const reconnectEnabled = !(isObject(config.reconnect) && config.reconnect.enabled === false)
  const expressionCount = http ? countExpressions(config.headers) : countExpressions(config.env)
  return {
    id: row.id,
    name: String(config.serverName ?? ''),
    transport: http ? 'http' : 'stdio',
    enabled: row.disabled !== true,
    state: row.disabled === true ? 'off' : 'idle',
    message: '',
    tools: 0,
    live: false,
    oauth: false,
    oauthRefreshable: false,
    expressionCount,
    command: http ? '' : String(config.command ?? ''),
    args: http ? [] : Array.isArray(config.args) ? config.args.map((item) => String(item)) : [],
    env: http ? {} : stringMap(config.env),
    cwd: http ? '' : String(config.cwd ?? ''),
    url: http ? String(config.url ?? '') : '',
    headers: http ? stringMap(config.headers) : {},
    timeoutMs: Number.isFinite(config.toolCallTimeoutMs)
      ? Number(config.toolCallTimeoutMs)
      : MCP_DEFAULT_TIMEOUT_MS,
    reconnectEnabled,
  }
}

/**
 * Mask secret-looking map values for display.
 * @param map - env or headers.
 */
export function maskSecretMap(
  map: Readonly<Record<string, string>>,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(map)) {
    out[key] = /authorization|token|key|secret|password|cookie/i.test(key)
      ? MCP_SECRET_MASK
      : value
  }
  return out
}

/**
 * Sort servers by name (case-insensitive).
 * @param servers - views.
 */
export function sortServers(servers: readonly McpServerView[]): McpServerView[] {
  return [...servers].sort((a, b) => a.name.localeCompare(b.name, 'en'))
}

/**
 * Unwrap a state envelope.
 * @param body - Host JSON.
 */
export function stateFromEnvelope(body: McpStateEnvelope): McpManagerState {
  if (!body.ok) throw new Error(body.error.message)
  return body.state
}

/**
 * Unwrap a Session-visibility envelope.
 * @param body - Host JSON.
 */
export function sessionStateFromEnvelope(body: McpSessionStateEnvelope): McpSessionState {
  if (!body.ok) throw new Error(body.error.message)
  return body.state
}

/**
 * Unwrap one Session's temporary tool-allowance envelope.
 * @param body - Host JSON.
 */
export function sessionAllowedToolsFromEnvelope(
  body: McpSessionAllowedToolsEnvelope,
): readonly McpSessionAllowedTool[] {
  if (!body.ok) throw new Error(body.error.message)
  return body.allowedTools
}

/**
 * Unwrap a diagnose envelope.
 * @param body - Host JSON.
 */
export function diagnoseFromEnvelope(body: McpDiagnoseEnvelope): McpDiagnoseResult {
  if (!body.ok) throw new Error(body.error.message)
  return body.result
}

/**
 * Unwrap an export envelope.
 * @param body - Host JSON.
 */
export function exportFromEnvelope(body: McpExportEnvelope): McpExportResult {
  if (!body.ok) throw new Error(body.error.message)
  return body.result
}

/**
 * Unwrap an OAuth start envelope.
 * @param body - Host JSON.
 */
export function oauthStartFromEnvelope(body: McpOAuthStartEnvelope): McpOAuthStartResult {
  if (!body.ok) throw new Error(body.error.message)
  return body.result
}

/**
 * Unwrap an OAuth poll envelope.
 * @param body - Host JSON.
 */
export function oauthPollFromEnvelope(body: McpOAuthPollEnvelope): McpOAuthPollResult {
  if (!body.ok) throw new Error(body.error.message)
  return body.result
}

/**
 * Unwrap an adopt envelope.
 * @param body - Host JSON.
 */
export function adoptFromEnvelope(body: McpAdoptEnvelope): McpAdoptResult {
  if (!body.ok) throw new Error(body.error.message)
  return body.result
}

/**
 * Unwrap a bare ok envelope.
 * @param body - Host JSON.
 */
export function checkOkEnvelope(body: McpOkEnvelope): McpWarning | undefined {
  if (!body.ok) throw new Error(body.error.message)
  return body.warning
}

/**
 * Parse one Claude/Codex-style mcpServers JSON object into form inputs.
 * @param text - pasted JSON.
 */
export function parseImportText(text: string): McpServerInput[] {
  const trimmed = text.trim()
  if (trimmed === '') throw new McpInputError('导入内容为空')
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed) as unknown
  } catch {
    throw new McpInputError('导入内容不是合法 JSON')
  }

  if (isObject(parsed) && isObject(parsed.mcpServers)) {
    return Object.entries(parsed.mcpServers).map(([name, value]) =>
      importEntryToInput(name, value),
    )
  }
  if (Array.isArray(parsed)) {
    return parsed.map((item, index) => {
      if (!isObject(item)) throw new McpInputError(`第 ${index + 1} 项不是对象`)
      const name = nonEmptyString(item.name) ?? nonEmptyString(item.serverName)
      if (name === undefined) throw new McpInputError(`第 ${index + 1} 项缺少 name`)
      return importEntryToInput(name, item)
    })
  }
  if (isObject(parsed)) {
    if (looksLikeSingleServer(parsed)) {
      throw new McpInputError(
        '这看起来是单个服务器配置；请放进 {"mcpServers": {名称: 配置}}、数组，或补上 name 字段',
      )
    }
    // Bare map of name → config.
    return Object.entries(parsed).map(([name, value]) => importEntryToInput(name, value))
  }
  throw new McpInputError('无法识别的导入格式')
}

/**
 * Whether an object is one server config rather than a name → config map.
 * @param value - parsed JSON object.
 */
function looksLikeSingleServer(value: Record<string, unknown>): boolean {
  if (isObject(value.mcpServers)) return false
  return typeof value.command === 'string'
    || typeof value.url === 'string'
    || value.type === 'stdio'
    || value.type === 'http'
    || value.transport === 'stdio'
    || value.transport === 'http'
    || value.transport === 'streamable-http'
}

/**
 * Convert one imported entry into a form input.
 * @param name - server name.
 * @param value - entry body.
 */
function importEntryToInput(name: string, value: unknown): McpServerInput {
  if (!isObject(value)) throw new McpInputError(`服务器 ${name} 的配置无效`)
  const command = nonEmptyString(value.command)
  const url = nonEmptyString(value.url)
  if (url !== undefined || value.type === 'http' || value.transport === 'http' || value.transport === 'streamable-http') {
    return normalizeServerInput({
      name,
      transport: 'http',
      enabled: value.disabled !== true && value.enabled !== false,
      url: url ?? '',
      headers: value.headers,
      timeoutMs: value.timeoutMs ?? value.toolCallTimeoutMs,
    })
  }
  return normalizeServerInput({
    name,
    transport: 'stdio',
    enabled: value.disabled !== true && value.enabled !== false,
    command: command ?? '',
    args: value.args,
    env: value.env,
    cwd: value.cwd,
    timeoutMs: value.timeoutMs ?? value.toolCallTimeoutMs,
  })
}

/**
 * Build a Claude-compatible mcpServers export object text.
 * @param servers - current views.
 */
export function buildExportText(servers: readonly McpServerView[]): string {
  const mcpServers: Record<string, Record<string, unknown>> = {}
  for (const server of servers) {
    if (server.transport === 'http') {
      const entry: Record<string, unknown> = { url: server.url }
      if (Object.keys(server.headers).length > 0) entry.headers = { ...server.headers }
      if (!server.enabled) entry.disabled = true
      mcpServers[server.name] = entry
    } else {
      const entry: Record<string, unknown> = { command: server.command }
      if (server.args.length > 0) entry.args = [...server.args]
      if (Object.keys(server.env).length > 0) entry.env = { ...server.env }
      if (server.cwd !== '') entry.cwd = server.cwd
      if (!server.enabled) entry.disabled = true
      mcpServers[server.name] = entry
    }
  }
  return `${JSON.stringify({ mcpServers }, null, 2)}\n`
}
