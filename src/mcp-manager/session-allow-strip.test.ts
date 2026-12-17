/**
 * Tests for the composer strip listing session-scoped tool allowances.
 *
 * @module dsh-session-map/mcp-manager/session-allow-strip.test
 */
import { describe, expect, it } from 'vitest'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  SessionAllowsPanel,
  allowanceKey,
  createMcpSessionAllowsStrip,
  type McpSessionAllowsRuntime,
} from './session-allow-strip'

const allowed = [
  { server: 'motty-hosts', tool: 'terminal_exec' },
  { server: 'dbx', tool: 'dbx_execute_query' },
] as const

/** Runtime stub; SSR never calls it, and the component only needs the shape. */
const runtime: McpSessionAllowsRuntime = {
  loadSessionAllowedTools: async () => [],
  revokeSessionAllowedTool: async () => [],
}

describe('SessionAllowsPanel', () => {
  it('renders nothing while there is no allowance', () => {
    const markup = renderToStaticMarkup(React.createElement(SessionAllowsPanel, {
      allowed: [],
      onRevoke: () => {},
    }))
    expect(markup).toBe('')
  })

  it('renders the header, count and one row per allowed tool', () => {
    const markup = renderToStaticMarkup(React.createElement(SessionAllowsPanel, {
      allowed,
      onRevoke: () => {},
    }))
    expect(markup).toContain('本会话内允许')
    expect(markup).toContain('仅当前会话生效，新开会话自动清除')
    expect(markup).toContain('2 个工具')
    expect(markup).toContain('aria-label="本会话内允许的 MCP 工具"')
    for (const item of allowed) {
      expect(markup).toContain(`>${item.server}<`)
      expect(markup).toContain(`>${item.tool}<`)
      expect(markup).toContain(`aria-label="撤销 ${item.server} 的 ${item.tool} 本会话允许"`)
    }
    expect(markup.match(/>撤销<\/button>/g)).toHaveLength(2)
    expect(markup.indexOf('motty-hosts')).toBeLessThan(markup.indexOf('dbx'))
  })

  it('shows the busy label and an inline error while keeping the rows', () => {
    const markup = renderToStaticMarkup(React.createElement(SessionAllowsPanel, {
      allowed,
      busyKey: allowanceKey('motty-hosts', 'terminal_exec'),
      error: '撤销失败：Host 没有响应',
      onRevoke: () => {},
    }))
    expect(markup).toContain('撤销中…')
    expect(markup).toContain('role="alert"')
    expect(markup).toContain('撤销失败：Host 没有响应')
    expect(markup).toContain('>dbx_execute_query<')
    expect(markup.match(/disabled=""/g)).toHaveLength(2)
  })

  it('keeps a stable key for one server and tool pair', () => {
    expect(allowanceKey('srv', 'tool')).not.toBe(allowanceKey('srv', 'other'))
    expect(allowanceKey('srv', 'tool')).toBe(allowanceKey('srv', 'tool'))
  })
})

describe('createMcpSessionAllowsStrip', () => {
  it('renders nothing before a Session is known', () => {
    const Strip = createMcpSessionAllowsStrip(runtime)
    expect(renderToStaticMarkup(React.createElement(Strip, {}))).toBe('')
  })
})
