/**
 * 跟随 DSH 的明暗主题。
 *
 * DSH 的主题展示层通过 `body[data-ds-dark-theme]` 切换暗色变量，并在系统主题变化
 * 时更新它。Mermaid 画出来的 SVG 颜色是写死在图里的，没法靠 CSS 变量自动换色，
 * 因此这里读出当前明暗，并在属性或系统主题变化时通知调用方重画。
 *
 * @module dsh-session-map/mermaid/theme
 */

import * as React from 'react'

/**
 * 读出文档当前的明暗主题。
 * @param doc - 文档对象。
 * @returns 暗色为 `true`。
 */
export function currentDarkScheme(doc: Document): boolean {
  const body = doc.body
  if (body?.hasAttribute('data-ds-dark-theme') === true) return true
  if (doc.documentElement?.getAttribute('data-theme') === 'dark') return true
  const view = doc.defaultView
  return view !== null && typeof view.matchMedia === 'function'
    && view.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * 监听明暗主题变化。
 * @param doc - 文档对象。
 * @param onChange - 主题真正变化时收到新的明暗值。
 * @returns 取消监听的函数。
 */
export function observeDarkScheme(doc: Document, onChange: (dark: boolean) => void): () => void {
  let last = currentDarkScheme(doc)
  const notify = (): void => {
    const next = currentDarkScheme(doc)
    if (next === last) return
    last = next
    onChange(next)
  }
  const observer = typeof MutationObserver === 'function' ? new MutationObserver(notify) : null
  const body = doc.body
  if (observer !== null && body !== null) {
    observer.observe(body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  }
  const root = doc.documentElement
  if (observer !== null && root !== null && root !== body) {
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] })
  }
  const media = doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)')
  media?.addEventListener('change', notify)
  return () => {
    observer?.disconnect()
    media?.removeEventListener('change', notify)
  }
}

/**
 * React 侧读取当前明暗主题的钩子；主题切换时触发重渲染。
 * @returns 暗色为 `true`。
 */
export function useDarkScheme(): boolean {
  const [dark, setDark] = React.useState(() => (typeof document === 'undefined' ? false : currentDarkScheme(document)))
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined
    return observeDarkScheme(document, setDark)
  }, [])
  return dark
}
