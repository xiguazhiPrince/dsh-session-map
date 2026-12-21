/**
 * 右侧栏 Markdown 文档里的 Mermaid 图表预览。
 *
 * 文档预览包渲染 Markdown 时没有把围栏交给插件的机会（`MarkdownText` 没有
 * `renderCode` 委托），所以这里挂到文档预览头部的 `sidebar.right.tab.document.actions`
 * 列表插槽（与「引用到对话」同一个列表，不会和 keyed 的渲染器旁路抢键）：组件只画
 * 一个隐藏锚点，从「引用到对话」已经登记好的源码旁路里读回当前预览的 Markdown
 * 源码，在预览正文里按源码匹配出 Mermaid 代码块，把「图表预览」按钮追加进代码块
 * 工具栏，并把渲染结果放在代码块卡片内部；切到图表时只隐藏代码正文，标题栏和
 * 按钮保持可见。
 *
 * DOM 由产品管理，React 重渲染可能把追加的节点移走，因此用 MutationObserver 重新
 * 扫描；切换状态按「源码 + 出现序号」记在组件 ref 里，重扫描后仍然保留。
 *
 * @module dsh-session-map/mermaid/document
 */

import * as React from 'react'
import { loadedSourceOf } from '../quote-to-chat/source-bridge'
import { errorMessageOf, renderMermaidDiagram } from './render'
import { matchMermaidBlocks, normalizeCodeText } from './source'
import { currentDarkScheme, observeDarkScheme } from './theme'
import { createMermaidZoomControls, fitMermaidZoomLayer, type MermaidZoomControls } from './zoom'

/** 预览根节点选择器：产品在 `PreviewFrame` 上写的渲染器 id。 */
const PREVIEW_ROOT_SELECTOR = '[data-document-preview]'

/** 预览正文标记。 */
const PREVIEW_BODY_SELECTOR = '[data-textpreview-body]'

/** 产品代码块根节点的稳定类名（`CodeBlock` 固定加上的 `md-code-block`）。 */
const CODE_BLOCK_SELECTOR = '.md-code-block'

/** 代码块正文容器。 */
const CODE_CONTENT_SELECTOR = '[data-code-block-content]'

/** 代码块标题栏（含语言与复制/换行按钮）。 */
const BANNER_SELECTOR = '[data-code-block-banner]'

/** 源码旁路尚未写入时的重试间隔与上限。 */
const SOURCE_RETRY_MS = 30
const SOURCE_RETRY_LIMIT = 100

/** 文档预览正文组件传下来的 owner props（本组件不读取字段）。 */
export interface DocumentMermaidProps {
  /** 文档绝对路径；列表插槽的 owner props，这里只用于类型占位。 */
  readonly absolutePath?: string | undefined
}

type View = 'source' | 'diagram'

/** 一个已挂上按钮与图表容器的代码块。 */
interface Decoration {
  readonly block: HTMLElement
  readonly key: string
  readonly code: string
  readonly button: HTMLButtonElement
  readonly diagram: HTMLDivElement
  readonly zoomControls: MermaidZoomControls
  readonly content: HTMLElement | null
  view: View
  zoom: number
  token: number
}

/**
 * 造文档预览的 Mermaid 装饰组件。
 * @returns 可注册进 `sidebar.right.tab.document.actions` 的组件。
 */
export function createDocumentMermaidDecorator(): (props: DocumentMermaidProps) => React.ReactElement {
  function DocumentMermaidDecorator(): React.ReactElement {
    const anchorRef = React.useRef<HTMLSpanElement | null>(null)
    const viewsRef = React.useRef<Map<string, View>>(new Map())
    const zoomsRef = React.useRef<Map<string, number>>(new Map())

    React.useEffect(() => {
      const anchor = anchorRef.current
      if (anchor === null) return undefined
      const doc = anchor.ownerDocument
      const root = anchor.closest(PREVIEW_ROOT_SELECTOR)
      const body = root?.querySelector(PREVIEW_BODY_SELECTOR)
      if (!(root instanceof HTMLElement) || !(body instanceof HTMLElement)) return undefined

      const views = viewsRef.current
      const zooms = zoomsRef.current
      let decorations: Decoration[] = []
      let disposed = false
      let scheduled = false
      let retryTimer: ReturnType<typeof setTimeout> | null = null
      let retries = 0
      let dark = currentDarkScheme(doc)
      const resizeObserver = typeof ResizeObserver === 'function'
        ? new ResizeObserver((entries) => {
          for (const entry of entries) {
            const diagram = entry.target
            if (!(diagram instanceof HTMLElement)) continue
            const layer = diagram.querySelector<HTMLElement>('.dsm-mermaid__zoom')
            if (layer !== null) fitMermaidZoomLayer(diagram, layer)
          }
        })
        : null

      const renderDiagram = (decoration: Decoration): void => {
        const token = ++decoration.token
        const diagram = decoration.diagram
        const status = doc.createElement('span')
        status.className = 'dsm-mermaid__status'
        status.textContent = '正在渲染图表…'
        diagram.replaceChildren(status)
        renderMermaidDiagram(decoration.code, dark).then((svg) => {
          if (disposed || token !== decoration.token || decoration.view !== 'diagram' || !decoration.block.isConnected) return
          const layer = doc.createElement('div')
          layer.className = 'dsm-mermaid__zoom'
          layer.style.setProperty('--dsm-mermaid-zoom', String(decoration.zoom))
          layer.innerHTML = svg
          diagram.replaceChildren(layer)
          fitMermaidZoomLayer(diagram, layer)
        }, (error: unknown) => {
          if (disposed || token !== decoration.token || decoration.view !== 'diagram' || !decoration.block.isConnected) return
          const failure = doc.createElement('span')
          failure.className = 'dsm-mermaid__error'
          failure.setAttribute('role', 'alert')
          failure.textContent = `图表渲染失败：${errorMessageOf(error)}`
          diagram.replaceChildren(failure)
        })
      }

      const applyView = (decoration: Decoration): void => {
        const showDiagram = decoration.view === 'diagram'
        decoration.button.textContent = showDiagram ? '查看源码' : '图表预览'
        decoration.button.setAttribute('aria-pressed', showDiagram ? 'true' : 'false')
        decoration.button.title = showDiagram ? '查看 Mermaid 源码' : '以图表形式预览 Mermaid'
        if (decoration.content !== null) decoration.content.style.display = showDiagram ? 'none' : ''
        decoration.diagram.hidden = !showDiagram
        decoration.zoomControls.element.hidden = !showDiagram
        if (showDiagram) {
          applyZoom(decoration)
          renderDiagram(decoration)
        } else {
          decoration.token += 1
          decoration.diagram.replaceChildren()
        }
      }

      const applyZoom = (decoration: Decoration): void => {
        const layer = decoration.diagram.querySelector<HTMLElement>('.dsm-mermaid__zoom')
        if (layer !== null) layer.style.setProperty('--dsm-mermaid-zoom', String(decoration.zoom))
        decoration.zoomControls.update(decoration.zoom)
      }

      const removeDecoration = (decoration: Decoration): void => {
        decoration.token += 1
        decoration.button.remove()
        decoration.zoomControls.element.remove()
        resizeObserver?.unobserve(decoration.diagram)
        decoration.diagram.remove()
        if (decoration.content !== null) decoration.content.style.display = ''
      }

      const decorate = (block: HTMLElement, key: string, code: string): Decoration | null => {
        const banner = block.querySelector(BANNER_SELECTOR)
        if (!(banner instanceof HTMLElement)) return null
        const content = block.querySelector(CODE_CONTENT_SELECTOR)
        const contentElement = content instanceof HTMLElement ? content : null
        const button = doc.createElement('button')
        button.type = 'button'
        button.className = 'dsm-mermaid__toggle dsm-mermaid__toggle--doc'
        button.setAttribute('data-dsm-mermaid-toggle', '')
        const actions = banner.lastElementChild
        const host = actions instanceof HTMLElement && actions !== banner ? actions : banner
        host.appendChild(button)
        const zoomControls = createMermaidZoomControls(doc, (next) => {
          decoration.zoom = next
          zooms.set(key, next)
          applyZoom(decoration)
        })
        host.appendChild(zoomControls.element)
        const diagram = doc.createElement('div')
        diagram.className = 'dsm-mermaid__diagram dsm-mermaid__diagram--doc'
        diagram.setAttribute('data-dsm-mermaid-diagram', '')
        diagram.hidden = true
        block.appendChild(diagram)
        resizeObserver?.observe(diagram)
        const decoration: Decoration = {
          block,
          key,
          code,
          button,
          diagram,
          zoomControls,
          content: contentElement,
          view: views.get(key) ?? 'source',
          zoom: zooms.get(key) ?? 1,
          token: 0,
        }
        button.addEventListener('click', () => {
          decoration.view = decoration.view === 'source' ? 'diagram' : 'source'
          views.set(decoration.key, decoration.view)
          applyView(decoration)
        })
        applyView(decoration)
        return decoration
      }

      const scheduleRetry = (): void => {
        if (disposed || retryTimer !== null || retries >= SOURCE_RETRY_LIMIT) return
        retries += 1
        retryTimer = setTimeout(() => {
          retryTimer = null
          scan()
        }, SOURCE_RETRY_MS)
      }

      const scan = (): void => {
        if (disposed) return
        const text = loadedSourceOf(root)
        if (text === undefined || text === '') {
          // 源码旁路和本组件在同一轮提交里挂载；源码还没写进来时稍后重试。
          scheduleRetry()
          return
        }
        retries = SOURCE_RETRY_LIMIT
        const blocks = Array.from(body.querySelectorAll<HTMLElement>(CODE_BLOCK_SELECTOR))
        const domCodes = blocks.map(block => normalizeCodeText(
          block.querySelector(CODE_CONTENT_SELECTOR)?.textContent ?? '',
        ))
        const matched = matchMermaidBlocks(domCodes, text)
        const existingByBlock = new Map(decorations.map(decoration => [decoration.block, decoration]))
        const next: Decoration[] = []
        for (const match of matched) {
          const block = blocks[match.index]
          if (block === undefined) continue
          const content = block.querySelector(CODE_CONTENT_SELECTOR)
          const contentElement = content instanceof HTMLElement ? content : null
          const existing = existingByBlock.get(block)
          if (existing !== undefined && existing.key === match.key
            && existing.content === contentElement
            && existing.button.isConnected && existing.diagram.isConnected) {
            next.push(existing)
            existingByBlock.delete(block)
            continue
          }
          if (existing !== undefined) {
            removeDecoration(existing)
            existingByBlock.delete(block)
          }
          const created = decorate(block, match.key, match.code)
          if (created !== null) next.push(created)
        }
        for (const leftover of existingByBlock.values()) removeDecoration(leftover)
        decorations = next
      }

      const scheduleScan = (): void => {
        if (scheduled || disposed) return
        scheduled = true
        queueMicrotask(() => {
          scheduled = false
          scan()
        })
      }

      const mutationObserver = new MutationObserver(scheduleScan)
      mutationObserver.observe(body, { childList: true, subtree: true, characterData: true })
      const stopTheme = observeDarkScheme(doc, (next) => {
        dark = next
        for (const decoration of decorations) {
          if (decoration.view === 'diagram') renderDiagram(decoration)
        }
      })

      scan()

      return () => {
        disposed = true
        mutationObserver.disconnect()
        resizeObserver?.disconnect()
        stopTheme()
        if (retryTimer !== null) clearTimeout(retryTimer)
        for (const decoration of decorations) removeDecoration(decoration)
        decorations = []
      }
    }, [])

    return React.createElement('span', {
      ref: anchorRef,
      className: 'dsm-mermaid__anchor',
      hidden: true,
    })
  }
  return DocumentMermaidDecorator
}
