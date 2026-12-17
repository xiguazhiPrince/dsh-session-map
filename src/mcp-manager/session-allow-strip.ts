/**
 * Composer strip listing tools allowed for the current Session only.
 *
 * Registered in `conversation.input.dock`, directly above the composer card.
 * It renders nothing while no allowance exists, mirrors the Host's in-memory
 * list, and lets the user revoke one tool. The approval card grants an entry
 * and announces it with `dsh-mcp-session-allow-changed`; the strip also
 * re-reads on policy changes and when the window regains focus or visibility.
 *
 * @module dsh-session-map/mcp-manager/session-allow-strip
 */
import * as React from 'react'
import { errorText } from '../session-map/format'
import type { McpSessionAllowedTool } from './model'

/** What the strip needs from the Host. */
export interface McpSessionAllowsRuntime {
  /** Read one Session's temporary tool allowances. */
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
}

/** Standard props a session-scoped list cell receives. */
export interface McpSessionAllowStripProps {
  /** Current Session; absent outside a Session-scoped slot. */
  readonly sessionId?: string | undefined
}

/** Props of the pure list renderer. */
export interface SessionAllowsPanelProps {
  readonly allowed: readonly McpSessionAllowedTool[]
  /** Key of the allowance whose revoke is in flight, if any. */
  readonly busyKey?: string | undefined
  readonly error?: string | undefined
  readonly onRevoke: (server: string, tool: string) => void
}

/** Key identifying one (server, tool) pair. */
export function allowanceKey(server: string, tool: string): string {
  return `${server}\u0000${tool}`
}

/**
 * Render the allowance panel; empty list renders nothing at all so the
 * composer stack keeps its normal spacing.
 */
export function SessionAllowsPanel(props: SessionAllowsPanelProps): React.ReactElement | null {
  if (props.allowed.length === 0) return null
  const busy = props.busyKey !== undefined
  const rows = props.allowed.map(item =>
    React.createElement(
      'div',
      {
        key: allowanceKey(item.server, item.tool),
        className: 'dsm-mcp__allowsRow',
      },
      React.createElement(
        'span',
        { className: 'dsm-mcp__allowsServer', title: item.server },
        item.server,
      ),
      React.createElement('span', { className: 'dsm-mcp__allowsSep', 'aria-hidden': true }),
      React.createElement(
        'span',
        { className: 'dsm-mcp__allowsTool', title: item.tool },
        item.tool,
      ),
      React.createElement('span', { className: 'dsm-mcp__allowsSpacer' }),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'dsm-mcp__allowsRevoke',
          disabled: busy,
          'aria-label': `撤销 ${item.server} 的 ${item.tool} 本会话允许`,
          onClick: () => { props.onRevoke(item.server, item.tool) },
        },
        props.busyKey === allowanceKey(item.server, item.tool) ? '撤销中…' : '撤销',
      ),
    ),
  )
  return React.createElement(
    'section',
    {
      className: 'dsm-mcp__allows',
      'aria-label': '本会话内允许的 MCP 工具',
    },
    React.createElement(
      'div',
      { className: 'dsm-mcp__allowsHead' },
      React.createElement('span', { className: 'dsm-mcp__allowsDot', 'aria-hidden': true }),
      React.createElement('span', { className: 'dsm-mcp__allowsTitle' }, '本会话内允许'),
      React.createElement(
        'span',
        { className: 'dsm-mcp__allowsHint' },
        '仅当前会话生效，新开会话自动清除',
      ),
      React.createElement('span', { className: 'dsm-mcp__allowsSpacer' }),
      React.createElement(
        'span',
        { className: 'dsm-mcp__allowsCount' },
        `${String(props.allowed.length)} 个工具`,
      ),
    ),
    React.createElement('div', { className: 'dsm-mcp__allowsRows' }, rows),
    props.error === undefined
      ? null
      : React.createElement('div', { className: 'dsm-mcp__allowsError', role: 'alert' }, props.error),
  )
}

/**
 * Build the Session-scoped strip component rendered into the composer dock.
 * @param runtime - Host transport for the allowance list.
 */
export function createMcpSessionAllowsStrip(
  runtime: McpSessionAllowsRuntime,
): (props: McpSessionAllowStripProps) => React.ReactElement | null {
  return function McpSessionAllowsStrip(
    props: McpSessionAllowStripProps,
  ): React.ReactElement | null {
    const sessionId = props.sessionId
    const currentSession = React.useRef<string | undefined>(sessionId)
    currentSession.current = sessionId
    const [allowed, setAllowed] = React.useState<readonly McpSessionAllowedTool[]>([])
    const [busyKey, setBusyKey] = React.useState<string | undefined>(undefined)
    const [error, setError] = React.useState<string | undefined>(undefined)
    const loadAbort = React.useRef<AbortController | undefined>(undefined)
    const revokeAbort = React.useRef<AbortController | undefined>(undefined)
    // While a revoke is in flight, re-reads are skipped: a stale list that
    // arrives afterwards could put the row back until the next refresh.
    const revoking = React.useRef(false)

    const load = React.useCallback((target: string): void => {
      if (revoking.current) return
      loadAbort.current?.abort()
      const controller = new AbortController()
      loadAbort.current = controller
      runtime.loadSessionAllowedTools(target, controller.signal).then(
        next => {
          if (controller.signal.aborted) return
          if (currentSession.current !== target) return
          setAllowed(next)
        },
        () => {
          // Keep the last known list: a transient Host failure must not make
          // allowances silently disappear from the UI.
        },
      )
    }, [runtime])

    React.useEffect(() => {
      revoking.current = false
      loadAbort.current?.abort()
      revokeAbort.current?.abort()
      setAllowed([])
      setBusyKey(undefined)
      setError(undefined)
      if (sessionId === undefined) return undefined
      load(sessionId)
      return () => {
        loadAbort.current?.abort()
        revokeAbort.current?.abort()
      }
    }, [load, sessionId])

    React.useEffect(() => {
      const reload = (): void => {
        const target = currentSession.current
        if (target === undefined) return
        load(target)
      }
      const onAllowChanged = (event: Event): void => {
        const detail = (event as CustomEvent<{ readonly sessionId?: unknown }>).detail
        const changed = detail !== null && typeof detail === 'object' ? detail.sessionId : undefined
        if (typeof changed === 'string' && changed !== currentSession.current) return
        reload()
      }
      const onPolicyChanged = (): void => { reload() }
      const onFocus = (): void => { reload() }
      const onVisibility = (): void => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') reload()
      }
      window.addEventListener('dsh-mcp-session-allow-changed', onAllowChanged)
      window.addEventListener('dsh-mcp-policy-changed', onPolicyChanged)
      window.addEventListener('focus', onFocus)
      document.addEventListener('visibilitychange', onVisibility)
      return () => {
        window.removeEventListener('dsh-mcp-session-allow-changed', onAllowChanged)
        window.removeEventListener('dsh-mcp-policy-changed', onPolicyChanged)
        window.removeEventListener('focus', onFocus)
        document.removeEventListener('visibilitychange', onVisibility)
        loadAbort.current?.abort()
        revokeAbort.current?.abort()
      }
    }, [load])

    const revoke = React.useCallback((server: string, tool: string): void => {
      const target = currentSession.current
      if (target === undefined) return
      if (revoking.current) return
      revokeAbort.current?.abort()
      loadAbort.current?.abort()
      const controller = new AbortController()
      revokeAbort.current = controller
      revoking.current = true
      setBusyKey(allowanceKey(server, tool))
      setError(undefined)
      runtime.revokeSessionAllowedTool(target, server, tool, controller.signal).then(
        next => {
          if (controller.signal.aborted) return
          if (currentSession.current !== target) return
          revoking.current = false
          setAllowed(next)
          setBusyKey(undefined)
        },
        (reason: unknown) => {
          if (controller.signal.aborted) return
          if (currentSession.current !== target) return
          revoking.current = false
          setBusyKey(undefined)
          setError(errorText(reason))
        },
      )
    }, [runtime])

    if (sessionId === undefined) return null
    return React.createElement(SessionAllowsPanel, {
      allowed,
      busyKey,
      error,
      onRevoke: revoke,
    })
  }
}
