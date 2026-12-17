/**
 * Composer takeover for MCP tool approvals.
 *
 * The card replaces the composer, exactly like the product's own approval
 * panel: it sits at the bottom of the conversation, keeps the transcript
 * visible, and adds no page-wide scrim. The Host-side queue is polled here and
 * each pending request is published as a Session pending interaction, which is
 * what makes the composer chain select this component.
 *
 * @module dsh-session-map/mcp-manager/approval-overlay
 */
import type { Context } from '@deepseek-ai/cordis'
import * as React from 'react'
import type { SlotsService } from '../session-map/sidebar-right'
import {
  MCP_MANAGER_ROUTE,
  type McpApprovalDecision,
  type McpPendingApproval,
} from './model'

/** Poll interval while the client is mounted. */
const POLL_MS = 800

/** Structural face of the Session UI service that publishes pending cards. */
interface UiSessionLike {
  registerPendingInteraction<T extends PendingInteractionBase>(
    precedence: (interaction: T) => number,
  ): (interaction: T, delegate: () => Promise<void>) => () => void
}

/** Smallest pending-interaction shape the composer chain needs. */
interface PendingInteractionBase {
  readonly key: string
  readonly kind: string
  readonly sessionId: string
}

/** Read one optional service from a context without an inject requirement. */
function lookup<T>(ctx: Context, name: string): T | undefined {
  return (ctx as unknown as { get(name: string): unknown }).get(name) as T | undefined
}

/** Same-origin URL for one manager route. */
function routeUrl(path: string): string {
  const base = typeof document === 'undefined' ? undefined : document.baseURI
  return base === undefined ? path : new URL(path, base).toString()
}

/** One pending request plus its answer channel and queue position. */
export class McpApprovalInteraction implements PendingInteractionBase {
  readonly key: string
  // The workspace Session row only paints its warning dot and 「待审批」 label
  // for the product's own pending kinds. Present as `approval` so a custom MCP
  // card gets the same attention marker; selection is still `instanceof`, so
  // neither approval UI can claim the other's request.
  readonly kind = 'approval'
  readonly sessionId: string
  readonly view: McpPendingApproval
  /** Pending count for the same Session, for the `1 / N` label. */
  readonly count: number
  readonly #answer: (decision: McpApprovalDecision) => Promise<void>

  constructor(
    view: McpPendingApproval,
    count: number,
    answer: (decision: McpApprovalDecision) => Promise<void>,
  ) {
    this.key = view.id
    this.sessionId = view.sessionId
    this.view = view
    this.count = count
    this.#answer = answer
  }

  /** Grant once, refuse, allow for this Session only, or persist this tool as 放行. */
  answer(decision: McpApprovalDecision): Promise<void> {
    return this.#answer(decision)
  }
}

/** One active interaction per Session, with its disposer. */
interface ActiveEntry {
  readonly id: string
  readonly interaction: McpApprovalInteraction
  dispose: () => void
  answered: boolean
}

/** Uppercase first character for the server avatar. */
function initial(name: string): string {
  return name.slice(0, 1).toUpperCase() || 'M'
}

/** One argument row inside the parameter block. */
function fieldRow(field: { readonly key: string; readonly value: string }, index: number): React.ReactElement {
  return React.createElement(
    'div',
    { key: `field-${String(index)}`, className: 'mcp-appr-field' },
    React.createElement('span', { className: 'mcp-appr-fieldKey' }, field.key),
    React.createElement('span', { className: 'mcp-appr-fieldValue' }, field.value),
  )
}

/** The approval card rendered in the composer seat. */
export function McpApprovalComposer(props: { readonly matched: McpApprovalInteraction }): React.ReactElement {
  const interaction = props.matched
  const current = interaction.view
  const [confirming, setConfirming] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const cardRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    setConfirming(false)
    setFailure(null)
  }, [current.id])

  React.useEffect(() => {
    cardRef.current?.focus()
  }, [confirming])

  const answer = async (decision: McpApprovalDecision): Promise<void> => {
    if (busy) return
    setBusy(true)
    setFailure(null)
    try {
      await interaction.answer(decision)
      if (decision === 'always' && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dsh-mcp-policy-changed', {
          detail: { server: current.server, tool: current.tool },
        }))
      }
      if (decision === 'session' && typeof window !== 'undefined') {
        // The composer strip for this Session re-reads its allowances.
        window.dispatchEvent(new CustomEvent('dsh-mcp-session-allow-changed', {
          detail: {
            sessionId: current.sessionId,
            server: current.server,
            tool: current.tool,
          },
        }))
      }
      setConfirming(false)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(false)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Escape' || busy) return
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    event.stopPropagation()
    if (confirming) setConfirming(false)
    else void answer('deny')
  }

  const head = React.createElement(
    'div',
    { className: 'mcp-appr-head' },
    React.createElement('span', { className: 'mcp-appr-dot', 'aria-hidden': true }),
    React.createElement('span', { className: 'mcp-appr-headLabel' }, confirming ? '确认权限变更' : '等待审批'),
    React.createElement('span', { className: 'mcp-appr-sep', 'aria-hidden': true }),
    React.createElement('span', { className: 'mcp-appr-headKind' }, confirming ? '总是放行 · MCP 工具' : 'MCP 工具'),
    React.createElement('span', { className: 'mcp-appr-spacer' }),
    React.createElement(
      'span',
      { className: 'mcp-appr-count' },
      `1 / ${String(interaction.count)}`,
    ),
  )

  if (confirming) {
    return React.createElement(
      'div',
      {
        className: 'mcp-appr-card',
        role: 'dialog',
        'aria-modal': false,
        'aria-labelledby': 'mcp-appr-title',
        tabIndex: -1,
        ref: cardRef,
        onKeyDown,
      },
      head,
      React.createElement(
        'div',
        { className: 'mcp-appr-body' },
        React.createElement('h2', { id: 'mcp-appr-title', className: 'mcp-appr-title' }, `总是放行 ${current.tool}？`),
        React.createElement(
          'p',
          { className: 'mcp-appr-desc' },
          `这次调用会立即执行，同时把 ${current.server} 上这个工具的权限从「问我」改成「放行」；以后不再弹窗，其他工具不受影响。`,
        ),
        React.createElement(
          'div',
          { className: 'mcp-appr-rule' },
          React.createElement('div', { className: 'mcp-appr-ruleHead' }, '将写入的规则'),
          fieldRow({ key: '服务器', value: current.server }, 0),
          fieldRow({ key: '工具', value: current.tool }, 1),
          React.createElement(
            'div',
            { className: 'mcp-appr-field' },
            React.createElement('span', { className: 'mcp-appr-fieldKey' }, '权限'),
            React.createElement('span', { className: 'mcp-appr-fieldValue mcp-appr-fieldValue--ok' }, '问我 → 放行'),
          ),
          fieldRow({ key: '写入', value: 'mcp-tool-policy.json' }, 2),
          fieldRow({ key: '生效', value: '下一次调用直接执行' }, 3),
        ),
        React.createElement(
          'div',
          { className: 'mcp-appr-note' },
          '这是持久化设置：重启 DSH 后仍然生效。随时可以在 MCP 页把这一项改回「问我」或「禁止」。',
        ),
        failure === null ? null : React.createElement('div', { className: 'mcp-appr-error', role: 'alert' }, failure),
      ),
      React.createElement(
        'div',
        { className: 'mcp-appr-actions' },
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-appr-btn',
            disabled: busy,
            onClick: () => { setConfirming(false) },
          },
          '取消',
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-appr-btn mcp-appr-btn--primary',
            disabled: busy,
            onClick: () => { void answer('always') },
          },
          busy ? '写入中…' : '确认并总是放行',
        ),
      ),
    )
  }

  return React.createElement(
    'div',
    {
      className: 'mcp-appr-card',
      role: 'dialog',
      'aria-modal': false,
      'aria-labelledby': 'mcp-appr-title',
      tabIndex: -1,
      ref: cardRef,
      onKeyDown,
    },
    head,
    React.createElement(
      'div',
      { className: 'mcp-appr-body' },
      React.createElement(
        'div',
        { className: 'mcp-appr-subject' },
        React.createElement('span', { className: 'mcp-appr-avatar', 'aria-hidden': true }, initial(current.server)),
        React.createElement(
          'div',
          { className: 'mcp-appr-subjectText' },
          React.createElement('div', { className: 'mcp-appr-serverRow' }, current.server),
          React.createElement('div', { className: 'mcp-appr-namespace' }, current.toolName),
        ),
        React.createElement('span', { className: 'mcp-appr-chip mcp-appr-chip--warn' }, '工具权限 · 问我'),
      ),
      React.createElement('h2', { id: 'mcp-appr-title', className: 'mcp-appr-title' }, `允许执行 ${current.tool}？`),
      React.createElement(
        'p',
        { className: 'mcp-appr-desc' },
        '该工具被设为「问我」。批准默认只影响这一次调用；「仅本会话允许」在本会话内不再询问，可在输入框上方撤销；「总是放行」会写入本机工具权限。',
      ),
      current.fields.length === 0
        ? React.createElement('pre', { className: 'mcp-appr-raw' }, current.raw)
        : React.createElement(
          'div',
          { className: 'mcp-appr-params' },
          React.createElement(
            'div',
            { className: 'mcp-appr-paramsHead' },
            React.createElement('span', null, '请求参数'),
            React.createElement('span', { className: 'mcp-appr-paramsHint' }, '由模型生成，执行前请核对'),
          ),
          ...current.fields.map(fieldRow),
          React.createElement(
            'details',
            { className: 'mcp-appr-details' },
            React.createElement('summary', null, '完整参数'),
            React.createElement('pre', { className: 'mcp-appr-raw' }, current.raw),
          ),
        ),
      React.createElement(
        'div',
        { className: 'mcp-appr-source' },
        React.createElement('span', null, '来源'),
        React.createElement('span', { className: 'mcp-appr-sourceValue' }, `MCP 服务器 ${current.server}`),
        React.createElement('span', { className: 'mcp-appr-sep', 'aria-hidden': true }),
        React.createElement('span', { className: 'mcp-appr-sourceRule' }, '工具权限：问我'),
      ),
      failure === null ? null : React.createElement('div', { className: 'mcp-appr-error', role: 'alert' }, failure),
    ),
    React.createElement(
      'div',
      { className: 'mcp-appr-actions' },
      React.createElement(
        'div',
        { className: 'mcp-appr-alwaysNote' },
        '「仅本会话允许」可在输入框上方撤销；「总是放行」会写入本机权限',
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'mcp-appr-btn mcp-appr-btn--quiet',
          disabled: busy,
          onClick: () => { setConfirming(true) },
        },
        '总是放行',
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'mcp-appr-btn mcp-appr-btn--danger',
          disabled: busy,
          onClick: () => { void answer('deny') },
        },
        '拒绝',
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'mcp-appr-btn mcp-appr-btn--session',
          disabled: busy,
          onClick: () => { void answer('session') },
        },
        '仅本会话允许',
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'mcp-appr-btn mcp-appr-btn--primary',
          disabled: busy,
          onClick: () => { void answer('allow') },
        },
        '允许一次',
      ),
    ),
  )
}

/** Error message from one failed answer response. */
async function answerFailure(response: Response): Promise<string> {
  const body = await response.json().catch(() => undefined) as
    | { error?: { message?: unknown } }
    | undefined
  const message = body?.error?.message
  return typeof message === 'string' ? message : `审批失败（HTTP ${String(response.status)}）`
}

/** POST one decision to the Host queue. */
async function sendAnswer(id: string, decision: McpApprovalDecision): Promise<void> {
  const response = await fetch(routeUrl(`${MCP_MANAGER_ROUTE}/approvals/answer`), {
    method: 'POST',
    cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, decision }),
  })
  if (!response.ok) throw new Error(await answerFailure(response))
}

/**
 * Poll the Host queue, publish one pending interaction per Session, and
 * register the composer takeover.
 * @param ctx - client plugin context.
 */
export function installMcpApprovalClient(ctx: Context): void {
  ctx.effect(() => {
    const element = document.createElement('style')
    element.textContent = MCP_APPROVAL_CSS
    document.head.appendChild(element)
    return () => { element.remove() }
  }, 'mcp-approval: stylesheet')

  ctx.inject(['slots', 'uiSession'], (scope) => {
    const slots = lookup<SlotsService>(scope, 'slots')
    const uiSession = lookup<UiSessionLike>(scope, 'uiSession')
    if (slots === undefined || uiSession === undefined) return

    let publish: ((interaction: McpApprovalInteraction, delegate: () => Promise<void>) => () => void) | undefined
    try {
      publish = uiSession.registerPendingInteraction<McpApprovalInteraction>(() => 100)
    } catch {
      publish = undefined
    }
    if (publish === undefined) return

    const active = new Map<string, ActiveEntry>()
    let stopped = false

    const dismiss = (sessionId: string): void => {
      const entry = active.get(sessionId)
      if (entry === undefined) return
      entry.dispose()
      active.delete(sessionId)
    }

    const answerFor = (sessionId: string, view: McpPendingApproval) =>
      async (decision: McpApprovalDecision): Promise<void> => {
        const entry = active.get(sessionId)
        await sendAnswer(view.id, decision)
        if (entry !== undefined) entry.answered = true
        dismiss(sessionId)
      }

    const sync = (views: readonly McpPendingApproval[]): void => {
      const bySession = new Map<string, McpPendingApproval[]>()
      for (const view of views) {
        const list = bySession.get(view.sessionId) ?? []
        list.push(view)
        bySession.set(view.sessionId, list)
      }

      for (const sessionId of [...active.keys()]) {
        const first = bySession.get(sessionId)?.[0]
        if (first !== undefined && first.id === active.get(sessionId)?.id) continue
        dismiss(sessionId)
      }

      for (const [sessionId, list] of bySession) {
        if (active.has(sessionId)) continue
        const view = list[0]
        if (view === undefined) continue
        const entry: ActiveEntry = {
          id: view.id,
          interaction: new McpApprovalInteraction(view, list.length, answerFor(sessionId, view)),
          dispose: () => undefined,
          answered: false,
        }
        try {
          entry.dispose = publish(entry.interaction, async () => {
            if (entry.answered) return
            await sendAnswer(view.id, 'deny').catch(() => undefined)
          })
          active.set(sessionId, entry)
        } catch {
          // A duplicate key or a closing Session: drop it and retry next tick.
        }
      }
    }

    const poll = async (): Promise<void> => {
      if (stopped) return
      try {
        const response = await fetch(routeUrl(`${MCP_MANAGER_ROUTE}/approvals`), { cache: 'no-store' })
        if (!response.ok || stopped) return
        const body = await response.json() as { ok?: unknown; approvals?: unknown }
        if (body.ok !== true || !Array.isArray(body.approvals)) return
        sync(body.approvals as McpPendingApproval[])
      } catch {
        // The Host may be restarting; keep the last card until the next tick.
      }
    }

    void poll()
    const timer = setInterval(() => { void poll() }, POLL_MS)
    scope.effect(() => () => {
      stopped = true
      clearInterval(timer)
      for (const sessionId of [...active.keys()]) dismiss(sessionId)
    }, 'mcp-approval: queue poll')

    slots.inject('conversation.composer', () => slots.register(
      {
        name: 'conversation.composer',
        priority: 2,
        select: (props: { readonly pendingInteraction?: unknown }) =>
          props.pendingInteraction instanceof McpApprovalInteraction
            ? props.pendingInteraction
            : null,
      },
      McpApprovalComposer,
    ))
  })
}

/** Styles for the composer card; every color comes from a Harness theme token. */
export const MCP_APPROVAL_CSS = `
.mcp-appr-card { display: flex; flex-direction: column; width: calc(100% - 32px); max-width: var(--dsh-composer-card-max-width, 912px); max-height: min(560px, 70vh); margin: 0 auto 8px; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-panel, 16px); background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-soft); }
.mcp-appr-head { display: flex; align-items: center; gap: 10px; flex: none; height: 40px; padding: 0 16px; background: var(--dsw-alias-bg-layer-2); border-bottom: 1px solid var(--dsw-alias-border-l2); }
.mcp-appr-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--dsw-alias-state-warn-primary); }
.mcp-appr-headLabel { font-size: 12px; font-weight: 600; color: var(--dsw-alias-state-warn-primary); }
.mcp-appr-sep { width: 1px; height: 12px; background: var(--dsw-alias-border-l2); }
.mcp-appr-headKind, .mcp-appr-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mcp-appr-count { margin-left: auto; font-size: 11px; }
.mcp-appr-spacer { flex: 1 1 0%; }
.mcp-appr-body { display: flex; flex-direction: column; gap: 12px; padding: 16px; overflow: auto; }
.mcp-appr-subject { display: flex; align-items: center; gap: 10px; }
.mcp-appr-avatar { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); color: var(--dsw-alias-state-business-primary); font-size: 15px; font-weight: 700; flex: none; }
.mcp-appr-subjectText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mcp-appr-serverRow { font-size: 14px; font-weight: 700; }
.mcp-appr-namespace { font-family: var(--ds-font-family-code); font-size: 11px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.mcp-appr-chip { margin-left: auto; padding: 4px 9px; border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap; }
.mcp-appr-chip--warn { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-state-warn-primary); }
.mcp-appr-title { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; }
.mcp-appr-desc { margin: 0; font-size: 13px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.mcp-appr-params, .mcp-appr-rule { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }
.mcp-appr-paramsHead, .mcp-appr-ruleHead { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.mcp-appr-paramsHint { font-size: 10px; font-weight: 400; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-field { display: flex; align-items: baseline; gap: 12px; }
.mcp-appr-fieldKey { width: 78px; flex: none; font-family: var(--ds-font-family-code); font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-fieldValue { font-family: var(--ds-font-family-code); font-size: 12px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.mcp-appr-fieldValue--ok { color: var(--dsw-alias-state-success-primary); }
.mcp-appr-details { margin: 0; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-details summary { cursor: pointer; }
.mcp-appr-raw { margin: 0; padding: 9px 11px; border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-family: var(--ds-font-family-code); font-size: 11px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; max-height: 180px; overflow: auto; }
.mcp-appr-note { padding: 10px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); color: var(--dsw-alias-state-warn-primary); font-size: 11.5px; line-height: 1.55; }
.mcp-appr-source { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-sourceValue { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mcp-appr-sourceRule { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.mcp-appr-error { padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.mcp-appr-actions { display: flex; align-items: center; gap: 8px; flex: none; padding: 10px 16px; background: var(--dsw-alias-bg-layer-2); border-top: 1px solid var(--dsw-alias-border-l2); }
.mcp-appr-alwaysNote { flex: 1 1 0%; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-btn { height: 32px; padding: 0 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 8px); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.mcp-appr-btn:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); }
.mcp-appr-btn:disabled { opacity: 0.55; cursor: default; }
.mcp-appr-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.mcp-appr-btn--danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); }
.mcp-appr-btn--primary { background: var(--dsw-alias-button-info-fill, var(--dsw-alias-state-business-primary)); border-color: transparent; color: var(--dsw-alias-label-on-color, #ffffff); font-weight: 700; }
.mcp-appr-btn--quiet { padding: 0 8px; border-color: transparent; background: transparent; color: var(--dsw-alias-label-tertiary); font-weight: 500; }
.mcp-appr-btn--quiet:hover:not(:disabled) { border-color: transparent; background: var(--dsw-alias-interactive-bg-hover, transparent); color: var(--dsw-alias-label-primary); }
.mcp-appr-btn--session { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-state-business-primary); }
.mcp-appr-btn--session:hover:not(:disabled) { border-color: var(--dsw-alias-state-business-primary); }
@media (max-width: 720px) {
  .mcp-appr-actions { flex-wrap: wrap; }
  .mcp-appr-alwaysNote { flex-basis: 100%; order: 3; }
}
`
