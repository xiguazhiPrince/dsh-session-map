/**
 * Tests for the MCP approval card markup.
 *
 * @module dsh-session-map/mcp-manager/approval-overlay.test
 */
import { describe, expect, it } from 'vitest'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { McpApprovalComposer, McpApprovalInteraction } from './approval-overlay'
import type { McpPendingApproval } from './model'

/** One pending approval as the card receives it. */
const view: McpPendingApproval = {
  id: 'req-1',
  sessionId: 'session-1',
  server: 'motty-hosts',
  tool: 'terminal_exec',
  toolName: 'mcp__motty-hosts__terminal_exec',
  fields: [{ key: 'command', value: 'lsof -i :3080' }],
  raw: '{"command":"lsof -i :3080"}',
  createdAt: new Date(0).toISOString(),
}

/** Render the card and return the action button class for one label. */
function buttonClass(markup: string, label: string): string | undefined {
  const pattern = new RegExp(`<button[^>]*class="([^"]*)"[^>]*>${label}</button>`)
  return pattern.exec(markup)?.[1]
}

describe('McpApprovalComposer actions', () => {
  const interaction = new McpApprovalInteraction(view, 1, async () => {})
  const markup = renderToStaticMarkup(
    React.createElement(McpApprovalComposer, { matched: interaction }),
  )

  it('orders the actions as 总是放行 → 拒绝 → 仅本会话允许 → 允许一次', () => {
    const labels = ['总是放行', '拒绝', '仅本会话允许', '允许一次']
    const positions = labels.map(label => markup.indexOf(`>${label}</button>`))
    expect(positions.every(position => position >= 0)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
  })

  it('de-emphasizes 总是放行, marks 仅本会话允许, and makes 允许一次 primary', () => {
    expect(buttonClass(markup, '总是放行')).toBe('mcp-appr-btn mcp-appr-btn--quiet')
    expect(buttonClass(markup, '拒绝')).toBe('mcp-appr-btn mcp-appr-btn--danger')
    expect(buttonClass(markup, '仅本会话允许')).toBe('mcp-appr-btn mcp-appr-btn--session')
    expect(buttonClass(markup, '允许一次')).toBe('mcp-appr-btn mcp-appr-btn--primary')
  })

  it('explains the session option next to the actions', () => {
    expect(markup).toContain('「仅本会话允许」可在输入框上方撤销；「总是放行」会写入本机权限')
    expect(markup).toContain('「仅本会话允许」在本会话内不再询问，可在输入框上方撤销')
    expect(markup.indexOf('可在输入框上方撤销')).toBeLessThan(markup.indexOf('>总是放行</button>'))
  })
})
