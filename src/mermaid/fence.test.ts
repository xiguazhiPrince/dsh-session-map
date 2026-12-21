/**
 * 聊天围栏层的渲染测试：默认显示源码与「图表预览」按钮，流式生成时禁用按钮。
 *
 * @module dsh-session-map/mermaid/fence.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createMermaidFenceLayer } from './fence'

/** 渲染一层围栏。 */
function render(props: { code: string; streaming?: boolean; children?: React.ReactNode }): string {
  const Layer = createMermaidFenceLayer()
  return renderToStaticMarkup(React.createElement(Layer, {
    lang: 'mermaid',
    code: props.code,
    streaming: props.streaming ?? false,
    children: props.children ?? React.createElement('pre', null, props.code),
  }))
}

describe('MermaidFenceLayer', () => {
  it('shows the source and a preview button by default', () => {
    const markup = render({ code: 'graph TD\nA-->B' })
    expect(markup).toContain('dsm-mermaid')
    expect(markup).toContain('dsm-mermaid__toggle')
    expect(markup).toContain('>图表预览</button>')
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).toContain('graph TD')
    expect(markup).not.toContain('data-dsm-mermaid-diagram')
    expect(markup).not.toContain('dsm-mermaid__zoom-controls')
  })

  it('disables preview while the message streams', () => {
    const markup = render({ code: 'graph TD', streaming: true })
    expect(markup).toContain('disabled=""')
    expect(markup).toContain('title="生成完成后可预览图表"')
    expect(markup).toContain('>图表预览</button>')
  })
})
