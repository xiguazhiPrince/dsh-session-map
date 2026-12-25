/**
 * 会话面板「本会话的 MCP」分节：渲染内容、计数、以及和输入框芯片共用状态。
 *
 * @module dsh-session-map/mcp-manager/session-panel-section.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  createMcpSessionPanelCount,
  createMcpSessionPanelSection,
} from './session-panel-section'
import { createMcpSessionChip } from './session-chip'
import { createMcpSessionStore, type McpSessionRuntime } from './session-store'
import type { McpSessionServerView, McpSessionState } from './model'

/** 一行服务器，未指定的字段填默认值。 */
function server(overrides: Partial<McpSessionServerView> & { readonly name: string }): McpSessionServerView {
  return {
    enabled: true,
    state: 'online',
    message: '',
    tools: 0,
    visibleTools: 0,
    hidden: false,
    policyDenied: 0,
    ...overrides,
  }
}

/** 根据行构造一份会话状态。 */
function snapshot(servers: readonly McpSessionServerView[]): McpSessionState {
  return {
    sessionId: 's1',
    servers,
    hidden: servers.filter(row => row.hidden).map(row => row.name),
    total: servers.length,
    visible: servers.filter(row => row.enabled && !row.hidden && row.visibleTools > 0).length,
    tools: {
      total: servers.reduce((sum, row) => sum + row.tools, 0),
      visible: servers.reduce((sum, row) => sum + row.visibleTools, 0),
    },
    agentLive: true,
    source: 'agent',
    gate: { active: true },
    defaultEnabled: true,
    defaultApplied: false,
  }
}

const rows = snapshot([
  server({ name: 'yunxiao', transport: 'http', tools: 72, visibleTools: 72 }),
  server({ name: 'dbx', transport: 'stdio', tools: 15, visibleTools: 0, hidden: true }),
])

/** 让已落定的 Promise 回调跑完。 */
async function tick(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

/** 管理页占位组件。 */
function Manager(): React.ReactElement | null {
  return null
}

/** 直接从一个已加载的 store 建分节。 */
async function loadedStore(state: McpSessionState = rows): Promise<ReturnType<typeof createMcpSessionStore>> {
  const runtime: McpSessionRuntime = {
    loadSessionState: async () => state,
    setSessionHidden: async (_id, hidden) => snapshot(
      state.servers.map(row => ({
        ...row,
        hidden: hidden.includes(row.name),
        visibleTools: hidden.includes(row.name) ? 0 : row.tools,
      })),
    ),
  }
  const store = createMcpSessionStore(runtime)
  store.refresh('s1')
  await tick()
  return store
}

describe('McpSessionPanelSection', () => {
  it('renders nothing without a Session id', () => {
    const Section = createMcpSessionPanelSection(createMcpSessionStore({
      loadSessionState: () => new Promise(() => undefined),
      setSessionHidden: () => new Promise(() => undefined),
    }))
    expect(renderToStaticMarkup(React.createElement(Section, {}))).toBe('')
  })

  it('lists every server inline with its switch, summary and footer', async () => {
    const store = await loadedStore()
    const Section = createMcpSessionPanelSection(store, { manager: Manager })
    const markup = renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))
    expect(markup).toContain('dsm-mcp__psec')
    expect(markup).toContain('data-mcp-panel-section')
    expect(markup).toContain('1 台可见 · 工具 72 个')
    expect(markup).toContain('role="switch"')
    expect(markup).toContain('aria-checked="true"')
    expect(markup).toContain('aria-checked="false"')
    expect(markup).toContain('>yunxiao<')
    expect(markup).toContain('HTTP · 72 个工具')
    expect(markup).toContain('stdio · 15 个工具 · 本会话已隐藏')
    expect(markup).toContain('全部显示')
    expect(markup).toContain('全部隐藏')
    expect(markup).toContain('管理 MCP')
    expect(markup).not.toContain('在「MCP」页管理')
  })

  it('falls back to the tab hint when no management page is wired', async () => {
    const store = await loadedStore()
    const Section = createMcpSessionPanelSection(store)
    const markup = renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))
    expect(markup).not.toContain('管理 MCP')
    expect(markup).toContain('在「MCP」页管理')
  })

  it('shows a skeleton before the first answer arrives', () => {
    const store = createMcpSessionStore({
      loadSessionState: () => new Promise(() => undefined),
      setSessionHidden: () => new Promise(() => undefined),
    })
    const Section = createMcpSessionPanelSection(store)
    const markup = renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))
    expect(markup).toContain('dsm-mcp__skeleton')
    expect(markup).toContain('全部显示')
  })

  it('explains a failed first load and offers a retry', async () => {
    const store = createMcpSessionStore({
      loadSessionState: async () => { throw new Error('HTTP 502') },
      setSessionHidden: async () => rows,
    })
    store.refresh('s1')
    await tick()
    const Section = createMcpSessionPanelSection(store)
    const markup = renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))
    expect(markup).toContain('读取失败')
    expect(markup).toContain('HTTP 502')
    expect(markup).toContain('>重试<')
  })

  it('renders nothing when the profile has no MCP server at all', async () => {
    const store = await loadedStore(snapshot([]))
    const Section = createMcpSessionPanelSection(store)
    expect(renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))).toBe('')
  })
})

describe('McpSessionPanelCount', () => {
  it('shows the profile total beside the section title', async () => {
    const store = await loadedStore()
    const Count = createMcpSessionPanelCount(store)
    expect(renderToStaticMarkup(React.createElement(Count, { sessionId: 's1' }))).toContain('共 2 台')
  })

  it('stays out of the title while loading or with no servers', async () => {
    const pending = createMcpSessionStore({
      loadSessionState: () => new Promise(() => undefined),
      setSessionHidden: () => new Promise(() => undefined),
    })
    const Count = createMcpSessionPanelCount(pending)
    expect(renderToStaticMarkup(React.createElement(Count, { sessionId: 's1' }))).toBe('')

    const empty = await loadedStore(snapshot([]))
    const EmptyCount = createMcpSessionPanelCount(empty)
    expect(renderToStaticMarkup(React.createElement(EmptyCount, { sessionId: 's1' }))).toBe('')
  })
})

describe('shared state between the chip and the panel section', () => {
  it('reflects a toggle made from either seat in the other', async () => {
    const store = await loadedStore()
    const runtime: McpSessionRuntime = {
      loadSessionState: async () => rows,
      setSessionHidden: async (_id, hidden) => snapshot(
        rows.servers.map(row => ({
          ...row,
          hidden: hidden.includes(row.name),
          visibleTools: hidden.includes(row.name) ? 0 : row.tools,
        })),
      ),
    }
    const Chip = createMcpSessionChip(runtime, { store })
    const Section = createMcpSessionPanelSection(store, { manager: Manager })

    const beforeChip = renderToStaticMarkup(React.createElement(Chip, { sessionId: 's1' }))
    const beforeSection = renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))
    expect(beforeChip).toContain('>1/2<')
    expect(beforeSection).toContain('1 台可见 · 工具 72 个')

    // 分节里把隐藏的 dbx 打开：芯片的计数应同时从 1/2 变成 2/2。
    store.setHidden('s1', [], 'dbx')
    await tick()

    const afterChip = renderToStaticMarkup(React.createElement(Chip, { sessionId: 's1' }))
    const afterSection = renderToStaticMarkup(React.createElement(Section, { sessionId: 's1' }))
    expect(afterChip).toContain('>2/2<')
    expect(afterSection).toContain('2 台可见 · 工具 87 个')
    expect(afterSection).toContain('aria-checked="true"')
  })
})
