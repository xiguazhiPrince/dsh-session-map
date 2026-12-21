/**
 * 图表缩放的共享常量与文档侧控件。
 *
 * 聊天里的缩放控件是 React 组件（见 `fence.ts`），右侧栏文档里是直接挂进代码块
 * 工具栏的 DOM 节点；两边共用同一套范围、步长与百分比文案，避免两个入口的缩放
 * 行为不一致。
 *
 * @module dsh-session-map/mermaid/zoom
 */

/** 最小缩放比例。 */
export const MERMAID_MIN_ZOOM = 0.5

/** 最大缩放比例。 */
export const MERMAID_MAX_ZOOM = 3

/** 每次点击的缩放步长。 */
export const MERMAID_ZOOM_STEP = 0.25

/**
 * 把缩放比例收进允许范围，并抹掉浮点累加误差。
 * @param value - 目标缩放比例。
 * @returns 落在 [0.5, 3] 内的缩放比例。
 */
export function clampMermaidZoom(value: number): number {
  if (!Number.isFinite(value)) return 1
  const rounded = Math.round(value * 100) / 100
  return Math.min(MERMAID_MAX_ZOOM, Math.max(MERMAID_MIN_ZOOM, rounded))
}

/**
 * 把缩放比例格式化成按钮上显示的百分比。
 * @param zoom - 缩放比例。
 * @returns 例如 `100%`。
 */
export function mermaidZoomLabel(zoom: number): string {
  return `${Math.round(zoom * 100)}%`
}

/**
 * 把缩放层的基准宽度设成「图表自然宽度与容器可用宽度里较小的那个」。
 *
 * CSS `zoom` 会连同布局尺寸一起缩放，但前提是缩放层有一个明确的宽度：如果它只是
 * `width: 100%`，缩放后仍然填满容器，看起来不会变大。这里从 SVG 的 `viewBox` 取
 * 自然宽度，按容器当前可用宽度封顶，再把缩放层宽度固定成像素值；之后改 `zoom`
 * 就能真正放大并让容器出现滚动条。
 * @param diagram - 图表容器（`.dsm-mermaid__diagram`）。
 * @param layer - 包裹 SVG 的缩放层（`.dsm-mermaid__zoom`）。
 */
export function fitMermaidZoomLayer(diagram: HTMLElement, layer: HTMLElement): void {
  const svg = layer.querySelector<SVGSVGElement>('svg')
  if (svg === null) return
  const view = diagram.ownerDocument.defaultView
  const computed = view?.getComputedStyle(diagram)
  const padding = computed === undefined
    ? 0
    : (Number.parseFloat(computed.paddingLeft) || 0) + (Number.parseFloat(computed.paddingRight) || 0)
  const available = Math.max(0, diagram.clientWidth - padding)
  const viewBox = svg.viewBox?.baseVal
  let natural = viewBox !== undefined && viewBox.width > 0 ? viewBox.width : 0
  if (natural <= 0) {
    const widthAttribute = Number.parseFloat(svg.getAttribute('width') ?? '')
    if (Number.isFinite(widthAttribute) && widthAttribute > 0) natural = widthAttribute
  }
  if (natural <= 0) natural = available
  const base = available > 0 ? Math.min(available, natural) : natural
  if (base > 0) layer.style.width = `${base}px`
}

/** 文档侧缩放控件的句柄。 */
export interface MermaidZoomControls {
  /** 可追加到代码块工具栏的控件组。 */
  readonly element: HTMLElement
  /** 同步当前缩放比例对应的百分比与按钮禁用状态。 */
  update(zoom: number): void
}

/**
 * 造一组文档侧缩放按钮：`−`、当前百分比（点击重置为 100%）、`+`。
 * @param doc - 文档对象。
 * @param onChange - 用户点击后得到的新缩放比例（已收进允许范围）。
 * @returns 控件组与同步方法。
 */
export function createMermaidZoomControls(
  doc: Document,
  onChange: (next: number) => void,
): MermaidZoomControls {
  let current = 1
  const group = doc.createElement('span')
  group.className = 'dsm-mermaid__zoom-controls dsm-mermaid__zoom-controls--doc'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', '图表缩放')

  const makeButton = (label: string, text: string, extraClass: string): HTMLButtonElement => {
    const button = doc.createElement('button')
    button.type = 'button'
    button.className = `dsm-mermaid__zoom-button ${extraClass}`.trim()
    button.setAttribute('aria-label', label)
    button.title = label
    button.textContent = text
    group.appendChild(button)
    return button
  }

  const zoomOut = makeButton('缩小图表', '−', 'dsm-mermaid__zoom-out')
  const zoomValue = makeButton('重置缩放', '100%', 'dsm-mermaid__zoom-value')
  const zoomIn = makeButton('放大图表', '+', 'dsm-mermaid__zoom-in')

  zoomOut.addEventListener('click', () => {
    onChange(clampMermaidZoom(current - MERMAID_ZOOM_STEP))
  })
  zoomIn.addEventListener('click', () => {
    onChange(clampMermaidZoom(current + MERMAID_ZOOM_STEP))
  })
  zoomValue.addEventListener('click', () => {
    onChange(1)
  })

  const update = (zoom: number): void => {
    current = clampMermaidZoom(zoom)
    zoomValue.textContent = mermaidZoomLabel(current)
    zoomOut.disabled = current <= MERMAID_MIN_ZOOM
    zoomIn.disabled = current >= MERMAID_MAX_ZOOM
  }
  update(1)

  return { element: group, update }
}
