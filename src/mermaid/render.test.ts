/**
 * Mermaid 渲染队列与缓存的单元测试（注入假的 mermaid 接口，不启动浏览器）。
 *
 * @module dsh-session-map/mermaid/render.test
 */
import { describe, expect, it, vi } from 'vitest'
import {
  createMermaidRenderer,
  errorMessageOf,
  type MermaidApi,
  type MermaidInitializeConfig,
} from './render'

/** 记录调用顺序的假 mermaid。 */
function fakeApi(): {
  api: MermaidApi
  configs: MermaidInitializeConfig[]
  rendered: string[]
} {
  const configs: MermaidInitializeConfig[] = []
  const rendered: string[] = []
  const api: MermaidApi = {
    initialize: (config) => { configs.push(config) },
    render: async (_id, text) => {
      rendered.push(text)
      return { svg: `<svg data-code="${text}"></svg>` }
    },
  }
  return { api, configs, rendered }
}

describe('createMermaidRenderer', () => {
  it('initializes with the requested theme and caches per code and theme', async () => {
    const { api, configs, rendered } = fakeApi()
    const render = createMermaidRenderer(async () => api)

    const first = await render('graph TD\nA-->B', false)
    const second = await render('graph TD\nA-->B', false)
    expect(first).toBe('<svg data-code="graph TD\nA-->B"></svg>')
    expect(second).toBe(first)
    expect(rendered).toHaveLength(1)
    expect(configs[0]).toMatchObject({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'default',
    })

    const dark = await render('graph TD\nA-->B', true)
    expect(dark).toBe(first)
    expect(rendered).toHaveLength(2)
    expect(configs[1]?.theme).toBe('dark')
  })

  it('serializes concurrent renders and initializes before each uncached render', async () => {
    const order: string[] = []
    let active = 0
    let maxActive = 0
    const api: MermaidApi = {
      initialize: (config) => { order.push(`init:${config.theme}`) },
      render: async (_id, text) => {
        active += 1
        maxActive = Math.max(maxActive, active)
        order.push(`start:${text}`)
        await new Promise(resolve => setTimeout(resolve, 5))
        order.push(`end:${text}`)
        active -= 1
        return { svg: `<svg>${text}</svg>` }
      },
    }
    const render = createMermaidRenderer(async () => api)
    const results = await Promise.all([
      render('A', false),
      render('B', true),
      render('A', false),
    ])
    expect(results).toEqual(['<svg>A</svg>', '<svg>B</svg>', '<svg>A</svg>'])
    expect(maxActive).toBe(1)
    expect(order).toEqual([
      'init:default',
      'start:A',
      'end:A',
      'init:dark',
      'start:B',
      'end:B',
    ])
  })

  it('reuses a cached SVG with a fresh root id so repeated placements do not share ids', async () => {
    let calls = 0
    const api: MermaidApi = {
      initialize: () => undefined,
      render: async (id) => {
        calls += 1
        return { svg: `<svg id="${id}"><style>#${id} .node{}</style></svg>` }
      },
    }
    const render = createMermaidRenderer(async () => api)
    const first = await render('graph TD\nA-->B', false)
    const second = await render('graph TD\nA-->B', false)
    expect(calls).toBe(1)
    expect(first).toContain('id="dsm-mermaid-1"')
    expect(second).toContain('id="dsm-mermaid-2"')
    expect(second).not.toContain('dsm-mermaid-1')
    expect(second).toContain('#dsm-mermaid-2 .node')
  })

  it('does not cache failures, so a later click can retry', async () => {
    const api: MermaidApi = {
      initialize: () => undefined,
      render: vi.fn()
        .mockRejectedValueOnce(new Error('语法错误'))
        .mockResolvedValueOnce({ svg: '<svg>ok</svg>' }),
    }
    const load = vi.fn(async () => api)
    const render = createMermaidRenderer(load)
    await expect(render('bad', false)).rejects.toThrow('语法错误')
    await expect(render('bad', false)).resolves.toBe('<svg>ok</svg>')
    expect(load).toHaveBeenCalledTimes(2)
  })
})

describe('errorMessageOf', () => {
  it('reads Error messages and falls back for empty or non-Error values', () => {
    expect(errorMessageOf(new Error('boom'))).toBe('boom')
    expect(errorMessageOf(new Error(''))).toBe('未知错误')
    expect(errorMessageOf('text')).toBe('text')
    expect(errorMessageOf(undefined)).toBe('未知错误')
    expect(errorMessageOf(42)).toBe('42')
  })
})
