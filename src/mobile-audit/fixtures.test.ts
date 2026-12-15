/**
 * 排版审计的静态页面：把几块界面按指定宽度渲染成 HTML，交给 `scripts/mobile-audit.mjs` 在无头浏览器里量。
 *
 * 只有设置了 `DSM_MOBILE_AUDIT_DIR` 时才运行；普通的 `pnpm test` 会跳过它，不会往仓库里写文件。
 *
 * @module dsh-session-map/mobile-audit/fixtures.test
 */

import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CSS as MAP_CSS } from '../session-map/css'
import {
  createMapView,
  DEFAULT_FOLD_RUNS,
  SidebarOverviewBody,
  type MapFlags,
  type SessionListState,
  type SessionMapRuntime,
  type SessionState,
  type SessionViewProps,
  type WorkspaceListState,
} from '../session-map/views'
import type { SessionSummary } from '../session-map/graph'
import { createFlag } from '../session-map/flags'
import { createGitPanel, type GitPanelProps } from '../git-workspace/window/shell'
import type { GitWindowApi } from '../git-workspace/window/runtime'
import type { BranchRef, CommitDetail, RepoSnapshot } from '../git-workspace/git-types'
import { ListPage } from '../mcp-manager/client'
import type { McpManagerState, McpServerView } from '../mcp-manager/model'

/** 审计覆盖的宽度：手机竖屏一档，平板与窄窗口各一档，桌面两档。 */
const WIDTHS = [320, 390, 430, 768, 1024, 1440] as const

/** 一个会话里的一轮用户输入。 */
function turn(index: number, prompt: string): { turn: number; seq: number; prompt: string; response: string } {
  return { turn: index, seq: index, prompt, response: '' }
}

/** 一条带完整轮廓的会话行。 */
function summary(id: string, turns: readonly unknown[], parentId?: string): SessionSummary {
  return { id, displayTitle: id, parentId, projectionValues: { turnOutline: turns } }
}

const SUMMARIES: readonly SessionSummary[] = [
  summary('root', Array.from({ length: 12 }, (_, index) => turn(index + 1, '第 ' + String(index + 1) + ' 轮要改的地方'))),
  summary('child', [turn(1, '第 1 轮要改的地方'), turn(2, '第 2 轮要改的地方')], 'root'),
]

/** 画布座位的 props。 */
function mapProps(width: number): SessionViewProps {
  const ids = SUMMARIES.map(item => item.id)
  const byId = Object.fromEntries(SUMMARIES.map(item => [item.id, item]))
  return {
    sessionId: 'root',
    width,
    useSessions: <Selected,>(select: (state: SessionListState) => Selected): Selected => select({ ids, byId }),
    useWorkspaces: <Selected,>(select: (state: WorkspaceListState) => Selected): Selected => (
      select({ items: [{ title: 'repo', path: '/repo', sessionIds: ['root', 'child'] }] })
    ),
    useSession: <Selected,>(select: (state: SessionState) => Selected): Selected => (
      select({ running: false, hasMore: false })
    ),
    useProjection: ((key: 'title' | 'sessionStats') => (
      key === 'title'
        ? '把插件的窄屏排版补齐'
        : { turns: 12, steps: 40, llmMs: 320_000, toolMs: 90_000, decodeTokens: 42_000 }
    )) as SessionViewProps['useProjection'],
  }
}

/** 画布的 flags：每份 fixture 自己一份，免得互相影响。 */
function mapFlags(): MapFlags {
  return {
    scope: createFlag('current'),
    direction: createFlag('vertical'),
    foldRuns: createFlag(DEFAULT_FOLD_RUNS),
    expandedRuns: createFlag(new Set<string>()),
    hideSubagents: createFlag(false),
  }
}

/** 画布座位。 */
function renderMap(width: number): string {
  const runtime: SessionMapRuntime = {
    sidebarRight: () => { throw new Error('audit fixture has no right column') },
    openSession: () => {},
  }
  const View = createMapView(runtime, mapFlags(), true)
  return renderToStaticMarkup(React.createElement(View, mapProps(width)))
}

/** 概览座位。 */
function renderOverview(width: number): string {
  return renderToStaticMarkup(React.createElement(SidebarOverviewBody, mapProps(width)))
}

// ---------------------------------------------------------------------------
// Git 工具窗口
// ---------------------------------------------------------------------------

const HEAD_OID = '1111111111111111111111111111111111111111'

const BRANCHES: readonly BranchRef[] = [
  {
    ref: 'refs/heads/main', name: 'main', oid: HEAD_OID, type: 'local', isHead: true,
    upstream: 'origin/main', track: { ahead: 2, behind: 1, gone: false },
    date: '2026-10-27T15:04:00+08:00', subject: 'initial',
  },
  {
    ref: 'refs/remotes/origin/main', name: 'origin/main', oid: HEAD_OID, type: 'remote', isHead: false,
    upstream: null, track: null,
    date: '2026-10-27T15:04:00+08:00', subject: 'initial',
  },
]

const SNAPSHOT: RepoSnapshot = {
  takenAt: Date.UTC(2026, 10, 29, 5, 0, 0),
  stale: false,
  truncated: false,
  version: 'v1',
  repo: { root: '/repo', gitDir: '/repo/.git', isBare: false, isWorktree: false },
  head: {
    oid: HEAD_OID,
    branch: 'main',
    detached: false,
    unborn: false,
    upstream: { ref: 'origin/main', ahead: 2, behind: 1, gone: false },
    operation: 'none',
  },
  changes: [
    { path: 'src/a.ts', xy: { index: 'M', worktree: '.' }, kind: 'ordinary', group: 'staged', status: 'M' },
    { path: 'docs/readme.md', xy: { index: '.', worktree: 'M' }, kind: 'ordinary', group: 'unstaged', status: 'M' },
  ],
  counts: { staged: 1, unstaged: 1, untracked: 0, conflicted: 0 },
  stashCount: 0,
  branches: BRANCHES,
  remotes: [{ name: 'origin', url: 'https://example.com/repo.git' }],
}

const DETAIL: CommitDetail = {
  oid: HEAD_OID,
  shortOid: '1111111',
  parents: ['parent'],
  author: { name: 'Alice', email: 'alice@example.com', date: '2026-10-27T15:04:00+08:00' },
  committer: { name: 'Alice', email: 'alice@example.com', date: '2026-10-27T15:04:00+08:00' },
  subject: '修窄屏排版',
  message: '修窄屏排版\n\n把三栏改成抽屉。',
  decorations: [],
  refs: { branches: ['main'], remoteBranches: ['origin/main'], tags: [] },
  files: [{ path: 'src/a.ts', status: 'M', additions: 3, deletions: 2, binary: false }],
  containedInBranches: ['main'],
}

const GIT_RUNTIME: GitWindowApi = {
  snapshot: async () => ({ snapshot: SNAPSHOT, commands: [] }),
  log: async () => ({ commits: [DETAIL], hasMore: false, truncated: false, commands: [] }),
  commit: async () => ({ commit: DETAIL, commands: [] }),
  diff: async () => ({ patch: '', binary: false, truncated: false, commands: [] }),
  pushPreview: async () => ({ preview: { upstream: null, commits: [], files: [], truncated: false }, commands: [] }),
  confirm: async () => ({ token: 'token', expiresAt: Date.now() + 60_000 }),
  action: async () => ({ commands: [], summary: 'ok' }),
  job: async (id: string) => ({
    id,
    kind: 'fetch',
    workspaceId: 'w1',
    status: 'done' as const,
    lines: [],
    startedAt: Date.now(),
    finishedAt: Date.now(),
  }),
  cancelJob: async (id: string) => ({
    id,
    kind: 'fetch',
    workspaceId: 'w1',
    status: 'cancelled' as const,
    lines: [],
    startedAt: Date.now(),
  }),
}

/** Git 工具窗口。 */
function renderGit(width: number): string {
  const props: GitPanelProps = {
    width,
    useWorkspaces: (<T,>(select: (state: { items: readonly unknown[] }) => T): T => select({
      items: [{ workspaceId: 'w1', title: 'repo', path: '/repo', sessionIds: ['root'] }],
    })) as GitPanelProps['useWorkspaces'],
    useSessions: (<T,>(select: (state: { current?: string }) => T): T => select({ current: 'root' })) as GitPanelProps['useSessions'],
  }
  const Panel = createGitPanel(GIT_RUNTIME)
  return renderToStaticMarkup(React.createElement(Panel, props))
}

// ---------------------------------------------------------------------------
// MCP 页
// ---------------------------------------------------------------------------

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

const MCP_STATE: McpManagerState = {
  patchFile: '/home/me/.dsh/profiles/web/cordis.patch.yml',
  profileDir: 'web',
  updatedAt: '2026-11-29T05:00:00.000Z',
  servers: [SERVER],
  unmanaged: [],
  gate: { active: true },
  defaultEnabled: true,
}

/** MCP 列表页。 */
function renderMcp(width: number): string {
  const noop = (): void => {}
  return renderToStaticMarkup(React.createElement(ListPage, {
    state: MCP_STATE,
    selectedName: 'demo',
    search: '',
    filter: 'all',
    refreshing: false,
    updatedAt: MCP_STATE.updatedAt,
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
    onBack: noop,
    permBusy: false,
    onToolPermission: noop,
    onAllToolPermission: noop,
    width,
  }))
}

/** 把一块界面的标记包进固定宽度的页面。 */
function pageHtml(width: number, body: string, extraCss = ''): string {
  return [
    '<!doctype html><html lang="zh"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<style>html,body{margin:0;padding:0;background:#1b1b1c;color:#e8e8e8;',
    "font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif}",
    '#audit{width:' + String(width) + 'px;min-height:844px;background:#1b1b1c;overflow-x:auto}',
    '</style>',
    '<style>' + extraCss + '</style>',
    '</head><body><div id="audit" data-audit-root>',
    body,
    '</div></body></html>',
  ].join('')
}

const dir = process.env.DSM_MOBILE_AUDIT_DIR

describe.skipIf(dir === undefined)('mobile audit fixtures', () => {
  it('writes one page per surface and width', () => {
    const target = dir ?? ''
    mkdirSync(target, { recursive: true })
    const surfaces: Array<{ readonly name: string; readonly css: string; readonly render: (width: number) => string }> = [
      { name: 'map', css: MAP_CSS, render: renderMap },
      { name: 'overview', css: MAP_CSS, render: renderOverview },
      { name: 'git-window', css: '', render: renderGit },
      { name: 'mcp', css: '', render: renderMcp },
    ]
    let written = 0
    for (const surface of surfaces) {
      for (const width of WIDTHS) {
        const html = pageHtml(width, surface.render(width), surface.css)
        writeFileSync(join(target, `${surface.name}@${String(width)}.html`), html, 'utf8')
        written += 1
      }
    }
    expect(written).toBe(surfaces.length * WIDTHS.length)
  })
})
