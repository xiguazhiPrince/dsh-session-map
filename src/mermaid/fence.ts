/**
 * 聊天回复里的 Mermaid 围栏层。
 *
 * 注册到产品的 `conversation.chat.markdown.fence` 槽位（key 为 `mermaid`）。默认
 * 显示原来的代码块，并在上方给一个「图表预览」按钮；点击后懒加载 mermaid，把
 * 代码块换成渲染好的 SVG，按钮变成「查看源码」。消息还在流式生成时不提供预览，
 * 避免把半截语法当成错误图渲染出来。
 *
 * @module dsh-session-map/mermaid/fence
 */

import * as React from 'react'
import { errorMessageOf, renderMermaidDiagram } from './render'
import { useDarkScheme } from './theme'
import {
  clampMermaidZoom,
  fitMermaidZoomLayer,
  MERMAID_MAX_ZOOM,
  MERMAID_MIN_ZOOM,
  MERMAID_ZOOM_STEP,
  mermaidZoomLabel,
} from './zoom'

/** 围栏槽位传进来的内容（只列出本层用到的字段）。 */
export interface MermaidFenceProps {
  readonly lang?: string | undefined
  readonly code: string
  readonly streaming?: boolean | undefined
  readonly meta?: string | undefined
  readonly children?: React.ReactNode
}

type DiagramState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly svg: string }
  | { readonly status: 'error'; readonly message: string }

/**
 * 造聊天围栏层组件。
 * @returns 可注册进 `conversation.chat.markdown.fence` 的组件。
 */
export function createMermaidFenceLayer(): (props: MermaidFenceProps) => React.ReactElement {
  function MermaidFenceLayer(props: MermaidFenceProps): React.ReactElement {
    const { code, streaming = false, children } = props
    const [view, setView] = React.useState<'source' | 'diagram'>('source')
    const [state, setState] = React.useState<DiagramState>({ status: 'idle' })
    const [zoom, setZoom] = React.useState(1)
    const diagramRef = React.useRef<HTMLDivElement | null>(null)
    const dark = useDarkScheme()

    // 源码换了（重新生成或消息更新）就回到源码视图，别把旧图贴到新代码上。
    React.useEffect(() => {
      setView('source')
      setState({ status: 'idle' })
      setZoom(1)
    }, [code])

    React.useEffect(() => {
      if (view !== 'diagram' || streaming) return undefined
      let cancelled = false
      setState({ status: 'loading' })
      renderMermaidDiagram(code, dark).then((svg) => {
        if (!cancelled) setState({ status: 'ready', svg })
      }, (error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: errorMessageOf(error) })
      })
      return () => { cancelled = true }
    }, [view, streaming, code, dark])

    const showingDiagram = view === 'diagram' && !streaming
    const readySvg = state.status === 'ready' ? state.svg : ''

    // CSS zoom 需要缩放层有明确的基准宽度；按容器可用宽度与图表自然宽度算出来，
    // 并在容器宽度变化时重算。
    React.useEffect(() => {
      if (!showingDiagram || readySvg === '') return undefined
      const diagram = diagramRef.current
      if (diagram === null) return undefined
      const layer = diagram.querySelector<HTMLElement>('.dsm-mermaid__zoom')
      if (layer === null) return undefined
      const update = (): void => { fitMermaidZoomLayer(diagram, layer) }
      update()
      if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(update)
        observer.observe(diagram)
        return () => { observer.disconnect() }
      }
      return undefined
    }, [showingDiagram, readySvg])

    const toggle = (): void => {
      setView(current => (current === 'source' ? 'diagram' : 'source'))
    }

    let body: React.ReactNode
    if (!showingDiagram) {
      body = children
    } else if (state.status === 'ready') {
      body = React.createElement('div', {
        ref: diagramRef,
        className: 'dsm-mermaid__diagram',
        'data-dsm-mermaid-diagram': '',
      }, React.createElement('div', {
        className: 'dsm-mermaid__zoom',
        style: { '--dsm-mermaid-zoom': String(zoom) } as React.CSSProperties,
        dangerouslySetInnerHTML: { __html: state.svg },
      }))
    } else if (state.status === 'error') {
      body = React.createElement('div', {
        className: 'dsm-mermaid__diagram',
        'data-dsm-mermaid-diagram': '',
        role: 'alert',
      }, React.createElement('span', {
        className: 'dsm-mermaid__error',
      }, `图表渲染失败：${state.message}`))
    } else {
      body = React.createElement('div', {
        className: 'dsm-mermaid__diagram',
        'data-dsm-mermaid-diagram': '',
        role: 'status',
      }, React.createElement('span', {
        className: 'dsm-mermaid__status',
      }, '正在渲染图表…'))
    }

    const zoomButton = (label: string, text: string, disabled: boolean, onClick: () => void, extraClass: string): React.ReactElement =>
      React.createElement('button', {
        type: 'button',
        className: `dsm-mermaid__zoom-button ${extraClass}`,
        'aria-label': label,
        title: label,
        disabled,
        onClick,
      }, text)

    const zoomControls = showingDiagram
      ? React.createElement('span', {
        className: 'dsm-mermaid__zoom-controls',
        role: 'group',
        'aria-label': '图表缩放',
      },
      zoomButton('缩小图表', '−', zoom <= MERMAID_MIN_ZOOM, () => { setZoom(current => clampMermaidZoom(current - MERMAID_ZOOM_STEP)) }, 'dsm-mermaid__zoom-out'),
      zoomButton('重置缩放', mermaidZoomLabel(zoom), false, () => { setZoom(1) }, 'dsm-mermaid__zoom-value'),
      zoomButton('放大图表', '+', zoom >= MERMAID_MAX_ZOOM, () => { setZoom(current => clampMermaidZoom(current + MERMAID_ZOOM_STEP)) }, 'dsm-mermaid__zoom-in'))
      : null

    return React.createElement('div', { className: 'dsm-mermaid', 'data-dsm-mermaid': '' },
      React.createElement('div', { className: 'dsm-mermaid__bar' },
        zoomControls,
        React.createElement('button', {
          type: 'button',
          className: 'dsm-mermaid__toggle',
          disabled: streaming,
          'aria-pressed': showingDiagram ? 'true' : 'false',
          title: streaming
            ? '生成完成后可预览图表'
            : showingDiagram ? '查看 Mermaid 源码' : '以图表形式预览 Mermaid',
          onClick: toggle,
        }, showingDiagram ? '查看源码' : '图表预览')),
      body)
  }
  return MermaidFenceLayer
}
