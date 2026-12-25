/**
 * MCP 管理页的模态弹窗：输入框芯片的弹层与会话面板里的「本会话的 MCP」
 * 一节共用同一个弹窗，保证两处打开的页面、焦点与 Esc 行为一致。
 *
 * 弹窗挂到 `document.body`。从会话面板打开时（浮层态的会话面板点外面就会
 * 关闭），弹窗自己拦下 `pointerdown` 与 Esc，避免点弹窗里的内容或按 Esc
 * 关弹窗时把背后的会话面板一起关掉。
 *
 * @module dsh-session-map/mcp-manager/manager-dialog
 */
import * as React from 'react'
import { createPortal } from 'react-dom'
import { closeGlyph } from './session-glyphs'

/**
 * 把 Tab 留在模态容器内；第一个和最后一个可聚焦元素互相回绕。
 * @param event - 正在处理的键盘事件。
 * @param container - 模态元素。
 */
export function trapTabKey(event: KeyboardEvent, container: HTMLElement | null): void {
  if (event.key !== 'Tab' || container === null) return
  const focusables = [...container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )]
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (first === undefined || last === undefined) {
    event.preventDefault()
    container.focus()
    return
  }
  if (event.shiftKey) {
    if (document.activeElement === first || document.activeElement === container) {
      event.preventDefault()
      last.focus()
    }
  } else if (document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

/** 管理弹窗的入参。 */
export interface McpManagerDialogProps {
  /** 管理页组件；由调用方传入已绑定的运行入口。 */
  readonly manager: React.ComponentType<{ readonly sessionId: string }>
  /** 当前会话。 */
  readonly sessionId: string
  /** 用户关闭弹窗（关闭按钮、遮罩或 Esc）。 */
  readonly onClose: () => void
  /**
   * 是否拦下弹窗内的 `pointerdown`。会话面板浮层态在点面板外时关闭，
   * 弹窗挂在 body 上，不拦的话点弹窗里任何地方都会把面板关掉。
   */
  readonly containPointer?: boolean
}

/**
 * 渲染 MCP 管理弹窗。挂载时聚焦弹窗；Esc 只关闭最上面的这一层。
 * @param props - 管理页、会话、关闭回调与指针拦截开关。
 */
export function McpManagerDialog({
  manager: Manager,
  sessionId,
  onClose,
  containPointer = false,
}: McpManagerDialogProps): React.ReactElement {
  const dialogRef = React.useRef<HTMLDivElement | null>(null)
  const scrimRef = React.useRef<HTMLDivElement | null>(null)
  const closeRef = React.useRef(onClose)
  closeRef.current = onClose

  React.useEffect(() => {
    dialogRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        // 自己拥有这一层的 Esc：先阻止背后的会话面板浮层收到它。
        event.preventDefault()
        event.stopPropagation()
        closeRef.current()
        return
      }
      trapTabKey(event, dialogRef.current)
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => { document.removeEventListener('keydown', onKeyDown, true) }
  }, [])

  React.useEffect(() => {
    if (!containPointer) return undefined
    const stop = (event: Event): void => { event.stopPropagation() }
    const dialog = dialogRef.current
    const scrim = scrimRef.current
    dialog?.addEventListener('pointerdown', stop)
    scrim?.addEventListener('pointerdown', stop)
    return () => {
      dialog?.removeEventListener('pointerdown', stop)
      scrim?.removeEventListener('pointerdown', stop)
    }
  }, [containPointer])

  return createPortal(
    React.createElement(
      React.Fragment,
      null,
      React.createElement('div', {
        ref: scrimRef,
        className: 'dsm-mcp__managerScrim',
        onClick: (): void => { closeRef.current() },
        'aria-hidden': true,
      }),
      React.createElement(
        'div',
        {
          ref: dialogRef,
          className: 'dsm-mcp__manager',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': 'MCP 管理',
          tabIndex: -1,
        },
        React.createElement(
          'div',
          { className: 'dsm-mcp__managerHead' },
          React.createElement('span', { className: 'dsm-mcp__managerTitle' }, 'MCP 管理'),
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'dsm-mcp__iconButton',
              'aria-label': '关闭 MCP 管理',
              onClick: (): void => { closeRef.current() },
            },
            closeGlyph('dsm-mcp__glyph'),
          ),
        ),
        React.createElement(
          'div',
          { className: 'dsm-mcp__managerBody' },
          React.createElement(Manager, { sessionId }),
        ),
      ),
    ),
    document.body,
  )
}
