/**
 * MCP 列表页的结构测试：宽档两栏并排，窄档列表与详情二选一，详情顶部带返回。
 *
 * @module dsh-session-map/mcp-manager/page.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ListPage } from './client'
import type { McpManagerState, McpServerView } from './model'

const SERVER: McpServerView = {
  id: 'mcp-demo',
  name: 'demo',
  transport: 'stdio',
  enabled: true,
  state: 'online',
  message: '',
  tools: 2,
  live: true,
  oauth: false,
  oauthRefreshable: false,
  expressionCount: 0,
  command: 'npx',
  args: ['-y', 'demo-mcp'],
  env: {},
  cwd: '',
  url: '',
  headers: {},
  timeoutMs: 30_000,
  reconnectEnabled: true,
}

const STATE: McpManagerState = {
  patchFile: '/home/me/.dsh/profiles/web/cordis.patch.yml',
  profileDir: 'web',
  updatedAt: '2026-11-29T05:00:00.000Z',
  servers: [SERVER],
  unmanaged: [],
  gate: { active: true },
  defaultEnabled: true,
}

const noop = (): void => {}

/** 一页的最小 props：只保留渲染用到的回调。 */
function page(extra: { readonly width: number; readonly selectedName: string | null; readonly onBack?: () => void }): string {
  return renderToStaticMarkup(React.createElement(ListPage, {
    state: STATE,
    selectedName: extra.selectedName,
    search: '',
    filter: 'all',
    refreshing: false,
    updatedAt: STATE.updatedAt,
    staleFailure: null,
    actionFailure: null,
    actionWarning: null,
    actionBusy: false,
    oauthBusy: false,
    refreshBusy: false,
    authUrl: null,
    defaultBusy: false,
    onSetDefault: noop,
    adoptNotice: null,
    onSearch: noop,
    onFilter: noop,
    onRefresh: noop,
    onSelect: noop,
    onToggle: noop,
    onAdopt: noop,
    onAdd: noop,
    onImport: noop,
    onExport: noop,
    onEdit: noop,
    onDiagnose: noop,
    onDelete: noop,
    onLogin: noop,
    onRefreshToken: noop,
    onReconnect: noop,
    permBusy: false,
    onToolPermission: noop,
    onAllToolPermission: noop,
    width: extra.width,
    ...(extra.onBack === undefined ? {} : { onBack: extra.onBack }),
  }))
}

describe('McpManager ListPage', () => {
  // 页面把样式表内联在标记里：结构断言先去掉它，否则类名会从 CSS 里命中。
  const bodyOnly = (markup: string): string => markup.replace(/<style>[\s\S]*?<\/style>/g, '')

  it('keeps both panes on a wide page', () => {
    const markup = bodyOnly(page({ width: 1200, selectedName: 'demo' }))
    expect(markup).toContain('data-panes="split"')
    expect(markup).toContain('mcp-master')
    expect(markup).toContain('mcp-detailPane')
    expect(markup).not.toContain('返回列表')
  })

  it('offers the new-Session default switch above the server rows', () => {
    const markup = bodyOnly(page({ width: 1200, selectedName: 'demo' }))
    expect(markup).toContain('mcp-defaultRow')
    expect(markup).toContain('新会话默认启用 MCP')
    expect(markup).toContain('aria-pressed="true"')
  })

  it('shows only the list before a server is picked on a narrow page', () => {
    const markup = bodyOnly(page({ width: 390, selectedName: null, onBack: noop }))
    expect(markup).toContain('data-panes="push"')
    expect(markup).toContain('mcp-master')
    expect(markup).not.toContain('返回列表')
  })

  it('shows only the detail with a back control after a server is picked', () => {
    const markup = bodyOnly(page({ width: 390, selectedName: 'demo', onBack: noop }))
    expect(markup).toContain('data-panes="push"')
    expect(markup).toContain('返回列表')
    expect(markup).not.toContain('mcp-master')
    expect(markup).toContain('mcp-detailPane--push')
  })
})
