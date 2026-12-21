/**
 * Mermaid 图表预览的浏览器侧安装。
 *
 * 两个入口共用同一份渲染器与样式：
 * - 聊天回复：注册 `conversation.chat.markdown.fence` 槽位的 `mermaid` 层，默认显示
 *   源码，按钮切换成图表；
 * - 右侧栏 Markdown 文档：注册 `sidebar.right.tab.document.actions` 列表插槽里的旁路
 *   组件，读取「引用到对话」已登记的源码，在文档预览的代码块工具栏上追加同样的
 *   按钮。
 *
 * 只依赖 `slots` 服务；没有它就直接跳过，样式随 fiber 回收。
 *
 * @module dsh-session-map/mermaid
 */

import type { Context } from '@deepseek-ai/cordis'
import { lookup, type SlotsService } from '../session-map/sidebar-right'
import { MERMAID_CSS } from './css'
import { createDocumentMermaidDecorator } from './document'
import { createMermaidFenceLayer } from './fence'

/** 聊天 Markdown 围栏的语言层槽位。 */
const FENCE_SLOT = 'conversation.chat.markdown.fence'

/** 本层对应的语言键（产品会把围栏语言转小写）。 */
const FENCE_KEY = 'mermaid'

/** 文档预览头部的动作列表插槽（与「引用到对话」同一个列表，不抢 keyed 键）。 */
const DOCUMENT_ACTIONS_SLOT = 'sidebar.right.tab.document.actions'

/** 本条目在文档工具栏里的稳定 id。 */
const DOCUMENT_ENTRY_ID = 'session-map-mermaid-document'

/** 排在「引用到对话」之后、其它动作之前。 */
const DOCUMENT_ENTRY_ORDER = 35

/**
 * 安装 Mermaid 图表预览。
 * @param ctx - 浏览器根上下文。
 */
export function installMermaid(ctx: Context): void {
  const slots = lookup<SlotsService>(ctx, 'slots')
  if (slots === undefined) return

  ctx.effect(() => {
    const element = document.createElement('style')
    element.textContent = MERMAID_CSS
    document.head.appendChild(element)
    return () => { element.remove() }
  }, 'mermaid: stylesheet')

  const MermaidFenceLayer = createMermaidFenceLayer()
  ctx.effect(() => slots.inject(FENCE_SLOT, () => slots.register(
    { name: FENCE_SLOT, key: FENCE_KEY, id: 'session-map-mermaid-fence' },
    MermaidFenceLayer,
  )), 'mermaid: chat fence')

  const DocumentMermaidDecorator = createDocumentMermaidDecorator()
  ctx.effect(() => slots.inject(DOCUMENT_ACTIONS_SLOT, () => slots.register(
    { name: DOCUMENT_ACTIONS_SLOT, id: DOCUMENT_ENTRY_ID, order: DOCUMENT_ENTRY_ORDER },
    DocumentMermaidDecorator,
  )), 'mermaid: document decorator')
}
