/**
 * Per-Session MCP visibility: which servers one Session has hidden.
 *
 * The product's MCP servers are configured for the whole profile, and the
 * per-tool policy in `mcp-tool-policy.json` is profile-wide too. Neither can
 * answer "this Session does not want grafana": the tool gate needs a per-agent
 * answer, and it needs it synchronously, because `tools.restrict()` is called
 * from `agent/created` and `tools/change` listeners.
 *
 * So the document lives in the profile directory beside the tool policy, and
 * one in-memory mirror serves the gate. Every mutation writes atomically, then
 * replaces the mirror and notifies the listeners that re-apply restrictions to
 * live Agents; an external edit to the file is picked up by the watcher.
 *
 * The file is data, not a Loader row, so it is not part of `cordis.patch.yml`:
 * a Session that exists for one afternoon should not require a profile restart.
 *
 * @module dsh-session-map/mcp-manager/session-visibility
 */
import type { Context } from '@deepseek-ai/cordis'
import { watch } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { isObject, MCP_SERVER_NAME_RE } from './model'

/** File name, next to `cordis.patch.yml` in the profile directory. */
export const SESSION_VISIBILITY_FILE_NAME = 'mcp-session-visibility.json'

/** Current on-disk schema version. */
export const SESSION_VISIBILITY_VERSION = 2

/** The complete on-disk document. */
export interface SessionVisibilityFile {
  readonly version: number
  /**
   * Whether a Session without its own entry starts with every MCP server
   * visible. The product default is off: MCP tools are opt-in per Session.
   */
  readonly defaultEnabled: boolean
  /**
   * Hidden server names keyed by Session id. A Session with no entry follows
   * {@link defaultEnabled}; an entry — even an empty one — means the user has
   * chosen this Session's state and no longer follows the default. An empty
   * entry under the default-off policy means "show everything here".
   */
  readonly sessions: Readonly<Record<string, readonly string[]>>
}

/** No Session has chosen a state; the default is off. */
export const EMPTY_SESSION_VISIBILITY: SessionVisibilityFile = {
  version: SESSION_VISIBILITY_VERSION,
  defaultEnabled: false,
  sessions: {},
}

/** Shared empty answer, so the gate never allocates on the hot path. */
const NO_HIDDEN: ReadonlySet<string> = new Set<string>()

/** The mirror every synchronous reader sees. */
let STATE: ReadonlyMap<string, ReadonlySet<string>> = new Map<string, ReadonlySet<string>>()

/** Whether Sessions without their own entry start with MCP tools visible. */
let DEFAULT_ENABLED = false

/** Listeners re-apply restrictions after a reload. */
const LISTENERS = new Set<() => void>()

/**
 * Serialises the file's read-modify-write.
 *
 * Two toggles from two windows used to read the same document and write back
 * over each other, so the later answer silently won. One queue per process is
 * enough: the file is small and every mutation is a single request.
 */
let WRITE_QUEUE: Promise<unknown> = Promise.resolve()

/**
 * Run one transaction after every earlier one settled.
 * @param run - the read-modify-write body.
 */
function serialise<T>(run: () => Promise<T>): Promise<T> {
  const next = WRITE_QUEUE.then(run, run)
  WRITE_QUEUE = next.then(() => undefined, () => undefined)
  return next
}

/**
 * Keep only well-formed, unique server names, in a stable order.
 * @param value - untrusted array from a file or a request.
 * @returns the names a policy may name, deduplicated and sorted.
 */
export function normalizeHiddenServers(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const out = new Set<string>()
  for (const item of value) {
    if (typeof item !== 'string') continue
    const name = item.trim()
    if (!MCP_SERVER_NAME_RE.test(name)) continue
    out.add(name)
  }
  return [...out].sort((a, b) => a.localeCompare(b, 'en'))
}

/**
 * Parse one document, degrading malformed input to "nothing hidden".
 * @param text - raw file text.
 * @returns the normalised document.
 */
export function parseSessionVisibility(text: string): SessionVisibilityFile {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return EMPTY_SESSION_VISIBILITY
  }
  if (!isObject(parsed)) return EMPTY_SESSION_VISIBILITY
  const sessionsIn = isObject(parsed.sessions) ? parsed.sessions : {}
  const sessions: Record<string, readonly string[]> = {}
  for (const [sessionId, raw] of Object.entries(sessionsIn)) {
    if (sessionId === '' || sessionId.length > 256) continue
    // An entry is a choice even when it is empty: under the default-off policy
    // `[]` means "this Session shows everything", which no-entry does not.
    if (!Array.isArray(raw)) continue
    const hidden = normalizeHiddenServers(raw)
    // An array of only invalid names is corruption, not a choice; an empty
    // array is the explicit "show everything" entry.
    if (raw.length > 0 && hidden.length === 0) continue
    sessions[sessionId] = hidden
  }
  // A version-1 file has no default: the new default (off) applies, so an
  // upgrade hides MCP tools in Sessions the user never touched.
  return {
    version: SESSION_VISIBILITY_VERSION,
    defaultEnabled: parsed.defaultEnabled === true,
    sessions,
  }
}

/**
 * Absolute path of the document for one profile directory.
 * @param profileDir - profile directory holding `cordis.patch.yml`.
 */
export function sessionVisibilityPath(profileDir: string): string {
  return join(profileDir, SESSION_VISIBILITY_FILE_NAME)
}

/**
 * Load the document for one profile directory.
 *
 * A missing file means "nothing hidden". Any other read failure is thrown:
 * treating it as empty would publish an unrestricted mirror and let the next
 * write overwrite every other Session's entry with an empty document.
 *
 * @param profileDir - profile directory.
 * @throws when the file exists but cannot be read.
 */
export async function readSessionVisibility(profileDir: string): Promise<SessionVisibilityFile> {
  try {
    return parseSessionVisibility(await readFile(sessionVisibilityPath(profileDir), 'utf8'))
  } catch (error) {
    const code = isObject(error) ? error.code : undefined
    if (code === 'ENOENT') return EMPTY_SESSION_VISIBILITY
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`读取会话 MCP 可见性失败：${message}`)
  }
}

/**
 * Replace the document atomically (write a sibling, then rename).
 * @param profileDir - profile directory.
 * @param value - full document to persist.
 */
export async function writeSessionVisibility(
  profileDir: string,
  value: SessionVisibilityFile,
): Promise<void> {
  const target = sessionVisibilityPath(profileDir)
  await mkdir(dirname(target), { recursive: true })
  // A pid+random suffix keeps two Host processes writing the same profile from
  // clobbering each other's temp file before either rename lands.
  const temp = `${target}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
  await rename(temp, target)
}

/** Project one document onto the synchronous mirror. */
function mirrorOf(file: SessionVisibilityFile): ReadonlyMap<string, ReadonlySet<string>> {
  const next = new Map<string, ReadonlySet<string>>()
  for (const [sessionId, hidden] of Object.entries(file.sessions)) {
    next.set(sessionId, new Set(hidden))
  }
  return next
}

/** Replace the mirror and tell every gate to re-apply. */
function publish(file: SessionVisibilityFile): void {
  STATE = mirrorOf(file)
  DEFAULT_ENABLED = file.defaultEnabled
  for (const listener of LISTENERS) {
    try {
      listener()
    } catch {
      // One gate that throws must not keep the others from re-applying.
    }
  }
}

/**
 * The servers one Session hides, as the gate reads them synchronously.
 * @param sessionId - Session id, or undefined when the caller has no Session.
 * @returns the hidden server names; empty when nothing is hidden.
 */
export function hiddenServersOf(sessionId: string | undefined): ReadonlySet<string> {
  if (sessionId === undefined) return NO_HIDDEN
  return STATE.get(sessionId) ?? NO_HIDDEN
}

/**
 * Whether one Session has chosen its own visibility.
 *
 * An entry stays in force even when its hidden list is empty: that is how a
 * Session under the default-off policy says "show everything here".
 *
 * @param sessionId - Session id, or undefined when the caller has no Session.
 */
export function sessionHasOverride(sessionId: string | undefined): boolean {
  if (sessionId === undefined) return false
  return STATE.has(sessionId)
}

/**
 * Whether Sessions without their own entry start with every MCP server hidden.
 * @returns the profile-wide default.
 */
export function sessionDefaultEnabled(): boolean {
  return DEFAULT_ENABLED
}

/**
 * Whether the profile default hides one Session's MCP servers.
 *
 * The default only applies to Sessions that never chose a state; an Agent
 * without a Session keeps the old answer (nothing hidden).
 *
 * @param sessionId - Session id, or undefined when the caller has no Session.
 */
export function defaultHidesSession(sessionId: string | undefined): boolean {
  if (sessionId === undefined) return false
  return !DEFAULT_ENABLED && !STATE.has(sessionId)
}

/**
 * Reload the document and publish it to the gates.
 * @param profileDir - profile directory.
 */
export async function reloadSessionVisibility(profileDir: string): Promise<void> {
  const file = await readSessionVisibility(profileDir)
  publish(file)
}

/**
 * Persist one Session's hidden set and publish it.
 *
 * The entry is written even when the set is empty: under the default-off
 * policy an explicit `[]` is the Session's way to say "show everything here",
 * which is different from having no entry at all.
 *
 * @param profileDir - profile directory.
 * @param sessionId - Session being edited.
 * @param hidden - server names to hide; unknown names are dropped by validation.
 * @returns the document that was saved.
 */
export async function setSessionHidden(
  profileDir: string,
  sessionId: string,
  hidden: readonly string[],
): Promise<SessionVisibilityFile> {
  return serialise(async () => {
    const current = await readSessionVisibility(profileDir)
    const normalised = normalizeHiddenServers(hidden)
    const sessions = { ...current.sessions }
    sessions[sessionId] = normalised
    const next: SessionVisibilityFile = {
      version: SESSION_VISIBILITY_VERSION,
      defaultEnabled: current.defaultEnabled,
      sessions,
    }
    await writeSessionVisibility(profileDir, next)
    publish(next)
    return next
  })
}

/**
 * Set whether Sessions without their own entry start with every MCP server
 * visible, then publish it so later reads (and the gate) see the new answer.
 *
 * @param profileDir - profile directory.
 * @param enabled - the profile-wide default.
 * @returns the document that was saved.
 */
export async function setDefaultEnabled(
  profileDir: string,
  enabled: boolean,
): Promise<SessionVisibilityFile> {
  return serialise(async () => {
    const current = await readSessionVisibility(profileDir)
    const next: SessionVisibilityFile = {
      version: SESSION_VISIBILITY_VERSION,
      defaultEnabled: enabled,
      sessions: current.sessions,
    }
    await writeSessionVisibility(profileDir, next)
    publish(next)
    return next
  })
}

/**
 * Drop one server from every Session's hidden set.
 *
 * Removing a server already forgets its tool policy and OAuth token so a
 * same-named replacement starts clean; the per-Session hidden entry is the
 * third piece of the same rule. Without it the deleted name would keep
 * appearing in "已隐藏 N 台" and a recreated server would be hidden silently.
 *
 * @param profileDir - profile directory.
 * @param server - serverName being removed.
 * @returns the document left on disk.
 */
export async function removeServerFromAllSessions(
  profileDir: string,
  server: string,
): Promise<SessionVisibilityFile> {
  return serialise(async () => {
    const current = await readSessionVisibility(profileDir)
    const sessions: Record<string, readonly string[]> = {}
    let changed = false
    for (const [sessionId, hidden] of Object.entries(current.sessions)) {
      if (!hidden.includes(server)) {
        sessions[sessionId] = hidden
        continue
      }
      changed = true
      // Keep the (possibly empty) entry: the user had chosen this Session's
      // state, and the removed server must not silently flip it back to the
      // profile default.
      sessions[sessionId] = hidden.filter(name => name !== server)
    }
    if (!changed) return current
    const next: SessionVisibilityFile = {
      version: SESSION_VISIBILITY_VERSION,
      defaultEnabled: current.defaultEnabled,
      sessions,
    }
    await writeSessionVisibility(profileDir, next)
    publish(next)
    return next
  })
}

/**
 * Subscribe to mirror changes.
 * @param listener - called after every publish.
 * @returns the disposer.
 */
export function onSessionVisibilityChanged(listener: () => void): () => void {
  LISTENERS.add(listener)
  return () => { LISTENERS.delete(listener) }
}

/**
 * Load once and keep the mirror current across external edits.
 *
 * Watching the profile directory rather than the file keeps the watcher alive
 * across the atomic rename the writer uses.
 *
 * @param ctx - plugin context, for lifetime ownership.
 * @param profileDir - profile directory.
 */
export function installSessionVisibility(ctx: Context, profileDir: string): void {
  void reloadSessionVisibility(profileDir).catch(() => undefined)
  try {
    let timer: ReturnType<typeof setTimeout> | undefined
    const watcher = watch(profileDir, { persistent: false }, (_event, filename) => {
      if (filename !== null && String(filename) !== SESSION_VISIBILITY_FILE_NAME) return
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        void reloadSessionVisibility(profileDir).catch(() => undefined)
      }, 150)
      timer.unref?.()
    })
    watcher.on('error', () => { watcher.close() })
    ctx.effect(() => () => {
      if (timer !== undefined) clearTimeout(timer)
      watcher.close()
    })
  } catch {
    // No watcher (missing directory, unsupported platform): every in-UI edit
    // still publishes, which covers the case this file exists for.
  }
}

/** Test-only: drop the mirror and every listener. */
export function resetSessionVisibilityForTests(): void {
  STATE = new Map<string, ReadonlySet<string>>()
  DEFAULT_ENABLED = false
  LISTENERS.clear()
  WRITE_QUEUE = Promise.resolve()
}
