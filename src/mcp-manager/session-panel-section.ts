/**
 * 会话面板里的「本会话的 MCP」一节。
 *
 * 内容与输入框芯片的弹层一致，但直接内联画在面板里，不再套一层浮层：
 * 面板处于浮层态时，点面板外的任何东西都会把它关掉，挂在 body 上的弹层
 * 会被当成「外面」。列表行按面板宽度收紧，标题右侧的「共 N 台」由
 * `createMcpSessionPanelCount` 注册到 `conversation.session.panel.section.actions`。
 *
 * 状态来自芯片也订阅的那份共享 store，所以一边切换开关，另一边立刻同步。
 *
 * @module dsh-session-map/mcp-manager/session-panel-section
 */
import * as React from 'react'
import { McpManagerDialog } from './manager-dialog'
import { caretGlyph } from './session-glyphs'
import { useMcpSessionSnapshot, type McpSessionStore } from './session-store'
import {
  allEnabledNames,
  everythingHidden,
  groupServers,
  panelNotice,
  serverMeta,
  summaryText,
} from './session-chip'
import type { McpSessionServerView } from './model'

/** 会话面板分节收到的会话信息。 */
export interface McpSessionPanelSectionProps {
  /** 当前会话；不带会话时什么都不画。 */
  readonly sessionId?: string | undefined
}

/** 分节的可选入口。 */
export interface McpSessionPanelSectionOptions {
  /** 管理页组件；传了才有「管理 MCP」按钮。 */
  readonly manager?: React.ComponentType<{ readonly sessionId: string }>
}

/** 标题右侧只读计数组件的入参。 */
export interface McpSessionPanelCountProps {
  /** 当前会话。 */
  readonly sessionId?: string | undefined
}

/**
 * 建一个绑定到共享状态的会话面板分节。
 * @param store - 与输入框芯片共用的会话级 MCP 状态。
 * @param options - 管理页组件。
 */
export function createMcpSessionPanelSection(
  store: McpSessionStore,
  options: McpSessionPanelSectionOptions = {},
): (props: McpSessionPanelSectionProps) => React.ReactElement | null {
  const Manager = options.manager

  return function McpSessionPanelSection({ sessionId }: McpSessionPanelSectionProps): React.ReactElement | null {
    const snapshot = useMcpSessionSnapshot(store, sessionId)
    const [managerOpen, setManagerOpen] = React.useState(false)
    const manageRef = React.useRef<HTMLButtonElement | null>(null)

    // 面板每次打开都会重新挂载分节：顺手向 Host 要一份最新数据。
    React.useEffect(() => {
      if (sessionId === undefined) return
      store.refresh(sessionId)
    }, [store, sessionId])

    React.useEffect(() => { setManagerOpen(false) }, [sessionId])

    if (sessionId === undefined) return null

    const { state, phase, error, busy, actionError } = snapshot
    // 这个 profile 一台 MCP 服务器都没有：整节不画，面板会连同标题一起隐去。
    if (state !== undefined && state.total === 0) return null
    const notice = panelNotice({ state, phase, error, actionError })
    const canReset = state !== undefined && state.hidden.length > 0 && busy === undefined
    const canHideAll = state !== undefined && state.total > 0 && !everythingHidden(state) && busy === undefined

    const toggle = (server: McpSessionServerView): void => {
      if (state === undefined || busy !== undefined || !server.enabled) return
      const hidden = new Set(state.hidden)
      if (hidden.has(server.name)) hidden.delete(server.name)
      else hidden.add(server.name)
      store.setHidden(sessionId, [...hidden], server.name)
    }

    const closeManager = (): void => {
      setManagerOpen(false)
      manageRef.current?.focus()
    }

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
            React.createElement('span', { className: 'dsm-mcp__meta' }, serverMeta(server, true)),
          ),
          React.createElement('span', {
            className: 'dsm-mcp__switch',
            'data-on': on ? 'true' : 'false',
            'aria-hidden': true,
          }),
        )
      })

    const body = state !== undefined
      ? React.createElement('div', { className: 'dsm-mcp__list' }, rows)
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
              onClick: (): void => { store.refresh(sessionId) },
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

    const manageFallback = React.createElement(
      'span',
      {
        className: 'dsm-mcp__footHint',
        title: '会话标签栏 →「MCP」页管理全部服务器与工具权限',
      },
      '在「MCP」页管理',
      caretGlyph('dsm-mcp__caret', 'right'),
    )

    const manageButton = React.createElement(
      'button',
      {
        ref: manageRef,
        type: 'button',
        className: 'dsm-mcp__linkButton dsm-mcp__manageButton',
        title: '打开 MCP 管理页：增删服务器、登录、工具权限',
        onClick: (): void => { setManagerOpen(true) },
      },
      '管理 MCP',
      caretGlyph('dsm-mcp__caret', 'right'),
    )

    return React.createElement(
      'div',
      { className: 'dsm-mcp__psec', 'data-mcp-panel-section': '' },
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
        { className: 'dsm-mcp__psecFoot' },
        React.createElement(
          'div',
          { className: 'dsm-mcp__footActions' },
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__linkButton',
              disabled: !canReset,
              onClick: (): void => { store.setHidden(sessionId, [], 'all-on') },
            },
            '全部显示',
          ),
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__linkButton',
              disabled: !canHideAll,
              onClick: (): void => {
                if (state === undefined) return
                store.setHidden(sessionId, allEnabledNames(state), 'all-off')
              },
            },
            '全部隐藏',
          ),
        ),
        Manager === undefined ? manageFallback : manageButton,
      ),
      managerOpen && Manager !== undefined
        ? React.createElement(McpManagerDialog, {
          manager: Manager,
          sessionId,
          onClose: closeManager,
          containPointer: true,
        })
        : null,
    )
  }
}

/**
 * 建一个只读的「共 N 台」计数，注册到分节标题右侧。
 * @param store - 与芯片共用的会话级 MCP 状态。
 */
export function createMcpSessionPanelCount(
  store: McpSessionStore,
): (props: McpSessionPanelCountProps) => React.ReactElement | null {
  return function McpSessionPanelCount({ sessionId }: McpSessionPanelCountProps): React.ReactElement | null {
    const snapshot = useMcpSessionSnapshot(store, sessionId)
    const total = snapshot.state?.total
    if (total === undefined || total === 0) return null
    return React.createElement('span', { className: 'dsm-mcp__ptotal' }, `共 ${total} 台`)
  }
}
