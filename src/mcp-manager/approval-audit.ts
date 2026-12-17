/**
 * Durable records of MCP approval decisions, kept beside the session log
 * instead of inside it.
 *
 * Each answered (or refused) request appends one JSON object per line to
 * `$DSH_HOME/session-map/approvals/<sessionId>.jsonl`, so a later replay can
 * explain who approved what, which option they chose, and whether a permission
 * change was persisted. Without these records a session only shows a tool call
 * and its result.
 *
 * Why not a session-log event: the DSH session log is a fail-closed typed
 * vocabulary. A reader refuses the whole log when it meets an event type it
 * does not know, unless that event carries `ignorable: true`; only packages
 * built inside the harness can mint such an event (`appendPluginRecord()` binds
 * to the harness's own module instance and a `plugin:`-namespaced record). A
 * third-party bundle that appends its own event type through `session.append()`
 * therefore does not enrich history — it makes the session unloadable. 0.12.x
 * wrote `mcp/approval-asked` / `mcp/approval-decided` /
 * `mcp/tool-policy-changed` that way and did exactly that, so the audit trail
 * moved to this file and never touches the log vocabulary again.
 *
 * @module dsh-session-map/mcp-manager/approval-audit
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ToolPermission } from './model'

/** Record format version; a reader ignores lines from another version. */
export const AUDIT_RECORD_VERSION = 1

/** Terminal outcomes recorded for one request. */
export type McpApprovalAuditOutcome =
  | 'allow'
  | 'deny'
  | 'always'
  | 'session'
  | 'timeout'
  | 'cancel'
  | 'unavailable'

/** One request that reached the browser queue. */
export interface McpApprovalAskedRecord {
  readonly v: typeof AUDIT_RECORD_VERSION
  readonly kind: 'asked'
  /** Session whose log the call belonged to. */
  readonly sessionId: string
  /** ISO timestamp. */
  readonly at: string
  /** Request identity shared with the decided record. */
  readonly id: string
  readonly server: string
  readonly tool: string
  readonly toolName: string
  /** Correlated tool call, when the caller supplied one. */
  readonly callId?: string
  /** Argument names only; values never enter the audit trail. */
  readonly argKeys: readonly string[]
}

/** How one request ended. */
export interface McpApprovalDecidedRecord {
  readonly v: typeof AUDIT_RECORD_VERSION
  readonly kind: 'decided'
  readonly sessionId: string
  /** ISO timestamp. */
  readonly at: string
  readonly id: string
  readonly outcome: McpApprovalAuditOutcome
  /** Whether an `always` answer successfully rewrote the policy file. */
  readonly policyWritten: boolean
}

/** One persisted MCP tool permission change. */
export interface McpToolPolicyChangedRecord {
  readonly v: typeof AUDIT_RECORD_VERSION
  readonly kind: 'policy-changed'
  readonly sessionId: string
  /** ISO timestamp. */
  readonly at: string
  readonly server: string
  readonly tool: string
  readonly from: ToolPermission
  readonly to: ToolPermission
  /** Approval that caused the change, when it came from a card. */
  readonly approvalId?: string
}

/** One line of the audit trail. */
export type McpApprovalAuditRecord =
  | McpApprovalAskedRecord
  | McpApprovalDecidedRecord
  | McpToolPolicyChangedRecord

/** Where one session's records live. */
export interface ApprovalAuditTarget {
  /** Directory holding one `<sessionId>.jsonl` per session. */
  readonly dir: string
  /** Session the records belong to. */
  readonly sessionId: string
}

/** Appends one record; a throw tells the gate the decision could not be logged. */
export type ApprovalAuditSink = (target: ApprovalAuditTarget, record: McpApprovalAuditRecord) => void

/**
 * One audit file name. Session ids are normally `session-<uuid>`, but the
 * name is sanitized anyway: the id reaches a filesystem path, so a slash or a
 * traversal segment must never change where the record lands.
 * @param sessionId - raw session identity.
 * @returns a safe `<name>.jsonl` file name.
 */
export function auditFileName(sessionId: string): string {
  const safe = sessionId.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[.]+/, '').slice(0, 120)
  return `${safe === '' ? 'session' : safe}.jsonl`
}

/**
 * Absolute path of one session's audit file.
 * @param dir - audit directory.
 * @param sessionId - raw session identity.
 * @returns the file path.
 */
export function auditFilePath(dir: string, sessionId: string): string {
  return join(dir, auditFileName(sessionId))
}

/**
 * Default sink: create the directory when needed and append one line.
 *
 * The write is synchronous on purpose. The gate's contract is that a decision
 * which cannot be recorded must not authorize a tool call, and a synchronous
 * throw is the one failure mode every caller already handles. One short line
 * per answered approval is far below the cost of the browser round-trip that
 * produced it.
 *
 * @param target - audit location.
 * @param record - record to append.
 */
export function appendApprovalAuditRecord(target: ApprovalAuditTarget, record: McpApprovalAuditRecord): void {
  mkdirSync(target.dir, { recursive: true, mode: 0o700 })
  appendFileSync(auditFilePath(target.dir, target.sessionId), `${JSON.stringify(record)}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  })
}

/**
 * Read one session's records back.
 *
 * A line that is not valid JSON is skipped rather than thrown: the last line of
 * an append-only file can be torn by a crash, and one torn tail must not hide
 * every record written before it. Lines from another format version are
 * skipped too, so an older reader sees a shorter trail instead of garbage.
 *
 * @param dir - audit directory.
 * @param sessionId - raw session identity.
 * @returns every readable record, oldest first.
 */
export function readApprovalAudit(dir: string, sessionId: string): McpApprovalAuditRecord[] {
  let raw: string
  try {
    raw = readFileSync(auditFilePath(dir, sessionId), 'utf8')
  } catch (error: unknown) {
    if (isMissingFile(error)) return []
    throw error
  }
  const records: McpApprovalAuditRecord[] = []
  for (const line of raw.split('\n')) {
    if (line.trim() === '') continue
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      continue
    }
    if (typeof parsed !== 'object' || parsed === null) continue
    if ((parsed as { readonly v?: unknown }).v !== AUDIT_RECORD_VERSION) continue
    records.push(parsed as McpApprovalAuditRecord)
  }
  return records
}

/** Whether a read failure only means "no records yet". */
function isMissingFile(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { readonly code?: unknown }).code === 'ENOENT'
}

/** Stable facts shared by every record of one request. */
export interface ApprovalAuditContext {
  readonly server: string
  readonly tool: string
  readonly toolName: string
  readonly callId?: string
  readonly argKeys: readonly string[]
}

/** Typed writer for the three record kinds. */
export interface ApprovalAudit {
  /** Append the asked record; a throw must fail the request closed. */
  asked(id: string, at: string): void
  /** Append the decided record. */
  decided(id: string, outcome: McpApprovalAuditOutcome, policyWritten: boolean, at: string): void
  /** Append a persisted policy change. */
  policyChanged(change: {
    readonly from: ToolPermission
    readonly to: ToolPermission
    readonly approvalId?: string
    readonly at: string
  }): void
}

/**
 * Bind audit writers to one session's file.
 * @param target - audit directory and session identity, absent when the call has no session.
 * @param context - request identity shared by the records.
 * @param sink - line writer; production uses {@link appendApprovalAuditRecord}.
 * @returns writers, or undefined without a session.
 */
export function createApprovalAudit(
  target: ApprovalAuditTarget | undefined,
  context: ApprovalAuditContext,
  sink: ApprovalAuditSink = appendApprovalAuditRecord,
): ApprovalAudit | undefined {
  if (target === undefined) return undefined
  const write = (record: McpApprovalAuditRecord): void => {
    sink(target, record)
  }
  return {
    asked(id, at) {
      write({
        v: AUDIT_RECORD_VERSION,
        kind: 'asked',
        sessionId: target.sessionId,
        at,
        id,
        server: context.server,
        tool: context.tool,
        toolName: context.toolName,
        ...context.callId === undefined ? {} : { callId: context.callId },
        argKeys: context.argKeys,
      })
    },
    decided(id, outcome, policyWritten, at) {
      write({
        v: AUDIT_RECORD_VERSION,
        kind: 'decided',
        sessionId: target.sessionId,
        at,
        id,
        outcome,
        policyWritten,
      })
    },
    policyChanged(change) {
      write({
        v: AUDIT_RECORD_VERSION,
        kind: 'policy-changed',
        sessionId: target.sessionId,
        at: change.at,
        server: context.server,
        tool: context.tool,
        from: change.from,
        to: change.to,
        ...change.approvalId === undefined ? {} : { approvalId: change.approvalId },
      })
    },
  }
}

/** Argument names for the audit trail; never the values. */
export function argumentKeys(value: unknown): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return []
  return Object.keys(value)
}
