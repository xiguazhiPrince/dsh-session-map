/**
 * Composer chip: the three text rules it derives and its closed-state markup.
 *
 * @module dsh-session-map/mcp-manager/session-chip.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  allEnabledNames,
  chipParts,
  chipTitle,
  clampFloatPosition,
  createMcpSessionChip,
  everythingHidden,
  groupServers,
  panelNotice,
  serverMeta,
  summaryText,
  type McpSessionRuntime,
} from './session-chip'
import type { McpSessionServerView, McpSessionState } from './model'

/** One server row with the fields a test does not care about filled in. */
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

/** One Session answer over the given rows. */
function snapshot(servers: readonly McpSessionServerView[]): McpSessionState {
  return {
    sessionId: 'session-1',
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

describe('chipParts', () => {
  it('shows an ellipsis while the first answer is loading', () => {
    expect(chipParts(undefined, 'loading')).toEqual({ label: 'MCP', count: '…' })
  })

  it('shows an empty count after a failed first load', () => {
    expect(chipParts(undefined, 'error')).toEqual({ label: 'MCP', count: '' })
  })

  it('shows the visible/total ratio', () => {
    const state = snapshot([
      server({ name: 'dbx', tools: 12, visibleTools: 12 }),
      server({ name: 'grafana', tools: 23, hidden: true }),
      server({ name: 'linear', enabled: false, state: 'off' }),
    ])
    expect(chipParts(state, 'ready')).toEqual({ label: 'MCP', count: '1/3' })
  })

  it('drops the ratio when this profile has no MCP servers at all', () => {
    expect(chipParts(snapshot([]), 'ready')).toEqual({ label: 'MCP', count: '' })
  })
})

describe('chipTitle', () => {
  it('summarises the counts and the hidden number', () => {
    const state = snapshot([
      server({ name: 'dbx', tools: 12, visibleTools: 12 }),
      server({ name: 'grafana', tools: 23, hidden: true }),
    ])
    expect(chipTitle(state)).toBe('本会话可见 1/2 台 MCP，工具 12/35 个，已隐藏 1 台')
  })

  it('says what is missing instead of inventing numbers', () => {
    expect(chipTitle(undefined)).toBe('按会话管理 MCP')
    expect(chipTitle(snapshot([]))).toBe('这个 profile 还没有 MCP 服务器')
  })
})

describe('groupServers', () => {
  it('orders visible, then hidden, then globally off, alphabetical inside a group', () => {
    const rows = [
      server({ name: 'linear', enabled: false, state: 'off' }),
      server({ name: 'yunxiao', tools: 8, visibleTools: 8 }),
      server({ name: 'grafana', hidden: true }),
      server({ name: 'dbx', tools: 12, visibleTools: 12 }),
    ]
    expect(groupServers(rows).map(row => row.name)).toEqual(['dbx', 'yunxiao', 'grafana', 'linear'])
  })
})

describe('serverMeta', () => {
  it('reads transport, tool count and state in that order', () => {
    expect(serverMeta(server({ name: 'dbx', transport: 'stdio', tools: 12, visibleTools: 12 })))
      .toBe('stdio · 12 个工具')
    expect(serverMeta(server({
      name: 'grafana',
      transport: 'http',
      tools: 23,
      hidden: true,
    }))).toBe('streamable-http · 23 个工具 · 本会话已隐藏')
  })

  it('explains a zero instead of leaving it blank', () => {
    expect(serverMeta(server({ name: 'notion', transport: 'stdio', tools: 5, visibleTools: 0, policyDenied: 5 })))
      .toBe('stdio · 5 个工具 · 全局策略已隐藏')
    expect(serverMeta(server({ name: 'empty', transport: 'stdio', tools: 0 })))
      .toBe('stdio · 没有注册工具')
    expect(serverMeta(server({ name: 'linear', transport: 'http', enabled: false, state: 'off' })))
      .toBe('streamable-http · 在 MCP 页已关闭')
  })

  it('shortens the HTTP transport label for the narrow panel section', () => {
    expect(serverMeta(server({ name: 'yunxiao', transport: 'http', tools: 72, visibleTools: 72 }), true))
      .toBe('HTTP · 72 个工具')
    expect(serverMeta(server({ name: 'dbx', transport: 'stdio', tools: 15, visibleTools: 15, hidden: true }), true))
      .toBe('stdio · 15 个工具 · 本会话已隐藏')
  })
})

describe('bulk helpers', () => {
  it('summarises what the panel is showing', () => {
    const state = snapshot([
      server({ name: 'dbx', tools: 12, visibleTools: 12 }),
      server({ name: 'grafana', tools: 23, hidden: true }),
    ])
    expect(summaryText(state)).toBe('1 台可见 · 工具 12 个')
    expect(allEnabledNames(state)).toEqual(['dbx', 'grafana'])
    expect(everythingHidden(state)).toBe(false)
  })

  it('recognises the state where every enabled server is hidden', () => {
    const state = snapshot([
      server({ name: 'dbx', hidden: true }),
      server({ name: 'linear', enabled: false, state: 'off' }),
    ])
    expect(everythingHidden(state)).toBe(true)
  })
})

describe('closed chip markup', () => {
  const runtime: McpSessionRuntime = {
    loadSessionState: () => new Promise(() => undefined),
    setSessionHidden: () => new Promise(() => undefined),
  }

  it('renders nothing without a Session id', () => {
    const Chip = createMcpSessionChip(runtime)
    expect(renderToStaticMarkup(React.createElement(Chip, {}))).toBe('')
  })

  it('renders the compact control with an accessible label', () => {
    const Chip = createMcpSessionChip(runtime)
    const markup = renderToStaticMarkup(React.createElement(Chip, { sessionId: 'session-1' }))
    expect(markup).toContain('dsm-mcp__chip')
    expect(markup).toContain('aria-haspopup="dialog"')
    expect(markup).toContain('aria-expanded="false"')
    expect(markup).toContain('>MCP<')
    expect(markup).toContain('dsm-mcp__glyph')
  })
})
describe('serverMeta status detail', () => {
  it('shows the live status message before the tool count', () => {
    expect(serverMeta(server({
      name: 'grafana',
      transport: 'stdio',
      tools: 3,
      visibleTools: 3,
      message: '正在重连',
    }))).toBe('stdio · 正在重连 · 3 个工具')
  })

  it('separates a policy gap from a preset gap', () => {
    expect(serverMeta(server({
      name: 'policy',
      transport: 'stdio',
      tools: 3,
      visibleTools: 0,
      policyDenied: 3,
    }))).toBe('stdio · 3 个工具 · 全局策略已隐藏')
    expect(serverMeta(server({
      name: 'preset',
      transport: 'stdio',
      tools: 3,
      visibleTools: 0,
      policyDenied: 1,
    }))).toBe('stdio · 3 个工具 · 当前预设下不可见')
  })
})

describe('panelNotice', () => {
  const ready = snapshot([server({ name: 'dbx', tools: 1, visibleTools: 1 })])

  it('prefers an action failure over everything else', () => {
    expect(panelNotice({ state: ready, phase: 'ready', actionError: '写入失败' }))
      .toEqual({ kind: 'error', text: '写入失败' })
  })

  it('says when a refresh failed but the rows are the previous answer', () => {
    expect(panelNotice({ state: ready, phase: 'error', error: 'HTTP 502' }))
      .toEqual({ kind: 'error', text: '刷新失败，下面还是上一次的结果：HTTP 502' })
  })

  it('warns when the gate is installed but cannot enforce', () => {
    const gated = { ...ready, gate: { active: true, reason: '工具注册表没有 getAll()' } }
    expect(panelNotice({ state: gated, phase: 'ready' }))
      .toEqual({ kind: 'error', text: '权限门未完全生效：工具注册表没有 getAll()' })
  })

  it('explains the all-hidden state as information, not an error', () => {
    const allHidden = snapshot([
      server({ name: 'dbx', tools: 1, hidden: true }),
    ])
    expect(panelNotice({ state: allHidden, phase: 'ready' }))
      .toEqual({ kind: 'info', text: '本会话的 MCP 已全部隐藏，模型只会带内置工具。' })
  })

  it('says when the all-hidden state comes from the profile default', () => {
    const allHidden = snapshot([
      server({ name: 'dbx', tools: 1, hidden: true }),
    ])
    const defaultOff = { ...allHidden, defaultEnabled: false, defaultApplied: true }
    expect(panelNotice({ state: defaultOff, phase: 'ready' }))
      .toEqual({
        kind: 'info',
        text: '新会话默认不启用 MCP 工具：模型只会带内置工具，打开需要的那台即可。',
      })
  })

  it('stays quiet when the answer is healthy', () => {
    expect(panelNotice({ state: ready, phase: 'ready' })).toBeUndefined()
  })
})

describe('clampFloatPosition', () => {
  const viewport = { width: 1200, height: 800 }
  const size = { width: 352, height: 500 }

  it('keeps a panel that already fits exactly where it is', () => {
    expect(clampFloatPosition({ left: 500, top: 120 }, size, viewport)).toEqual({ left: 500, top: 120 })
  })

  it('pulls a panel back inside the top-left margin', () => {
    expect(clampFloatPosition({ left: -20, top: 1 }, size, viewport)).toEqual({ left: 8, top: 8 })
  })

  it('stops a panel at the bottom-right margin', () => {
    expect(clampFloatPosition({ left: 999, top: 999 }, size, viewport))
      .toEqual({ left: 840, top: 292 })
  })

  it('still leaves the margin when the viewport is smaller than the panel', () => {
    expect(clampFloatPosition({ left: 100, top: 100 }, size, { width: 300, height: 400 }))
      .toEqual({ left: 8, top: 8 })
  })

  it('rounds sub-pixel drag positions', () => {
    expect(clampFloatPosition({ left: 100.6, top: 40.2 }, size, viewport))
      .toEqual({ left: 101, top: 40 })
  })
})
