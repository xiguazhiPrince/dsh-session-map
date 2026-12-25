/**
 * The composer's per-Session MCP chip.
 *
 * One compact control in `conversation.input.left` answers three questions at
 * once: which MCP servers this profile has, which ones this Session can see,
 * and which ones it should not. The Session id comes from the slot; the Host
 * answers with the inventory and the live tool counts, so a cold Session (one
 * that has not sent its first message yet) gets the same panel as a running
 * one, and a toggle written there applies to the first model step.
 *
 * The panel portals to `document.body` because the docked composer clips fixed
 * overlays; geometry is computed from the chip's rect and recomputed on resize
 * and scroll. Narrow or touch viewports get a bottom sheet instead.
 *
 * @module dsh-session-map/mcp-manager/session-chip
 */
import * as React from 'react'
import { createPortal } from 'react-dom'
import { useCoarsePointer } from '../ui/pointer'
import { McpManagerDialog, trapTabKey } from './manager-dialog'
import { caretGlyph, closeGlyph, packageGlyph, refreshGlyph } from './session-glyphs'
import {
  createMcpSessionStore,
  useMcpSessionSnapshot,
  type McpSessionRuntime,
  type McpSessionStore,
  type Phase,
} from './session-store'
import type { McpSessionServerView, McpSessionState } from './model'

export type { McpSessionRuntime, Phase } from './session-store'

/** The standard props a session-scoped list cell receives. */
export interface McpSessionChipProps {
  /** Current Session; the slot also renders without one, which this chip skips. */
  readonly sessionId?: string | undefined
}

/** Optional seats the chip opens outside the slot. */
export interface McpSessionChipOptions {
  /**
   * The profile's MCP management page. The footer's "管理 MCP" opens it in a
   * dialog: the product exposes no way to select a Conversation view tab from
   * another slot, and a dead link is worse than an in-place page.
   */
  readonly manager?: React.ComponentType<{ readonly sessionId: string }>
  /**
   * 会话级共享状态。交给会话面板的「本会话的 MCP」分节后，芯片与分节
   * 共用同一份开关结果；不传时芯片各自建一份。
   */
  readonly store?: McpSessionStore | undefined
}

/** Fixed geometry for the portalled panel. */
interface Anchor {
  readonly left: number
  readonly bottom: number
  readonly width: number
  readonly sheet: boolean
}

/** Chip text before and after the list arrives. */
export interface ChipParts {
  readonly label: string
  readonly count: string
}

/** Narrow viewport that switches the panel to a bottom sheet. */
const SHEET_MAX_WIDTH = 640

/** Panel width on desktop. */
const POPOVER_WIDTH = 352

/** The floating panel keeps the anchored panel's width. */
const FLOAT_WIDTH = 352

/** Browser-local memory of where the user last parked the floating panel. */
const FLOAT_STORAGE_KEY = 'dsh.session-map.mcp-float'

/** A floating panel's viewport position. */
export interface FloatPoint {
  readonly left: number
  readonly top: number
}

/** A box's size in CSS pixels. */
interface BoxSize {
  readonly width: number
  readonly height: number
}

/** One in-flight header drag of the floating panel. */
interface DragState {
  readonly x: number
  readonly y: number
  readonly left: number
  readonly top: number
  last: FloatPoint
}

/**
 * The floating panel's size, falling back to the anchored width before layout.
 * @param panel - the rendered panel, when there is one.
 */
function panelBoxSize(panel: HTMLElement | null): BoxSize {
  const rect = panel?.getBoundingClientRect()
  return { width: rect?.width ?? FLOAT_WIDTH, height: rect?.height ?? 420 }
}

/**
 * Keep a floating panel fully inside the viewport.
 * @param point - requested top-left corner.
 * @param size - the panel's rendered size.
 * @param viewport - the visible viewport.
 * @param margin - gap kept from every edge.
 */
export function clampFloatPosition(
  point: FloatPoint,
  size: BoxSize,
  viewport: BoxSize,
  margin = 8,
): FloatPoint {
  const maxLeft = Math.max(margin, viewport.width - size.width - margin)
  const maxTop = Math.max(margin, viewport.height - size.height - margin)
  return {
    left: Math.round(Math.min(Math.max(point.left, margin), maxLeft)),
    top: Math.round(Math.min(Math.max(point.top, margin), maxTop)),
  }
}

/**
 * Read the last floating position this browser stored.
 * @returns the point, or undefined when none is usable.
 */
function readStoredFloat(): FloatPoint | undefined {
  if (typeof localStorage === 'undefined') return undefined
  try {
    const raw = localStorage.getItem(FLOAT_STORAGE_KEY)
    if (raw === null) return undefined
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return undefined
    const left = (parsed as { readonly left?: unknown }).left
    const top = (parsed as { readonly top?: unknown }).top
    if (typeof left !== 'number' || typeof top !== 'number') return undefined
    if (!Number.isFinite(left) || !Number.isFinite(top)) return undefined
    return { left, top }
  } catch {
    return undefined
  }
}

/**
 * Remember one floating position.
 * @param point - top-left corner to store.
 */
function storeFloat(point: FloatPoint): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(FLOAT_STORAGE_KEY, JSON.stringify(point))
  } catch {
    // Private mode or a full quota: the panel still moves, it just forgets.
  }
}

/**
 * The chip's two text runs.
 * @param state - the latest answer, or undefined while loading.
 * @param phase - that answer's lifecycle.
 */
export function chipParts(state: McpSessionState | undefined, phase: Phase): ChipParts {
  if (state === undefined) return { label: 'MCP', count: phase === 'loading' ? '…' : '' }
  if (state.total === 0) return { label: 'MCP', count: '' }
  return { label: 'MCP', count: `${state.visible}/${state.total}` }
}

/**
 * The chip's hover title: the three numbers without opening the panel.
 * @param state - the latest answer.
 */
export function chipTitle(state: McpSessionState | undefined): string {
  if (state === undefined) return '按会话管理 MCP'
  if (state.total === 0) return '这个 profile 还没有 MCP 服务器'
  const hidden = state.hidden.length
  return `本会话可见 ${state.visible}/${state.total} 台 MCP`
    + `，工具 ${state.tools.visible}/${state.tools.total} 个`
    + (hidden === 0 ? '' : `，已隐藏 ${hidden} 台`)
}

/**
 * Visible servers first, then the ones this Session hides, then the ones the
 * profile turned off; alphabetical inside each group.
 * @param servers - the answer's rows.
 */
export function groupServers(servers: readonly McpSessionServerView[]): McpSessionServerView[] {
  const rank = (server: McpSessionServerView): number => {
    if (!server.enabled) return 2
    return server.hidden ? 1 : 0
  }
  return [...servers].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'en'))
}

/**
 * One row's meta line.
 * @param server - the row.
 * @param compact - use the short transport label, for the narrow Session panel section.
 */
export function serverMeta(server: McpSessionServerView, compact = false): string {
  const parts: string[] = []
  if (server.transport !== undefined) {
    parts.push(server.transport === 'stdio' ? 'stdio' : compact ? 'HTTP' : 'streamable-http')
  }
  if (server.message !== '') parts.push(server.message)
  if (!server.enabled) {
    parts.push('在 MCP 页已关闭')
    return parts.join(' · ')
  }
  if (server.tools === 0) {
    parts.push('没有注册工具')
  } else {
    parts.push(`${server.tools} 个工具`)
  }
  if (server.hidden) parts.push('本会话已隐藏')
  else if (server.tools > 0 && server.visibleTools === 0) {
    parts.push(server.policyDenied >= server.tools ? '全局策略已隐藏' : '当前预设下不可见')
  }
  return parts.join(' · ')
}

/** One line above the list, styled by what it is telling the reader. */
export interface PanelNotice {
  readonly kind: 'error' | 'info'
  readonly text: string
}

/**
 * The single notice the panel shows, in priority order: an action failure, a
 * stale refresh, a gate that cannot enforce, then the all-hidden state.
 * @param input - the panel's current data and failures.
 */
export function panelNotice(input: {
  readonly state?: McpSessionState | undefined
  readonly phase: Phase
  readonly error?: string | undefined
  readonly actionError?: string | undefined
}): PanelNotice | undefined {
  const { state, phase, error, actionError } = input
  if (actionError !== undefined) return { kind: 'error', text: actionError }
  if (phase === 'error' && state !== undefined && error !== undefined) {
    return { kind: 'error', text: `刷新失败，下面还是上一次的结果：${error}` }
  }
  if (state !== undefined && (!state.gate.active || state.gate.reason !== undefined)) {
    return {
      kind: 'error',
      text: `权限门未完全生效：${state.gate.reason ?? '当前组合没有 tools / agents 服务'}`,
    }
  }
  if (state !== undefined && state.total > 0 && everythingHidden(state)) {
    return {
      kind: 'info',
      text: state.defaultApplied && !state.defaultEnabled
        ? '新会话默认不启用 MCP 工具：模型只会带内置工具，打开需要的那台即可。'
        : '本会话的 MCP 已全部隐藏，模型只会带内置工具。',
    }
  }
  return undefined
}

/** The summary line under the panel title. */
export function summaryText(state: McpSessionState): string {
  return `${state.visible} 台可见 · 工具 ${state.tools.visible} 个`
}

/** Every enabled server name, for "hide all". */
export function allEnabledNames(state: McpSessionState): string[] {
  return state.servers.filter(server => server.enabled).map(server => server.name)
}

/**
 * Whether "hide all" would change anything.
 * @param state - the current answer.
 */
export function everythingHidden(state: McpSessionState): boolean {
  const names = allEnabledNames(state)
  return names.length > 0 && names.every(name => state.hidden.includes(name))
}

/**
 * Position the panel against the chip's current rect.
 * @param chip - the composer chip.
 * @param coarse - whether the primary pointer is a touch pointer.
 */
function computeAnchor(chip: HTMLElement, coarse: boolean): Anchor | undefined {
  if (typeof window === 'undefined') return undefined
  const rect = chip.getBoundingClientRect()
  const viewport = window.innerWidth
  if (coarse || viewport < SHEET_MAX_WIDTH) {
    return { left: 0, bottom: 0, width: viewport, sheet: true }
  }
  const width = Math.min(POPOVER_WIDTH, viewport - 16)
  const left = Math.min(Math.max(8, rect.left), Math.max(8, viewport - width - 8))
  return { left, bottom: window.innerHeight - rect.top + 8, width, sheet: false }
}

/** The inline geometry for the portalled panel. */
function anchoredPanelStyle(anchor: Anchor): React.CSSProperties {
  return anchor.sheet
    ? { left: 0, bottom: 0, width: '100%' }
    : { left: anchor.left, bottom: anchor.bottom, width: anchor.width }
}

/** A pop-out glyph: a frame with an arrow leaving it. */
function popOutGlyph(className: string): React.ReactElement {
  return React.createElement(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    React.createElement('path', { d: 'M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3' }),
    React.createElement('path', { d: 'M21 3h-6' }),
    React.createElement('path', { d: 'M21 3v6' }),
    React.createElement('path', { d: 'M21 3 12 12' }),
  )
}

/** A drag grip: two columns of three dots. */
function gripGlyph(className: string): React.ReactElement {
  return React.createElement(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      stroke: 'none',
      'aria-hidden': true,
    },
    [6, 12, 18].flatMap(y => [9, 15].map(x => React.createElement('circle', {
      key: `${x}-${y}`,
      cx: x,
      cy: y,
      r: 1.6,
    }))),
  )
}

/**
 * Build the chip bound to one runtime.
 * @param runtime - Host transport.
 */
export function createMcpSessionChip(
  runtime: McpSessionRuntime,
  options: McpSessionChipOptions = {},
): (props: McpSessionChipProps) => React.ReactElement | null {
  const store = options.store ?? createMcpSessionStore(runtime)
  return function McpSessionChip(props: McpSessionChipProps): React.ReactElement | null {
    const sessionId = props.sessionId
    const Manager = options.manager
    const coarse = useCoarsePointer()
    const { state, phase, error, busy, actionError } = useMcpSessionSnapshot(store, sessionId)
    const [open, setOpen] = React.useState(false)
    const [anchor, setAnchor] = React.useState<Anchor | undefined>(undefined)
    const [managerOpen, setManagerOpen] = React.useState(false)
    const [float, setFloat] = React.useState<FloatPoint | null>(null)
    const floating = float !== null
    const chipRef = React.useRef<HTMLButtonElement | null>(null)
    const popRef = React.useRef<HTMLDivElement | null>(null)
    const dragRef = React.useRef<DragState | null>(null)

    const close = React.useCallback((restoreFocus = false): void => {
      setOpen(false)
      setAnchor(undefined)
      setFloat(null)
      if (restoreFocus) chipRef.current?.focus()
    }, [])

    React.useEffect(() => {
      if (sessionId === undefined) {
        setOpen(false)
        return undefined
      }
      // Switching Sessions closes the panel: its anchor and its rows belong to
      // the Session that opened it.
      setOpen(false)
      setAnchor(undefined)
      setFloat(null)
      setManagerOpen(false)
      store.refresh(sessionId)
      return undefined
    }, [store, sessionId])

    // The manager's「新会话默认启用 MCP」changes what a Session without its own
    // entry means; re-read so the chip and the open panel agree immediately.
    React.useEffect(() => {
      if (sessionId === undefined) return undefined
      const onDefaultChanged = (): void => {
        store.refresh(sessionId)
      }
      window.addEventListener('dsh-mcp-default-changed', onDefaultChanged)
      return () => {
        window.removeEventListener('dsh-mcp-default-changed', onDefaultChanged)
      }
    }, [store, sessionId])

    React.useEffect(() => {
      if (!open) return undefined
      const chip = chipRef.current
      if (chip !== null) setAnchor(computeAnchor(chip, coarse))
      const onPointerDown = (event: PointerEvent): void => {
        const target = event.target as Node | null
        if (target === null) return
        if (chipRef.current?.contains(target) === true) return
        if (popRef.current?.contains(target) === true) return
        close()
      }
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
          close(true)
          return
        }
        // The drawer is modal, so Tab stays inside it; the popover is not, so a
        // reader can tab back into the page.
        if (anchor?.sheet === true) trapTabKey(event, popRef.current)
      }
      const onReflow = (): void => {
        const current = chipRef.current
        if (current !== null) setAnchor(computeAnchor(current, coarse))
      }
      document.addEventListener('pointerdown', onPointerDown, true)
      document.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('resize', onReflow)
      window.addEventListener('scroll', onReflow, true)
      return () => {
        document.removeEventListener('pointerdown', onPointerDown, true)
        document.removeEventListener('keydown', onKeyDown, true)
        window.removeEventListener('resize', onReflow)
        window.removeEventListener('scroll', onReflow, true)
      }
    }, [anchor, close, coarse, open])

    React.useEffect(() => {
      if (!floating) return undefined
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape') return
        // The management dialog renders above the float and owns Escape while
        // it is open; closing both layers with one key press would be wrong.
        if (managerOpen) return
        close(true)
      }
      const onResize = (): void => {
        if (window.innerWidth < SHEET_MAX_WIDTH) {
          // A floating window stops being usable once the sheet layout takes
          // over; the chip reopens it as the drawer.
          setFloat(null)
          return
        }
        const size = panelBoxSize(popRef.current)
        const viewport = { width: window.innerWidth, height: window.innerHeight }
        setFloat(current => current === null
          ? null
          : clampFloatPosition(current, size, viewport))
      }
      document.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('resize', onResize)
      return () => {
        document.removeEventListener('keydown', onKeyDown, true)
        window.removeEventListener('resize', onResize)
      }
    }, [close, floating, managerOpen])

    React.useEffect(() => {
      if (open || floating) popRef.current?.focus()
    }, [floating, open])

    const openPanel = (): void => {
      setOpen(true)
      if (sessionId !== undefined) store.refresh(sessionId)
    }

    /**
     * Turn the open panel into a floating window at its remembered spot.
     *
     * The anchored panel's rectangle is the first position when this browser
     * has not stored one; later pop-outs reopen where the user left the window.
     */
    const openFloat = (): void => {
      const viewport = { width: window.innerWidth, height: window.innerHeight }
      const size = panelBoxSize(popRef.current)
      const rect = popRef.current?.getBoundingClientRect()
      const base = readStoredFloat() ?? {
        left: rect?.left ?? 24,
        top: rect?.top ?? Math.max(8, viewport.height - size.height - 96),
      }
      setOpen(false)
      setAnchor(undefined)
      const position = clampFloatPosition(base, size, viewport)
      setFloat(position)
      storeFloat(position)
      if (sessionId !== undefined) store.refresh(sessionId)
    }

    const onDragDown = (event: React.PointerEvent<HTMLDivElement>): void => {
      if (float === null || event.button !== 0) return
      const target = event.target as HTMLElement | null
      if (target !== null && target.closest('button') !== null) return
      dragRef.current = {
        x: event.clientX,
        y: event.clientY,
        left: float.left,
        top: float.top,
        last: float,
      }
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId)
      } catch {
        // Synthetic pointers (tests) have no capture target; dragging still tracks.
      }
    }

    const onDragMove = (event: React.PointerEvent<HTMLDivElement>): void => {
      const drag = dragRef.current
      if (drag === null) return
      const next = clampFloatPosition(
        {
          left: drag.left + (event.clientX - drag.x),
          top: drag.top + (event.clientY - drag.y),
        },
        panelBoxSize(popRef.current),
        { width: window.innerWidth, height: window.innerHeight },
      )
      drag.last = next
      setFloat(next)
    }

    const onDragUp = (event: React.PointerEvent<HTMLDivElement>): void => {
      const drag = dragRef.current
      if (drag === null) return
      dragRef.current = null
      storeFloat(drag.last)
      try {
        event.currentTarget.releasePointerCapture?.(event.pointerId)
      } catch {
        // Capture already released by the browser.
      }
    }

    const applyHidden = (hidden: readonly string[], key: string): void => {
      if (sessionId === undefined) return
      store.setHidden(sessionId, hidden, key)
    }

    const toggle = (server: McpSessionServerView): void => {
      if (state === undefined || busy !== undefined || !server.enabled) return
      const hidden = new Set(state.hidden)
      if (hidden.has(server.name)) hidden.delete(server.name)
      else hidden.add(server.name)
      applyHidden([...hidden], server.name)
    }

    if (sessionId === undefined) return null

    const parts = chipParts(state, phase)
    const hiddenCount = state?.hidden.length ?? 0
    const chip = React.createElement(
      'button',
      {
        ref: chipRef,
        type: 'button',
        className: 'dsm-mcp__chip',
        'data-open': open || floating ? 'true' : 'false',
        'data-empty': state !== undefined && state.total === 0 ? 'true' : 'false',
        'aria-haspopup': 'dialog',
        'aria-expanded': open || floating,
        'aria-label': hiddenCount > 0
          ? `按会话管理 MCP，本会话已隐藏 ${hiddenCount} 台`
          : '按会话管理 MCP',
        title: chipTitle(state),
        onClick: (): void => {
          if (floating) {
            popRef.current?.focus()
            return
          }
          if (open) close()
          else openPanel()
        },
      },
      packageGlyph('dsm-mcp__glyph'),
      React.createElement('span', { className: 'dsm-mcp__label' }, parts.label),
      parts.count === ''
        ? null
        : React.createElement('span', { className: 'dsm-mcp__count' }, parts.count),
      caretGlyph('dsm-mcp__caret', 'down'),
    )

    const closeManager = (): void => {
      setManagerOpen(false)
      if (floating) popRef.current?.focus()
      else chipRef.current?.focus()
    }

    // The management page rides the same route family as the tab; the product
    // offers no way to select a Conversation view from another slot, so the
    // footer opens it here instead of linking to a tab it cannot reach.
    const managerDialog = managerOpen && Manager !== undefined
      ? React.createElement(McpManagerDialog, { manager: Manager, sessionId, onClose: closeManager })
      : null

    if ((!open || anchor === undefined) && float === null) {
      return managerDialog === null
        ? chip
        : React.createElement(React.Fragment, null, chip, managerDialog)
    }

    const sheet = float === null && anchor?.sheet === true
    const notice = panelNotice({ state, phase, error, actionError })

    const rows = state === undefined
      ? null
      : groupServers(state.servers).map(server => {
        const on = server.enabled && !server.hidden
        return React.createElement(
          'button',
          {
            key: server.name,
            type: 'button',
            className: 'dsm-mcp__row',
            role: 'switch',
            'aria-checked': on,
            'aria-label': `${server.name}：${on ? '本会话可见' : server.hidden ? '本会话已隐藏' : '在 MCP 页已关闭'}`,
            'data-off': server.enabled ? 'false' : 'true',
            disabled: !server.enabled || busy === server.name,
            onClick: (): void => toggle(server),
          },
          React.createElement('span', {
            className: 'dsm-mcp__dot',
            'data-state': server.state,
            'aria-hidden': true,
          }),
          React.createElement(
            'span',
            { className: 'dsm-mcp__text' },
            React.createElement('span', { className: 'dsm-mcp__name' }, server.name),
            React.createElement('span', { className: 'dsm-mcp__meta' }, serverMeta(server)),
          ),
          React.createElement('span', {
            className: 'dsm-mcp__switch',
            'data-on': on ? 'true' : 'false',
            'aria-hidden': true,
          }),
        )
      })

    const body = state !== undefined
      ? state.total === 0
        ? React.createElement(
          'div',
          { className: 'dsm-mcp__state' },
          React.createElement('p', { className: 'dsm-mcp__stateTitle' }, '还没有 MCP 服务器'),
          React.createElement(
            'p',
            { className: 'dsm-mcp__stateBody' },
            '这个 profile 一台都没配。去会话标签栏的「MCP」页加一台，回来这里就能按会话开关。',
          ),
        )
        : React.createElement('div', { className: 'dsm-mcp__list' }, rows)
      : phase === 'error'
        ? React.createElement(
          'div',
          { className: 'dsm-mcp__state' },
          React.createElement('p', { className: 'dsm-mcp__stateTitle' }, '读取失败'),
          React.createElement(
            'p',
            { className: 'dsm-mcp__stateBody' },
            error === undefined ? 'Host 没有返回 MCP 列表。' : `Host 没有返回 MCP 列表：${error}`,
          ),
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__primary',
              onClick: (): void => {
                store.refresh(sessionId)
              },
            },
            '重试',
          ),
        )
        : React.createElement(
          'div',
          { className: 'dsm-mcp__skeleton', 'aria-hidden': true },
          [0, 1, 2].map(index => React.createElement(
            'div',
            { key: index, className: 'dsm-mcp__skeletonRow' },
            React.createElement('span', { className: 'dsm-mcp__skeletonDot' }),
            React.createElement('span', { className: 'dsm-mcp__skeletonBar' }),
            React.createElement('span', { className: 'dsm-mcp__skeletonBar dsm-mcp__skeletonBar--short' }),
          )),
        )

    const canReset = hiddenCount > 0 && busy === undefined
    const canHideAll = state !== undefined && state.total > 0 && !everythingHidden(state) && busy === undefined

    const panel = React.createElement(
      'div',
      {
        ref: popRef,
        className: 'dsm-mcp__pop' + (float === null ? '' : ' dsm-mcp__pop--float'),
        role: 'dialog',
        'aria-label': '本会话的 MCP',
        'aria-modal': sheet ? 'true' : undefined,
        'data-sheet': sheet ? 'true' : 'false',
        'data-float': float === null ? 'false' : 'true',
        tabIndex: -1,
        style: float === null
          ? anchor === undefined ? undefined : anchoredPanelStyle(anchor)
          : { left: float.left, top: float.top, width: FLOAT_WIDTH },
      },
      React.createElement(
        'div',
        {
          className: 'dsm-mcp__head',
          ...(floating
            ? {
              onPointerDown: onDragDown,
              onPointerMove: onDragMove,
              onPointerUp: onDragUp,
              onPointerCancel: onDragUp,
            }
            : {}),
        },
        React.createElement(
          'div',
          { className: 'dsm-mcp__titleRow' },
          React.createElement(
            'div',
            { className: 'dsm-mcp__titleCluster' },
            floating ? gripGlyph('dsm-mcp__grip') : null,
            React.createElement('h2', { className: 'dsm-mcp__title' }, '本会话的 MCP'),
          ),
          React.createElement(
            'div',
            { className: 'dsm-mcp__headActions' },
            state === undefined
              ? null
              : React.createElement('span', { className: 'dsm-mcp__total' }, `共 ${state.total} 台`),
            float === null && sheet !== true
              ? React.createElement(
                'button',
                {
                  type: 'button',
                  className: 'dsm-mcp__iconButton',
                  'aria-label': '弹出为浮窗',
                  title: '浮窗',
                  onClick: openFloat,
                },
                popOutGlyph('dsm-mcp__glyph'),
              )
              : null,
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'dsm-mcp__iconButton',
                'aria-label': '刷新 MCP 列表',
                title: '刷新',
                onClick: (): void => {
                  store.refresh(sessionId)
                },
              },
              refreshGlyph('dsm-mcp__glyph'),
            ),
            sheet || floating
              ? React.createElement(
                'button',
                {
                  type: 'button',
                  className: 'dsm-mcp__iconButton',
                  'aria-label': '关闭',
                  title: '关闭',
                  onClick: (): void => close(true),
                },
                closeGlyph('dsm-mcp__glyph'),
              )
              : null,
          ),
        ),
        state === undefined
          ? null
          : React.createElement(
            'div',
            { className: 'dsm-mcp__summary' },
            React.createElement('span', {
              className: 'dsm-mcp__summaryDot',
              'data-off': state.visible === 0 ? 'true' : 'false',
              'aria-hidden': true,
            }),
            React.createElement('span', null, summaryText(state)),
          ),
      ),
      notice === undefined
        ? null
        : React.createElement(
            'p',
            {
              className: `dsm-mcp__notice${notice.kind === 'info' ? ' dsm-mcp__notice--info' : ''}`,
              role: 'status',
            },
            notice.text,
          ),
      body,
      state === undefined
        ? null
        : React.createElement(
          'p',
          { className: 'dsm-mcp__hint' },
          '隐藏后，本会话的模型收不到这些服务器的工具；当前这一步里已经发出的调用会被拒绝。',
        ),
      React.createElement(
        'div',
        { className: 'dsm-mcp__foot' },
        React.createElement(
          'div',
          { className: 'dsm-mcp__footActions' },
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__linkButton',
              disabled: !canReset,
              onClick: (): void => applyHidden([], 'all-on'),
            },
            '全部显示',
          ),
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__linkButton',
              disabled: !canHideAll || state === undefined,
              onClick: (): void => {
                if (state === undefined) return
                applyHidden(allEnabledNames(state), 'all-off')
              },
            },
            '全部隐藏',
          ),
        ),
        Manager === undefined
          ? React.createElement(
            'span',
            {
              className: 'dsm-mcp__footHint',
              title: '会话标签栏 →「MCP」页管理全部服务器与工具权限',
            },
            '在「MCP」页管理',
            caretGlyph('dsm-mcp__caret', 'right'),
          )
          : React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__linkButton dsm-mcp__manageButton',
              title: '打开 MCP 管理页：增删服务器、登录、工具权限',
              onClick: (): void => {
                // A floating panel stays behind the dialog: closing the dialog
                // should return to it rather than to the composer.
                if (!floating) close()
                setManagerOpen(true)
              },
            },
            '管理 MCP',
            caretGlyph('dsm-mcp__caret', 'right'),
          ),
      ),
    )

    return React.createElement(
      React.Fragment,
      null,
      chip,
      createPortal(
        React.createElement(
          React.Fragment,
          null,
          sheet
            ? React.createElement('div', {
              className: 'dsm-mcp__scrim',
              onClick: (): void => close(true),
              'aria-hidden': true,
            })
            : null,
          panel,
        ),
        document.body,
      ),
      managerDialog,
    )
  }
}
