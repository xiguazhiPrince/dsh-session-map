/**
 * 文档预览装饰组件的轻量测试：它只渲染一个隐藏锚点，真正的装饰在浏览器 effect 里。
 *
 * @module dsh-session-map/mermaid/document.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createDocumentMermaidDecorator } from './document'

describe('DocumentMermaidDecorator', () => {
  it('renders only a hidden anchor; decoration happens in the effect', () => {
    const Decorator = createDocumentMermaidDecorator()
    const markup = renderToStaticMarkup(React.createElement(Decorator, {}))
    expect(markup).toContain('dsm-mermaid__anchor')
    expect(markup).toContain('hidden')
    expect(markup).not.toContain('dsm-mermaid__toggle')
  })
})
