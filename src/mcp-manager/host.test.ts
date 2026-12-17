/**
 * Host tests for the MCP manager: patch I/O under a temp profile, and the
 * `/plugin-mcp-manager` route envelopes over the production trust gate.
 *
 * @module dsh-session-map/mcp-manager/host.test
 */
import type { Context } from '@deepseek-ai/cordis'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createFakeContext,
  FakeWebServer,
  invokeRoute,
} from '../git-workspace/testing/fake-host'
import { setDefaultEnabled } from './session-visibility'
import {
  classifyUnmanaged,
  buildManagerState,
  clearOAuthFlows,
  clearProbeCache,
  detectProfileDir,
  installMcpManagerHost,
  loadPatchRows,
  profileDirFromOwnPath,
  resolveOAuthFile,
  resolvePatchFile,
  resolveProfileDir,
  scanUnmanagedRows,
  withFileLock,
  writePatchRows,
} from './host'
import {
  MCP_BLOCK_BEGIN,
  MCP_BLOCK_END,
  MCP_CLIENT_PACKAGE,
  MCP_MANAGER_ROUTE,
  MCP_SECRET_MASK,
  type McpManagerState,
  type McpPatchRow,
  type McpSessionState,
} from './model'
import { policyPath, readPolicy, writePolicy } from './policy'
import { clearPendingApprovals, requestToolApproval } from './approval-broker'
import {
  allowToolForSession,
  listSessionAllows,
  resetSessionAllowsForTests,
} from './session-allows'

/** Directories created by one test, removed afterwards. */
const created: string[] = []

afterEach(async () => {
  vi.unstubAllEnvs()
  clearProbeCache()
  clearOAuthFlows()
  clearPendingApprovals()
  resetSessionAllowsForTests()
  await Promise.all(created.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

/** Create one throwaway directory under the OS temp root. */
async function makeTempDir(prefix = 'dsh-mcp-'): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  created.push(dir)
  return dir
}

/** Point the Host at a throwaway profile directory. */
async function stubProfile(): Promise<{ readonly dir: string; readonly patchFile: string }> {
  const dir = await makeTempDir()
  const profileDir = join(dir, 'profile')
  await mkdir(profileDir, { recursive: true })
  await writeFile(join(profileDir, 'cordis.patch.yml'), '[]\n', 'utf8')
  // These suites predate the opt-in default; keep MCP visible unless a test
  // says otherwise, and exercise the new default in its own cases.
  await setDefaultEnabled(profileDir, true)
  vi.stubEnv('DSH_PROFILE_DIR', profileDir)
  vi.stubEnv('DSH_HOME', join(dir, 'home'))
  return { dir, patchFile: join(profileDir, 'cordis.patch.yml') }
}

/** Install the Host routes over a fake web server. */
function installRoutes(services: Readonly<Record<string, unknown>> = {}): FakeWebServer {
  const server = new FakeWebServer()
  const ctx = createFakeContext({ webServer: server, ...services })
  installMcpManagerHost(ctx as unknown as Context)
  return server
}

/** Minimal stdio create payload. */
function stdioBody(name = 'github') {
  return {
    name,
    transport: 'stdio' as const,
    enabled: true,
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: { GITHUB_TOKEN: 'secret-token' },
  }
}

describe('patch I/O', () => {
  it('writes and reloads rows inside the marker block', async () => {
    const { patchFile } = await stubProfile()
    const row: McpPatchRow = {
      id: 'mcp-session-map-github',
      name: MCP_CLIENT_PACKAGE,
      config: {
        serverName: 'github',
        transport: 'stdio',
        command: 'npx',
        args: ['-y', 'pkg'],
      },
    }
    await writePatchRows([row])
    const raw = await readFile(patchFile, 'utf8')
    expect(raw).toContain(MCP_BLOCK_BEGIN)
    expect(raw).toContain(MCP_BLOCK_END)
    expect(raw).toContain('mcp-session-map-github')
    expect(resolvePatchFile()).toBe(patchFile)

    const loaded = await loadPatchRows()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.config.serverName).toBe('github')
  })

  it('migrates a legacy dsh-mcp-console block into our markers', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(
      patchFile,
      [
        '# >>> dsh-mcp-console:begin',
        '- insert:',
        '    - id: mcp-console-legacy',
        `      name: "${MCP_CLIENT_PACKAGE}"`,
        '      config:',
        '        serverName: legacy',
        '        transport: stdio',
        '        command: echo',
        '# <<< dsh-mcp-console:end',
        '',
      ].join('\n'),
      'utf8',
    )
    const loaded = await loadPatchRows()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.config.serverName).toBe('legacy')
    const raw = await readFile(patchFile, 'utf8')
    expect(raw).toContain(MCP_BLOCK_BEGIN)
    expect(raw).not.toContain('# >>> dsh-mcp-console:begin')
  })
})

describe('patch transactions', () => {
  it('runs one locked body at a time, in call order', async () => {
    const dir = await makeTempDir()
    const key = join(dir, 'lock-target')
    const order: string[] = []
    const wait = (ms: number): Promise<void> =>
      new Promise((done) => { setTimeout(done, ms) })

    await Promise.all([
      withFileLock(key, async () => {
        order.push('first:start')
        await wait(20)
        order.push('first:end')
      }),
      withFileLock(key, async () => {
        order.push('second:start')
        order.push('second:end')
      }),
    ])

    expect(order).toEqual(['first:start', 'first:end', 'second:start', 'second:end'])
  })
})

describe('routes', () => {
  it('answers an empty state', async () => {
    await stubProfile()
    const server = installRoutes()
    const response = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/state` })
    expect(response.status).toBe(200)
    const body = response.json as { ok: boolean; state: McpManagerState }
    expect(body.ok).toBe(true)
    expect(body.state.servers).toEqual([])
    expect(body.state.patchFile).toContain('cordis.patch.yml')
  })

  it('saves a stdio server and masks secrets in state', async () => {
    await stubProfile()
    const server = installRoutes()
    const created = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody(),
    })
    expect(created.status).toBe(200)
    const createdBody = created.json as {
      ok: boolean
      server: { name: string; env: Record<string, string>; command: string }
      state: McpManagerState
    }
    expect(createdBody.ok).toBe(true)
    expect(createdBody.server.name).toBe('github')
    expect(createdBody.server.command).toBe('npx')
    expect(createdBody.server.env.GITHUB_TOKEN).toBe('••••••••')
    expect(createdBody.state.servers).toHaveLength(1)

    const state = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/state` })
    expect(state.status).toBe(200)
    const stateBody = state.json as { ok: boolean; state: McpManagerState }
    expect(stateBody.state.servers[0]?.env.GITHUB_TOKEN).toBe('••••••••')

    // Disk still holds the real secret.
    const rows = await loadPatchRows()
    expect(rows[0]?.config.env?.GITHUB_TOKEN).toBe('secret-token')
  })

  it('keeps a masked secret when the edit form is saved back', async () => {
    await stubProfile()
    const server = installRoutes()
    await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('github'),
    })

    const saved = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: {
        id: 'mcp-session-map-github',
        name: 'github',
        transport: 'stdio',
        enabled: true,
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-github'],
        env: { GITHUB_TOKEN: MCP_SECRET_MASK },
        cwd: '/tmp/work',
      },
    })
    expect(saved.status).toBe(200)

    const rows = await loadPatchRows()
    expect(rows[0]?.config.env?.GITHUB_TOKEN).toBe('secret-token')
    expect(rows[0]?.config.cwd).toBe('/tmp/work')
  })

  it('keeps a !!js header when the edit form is saved back', async () => {
    await stubProfile()
    await writePatchRows([
      {
        id: 'mcp-session-map-docs',
        name: MCP_CLIENT_PACKAGE,
        config: {
          serverName: 'docs',
          transport: 'streamable-http',
          url: 'https://mcp.example.com/docs',
          headers: {
            Authorization: { __js: 'process.env.DOCS_TOKEN' },
            'X-Api-Key': 'real-key',
          } as unknown as Record<string, string>,
        },
      },
    ])
    const server = installRoutes()

    const saved = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: {
        id: 'mcp-session-map-docs',
        name: 'docs',
        transport: 'http',
        enabled: true,
        url: 'https://mcp.example.com/docs',
        headers: { 'X-Api-Key': MCP_SECRET_MASK, 'X-Trace': '1' },
      },
    })
    expect(saved.status).toBe(200)

    const rows = await loadPatchRows()
    expect(rows[0]?.config.headers?.Authorization).toEqual({ __js: 'process.env.DOCS_TOKEN' })
    expect(rows[0]?.config.headers?.['X-Api-Key']).toBe('real-key')
    expect(rows[0]?.config.headers?.['X-Trace']).toBe('1')
  })

  it('drops policy and OAuth records when a server is removed', async () => {
    const { dir } = await stubProfile()
    const server = installRoutes()
    await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('fs'),
    })

    const profileDir = join(dir, 'profile')
    await writePolicy(profileDir, {
      version: 1,
      servers: { fs: { fallback: 'deny', tools: { read: 'allow' } } },
    })
    const oauthFile = resolveOAuthFile()
    await mkdir(join(dir, 'home', 'storages', 'session-map'), { recursive: true })
    await writeFile(oauthFile, JSON.stringify({
      version: 1,
      servers: {
        fs: {
          clientId: 'c',
          serverUrl: 'https://example.com/mcp',
          tokenEndpoint: 'https://example.com/token',
          accessToken: 'a',
          obtainedAt: 1,
        },
      },
      clients: {
        'fs|http://127.0.0.1:33418/callback': {
          clientId: 'c',
          serverUrl: 'https://example.com/mcp',
          at: 1,
        },
      },
    }), 'utf8')

    const removed = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/remove`,
      body: { name: 'fs' },
    })
    expect(removed.status).toBe(200)
    expect((await readPolicy(profileDir)).servers.fs).toBeUndefined()
    expect(policyPath(profileDir)).toContain('mcp-tool-policy.json')
    const store = JSON.parse(await readFile(oauthFile, 'utf8')) as {
      servers: Record<string, unknown>
      clients: Record<string, unknown>
    }
    expect(store.servers.fs).toBeUndefined()
    expect(Object.keys(store.clients).some((key) => key.startsWith('fs|'))).toBe(false)
  })

  it('reports a loader failure next to a successful patch write', async () => {
    await stubProfile()
    const server = installRoutes({
      loader: {
        entries: () => [],
        resolve: () => undefined,
        create: () => { throw new Error('spawn ENOENT') },
        update: () => { throw new Error('spawn ENOENT') },
        remove: () => undefined,
      },
    })

    const created = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('broken'),
    })
    expect(created.status).toBe(200)
    const body = created.json as { ok: boolean; warning?: { code: string; message: string } }
    expect(body.ok).toBe(true)
    expect(body.warning?.code).toBe('loader-error')
    expect(body.warning?.message).toContain('ENOENT')
    expect((await loadPatchRows())[0]?.config.serverName).toBe('broken')
  })

  it('refuses to silently overwrite an existing server when creating', async () => {
    await stubProfile()
    const server = installRoutes()
    await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('github'),
    })

    const duplicate = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: { ...stdioBody('github'), command: 'other-command' },
    })
    expect(duplicate.status).toBe(409)
    expect((duplicate.json as { error: { code: string } }).error.code).toBe('conflict')
    const rows = await loadPatchRows()
    expect(rows[0]?.config.command).toBe('npx')
  })

  it('refuses a name that a hand-written row outside the block uses', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(patchFile, [
      '- insert:',
      '    - id: manual-github',
      `      name: "${MCP_CLIENT_PACKAGE}"`,
      '      config:',
      '        serverName: github',
      '        transport: stdio',
      '        command: npx',
      '',
    ].join('\n'), 'utf8')
    const server = installRoutes()

    const created = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('github'),
    })
    expect(created.status).toBe(409)
    expect((created.json as { error: { code: string } }).error.code).toBe('conflict')

    const imported = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/import`,
      body: { text: JSON.stringify({ mcpServers: { github: { command: 'npx' } } }) },
    })
    expect(imported.status).toBe(409)
  })

  it('toggles and removes a server', async () => {
    await stubProfile()
    const server = installRoutes()
    await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('fs'),
    })

    const toggled = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/toggle`,
      body: { name: 'fs', enabled: false },
    })
    expect(toggled.status).toBe(200)
    const toggledBody = toggled.json as { ok: boolean; state: McpManagerState }
    expect(toggledBody.state.servers[0]?.enabled).toBe(false)
    expect(toggledBody.state.servers[0]?.state).toBe('off')

    const removed = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/remove`,
      body: { name: 'fs' },
    })
    expect(removed.status).toBe(200)
    const removedBody = removed.json as { ok: boolean; state: McpManagerState }
    expect(removedBody.state.servers).toEqual([])
  })

  it('serves pending MCP approvals and accepts the browser answer', async () => {
    await stubProfile()
    const server = installRoutes()

    const empty = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/approvals` })
    expect(empty.status).toBe(200)
    expect((empty.json as { approvals: unknown[] }).approvals).toEqual([])

    const decision = requestToolApproval({
      sessionId: 'sess-route',
      server: 'dbx',
      tool: 'dbx_execute_query',
      toolName: 'mcp__dbx__dbx_execute_query',
      arguments: { sql: 'SELECT 1' },
    })
    const listed = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/approvals` })
    const pending = (listed.json as { approvals: Array<{ id: string; tool: string }> }).approvals
    expect(pending).toHaveLength(1)
    expect(pending[0]?.tool).toBe('dbx_execute_query')

    const answered = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/approvals/answer`,
      body: { id: pending[0]!.id, decision: 'allow' },
    })
    expect(answered.status).toBe(200)
    await expect(decision).resolves.toEqual({ kind: 'allow' })

    const stale = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/approvals/answer`,
      body: { id: pending[0]!.id, decision: 'allow' },
    })
    expect(stale.status).toBe(404)
  })

  it('rejects an unknown approval decision', async () => {
    await stubProfile()
    const server = installRoutes()
    const response = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/approvals/answer`,
      body: { id: 'anything', decision: 'maybe' },
    })
    expect(response.status).toBe(400)
  })

  it('answers a pending approval with the session decision', async () => {
    await stubProfile()
    const server = installRoutes()
    const decision = requestToolApproval({
      sessionId: 'sess-route-session',
      server: 'dbx',
      tool: 'dbx_execute_query',
      toolName: 'mcp__dbx__dbx_execute_query',
      arguments: {},
    })
    const listed = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/approvals` })
    const pending = (listed.json as { approvals: Array<{ id: string }> }).approvals
    expect(pending).toHaveLength(1)
    const answered = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/approvals/answer`,
      body: { id: pending[0]!.id, decision: 'session' },
    })
    expect(answered.status).toBe(200)
    await expect(decision).resolves.toEqual({ kind: 'session' })
  })

  it('lists and revokes session-scoped allowances per Session', async () => {
    await stubProfile()
    const server = installRoutes()
    const empty = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-allows?sessionId=session-allow`,
    })
    expect(empty.status).toBe(200)
    expect((empty.json as { allowedTools: unknown[] }).allowedTools).toEqual([])

    allowToolForSession('session-allow', 'motty-hosts', 'terminal_exec')
    allowToolForSession('session-allow', 'dbx', 'dbx_execute_query')
    allowToolForSession('session-other', 'dbx', 'dbx_execute_query')

    const listed = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-allows?sessionId=session-allow`,
    })
    expect((listed.json as { allowedTools: unknown[] }).allowedTools).toEqual([
      { server: 'dbx', tool: 'dbx_execute_query' },
      { server: 'motty-hosts', tool: 'terminal_exec' },
    ])

    const revoked = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-allows/revoke`,
      body: { sessionId: 'session-allow', server: 'dbx', tool: 'dbx_execute_query' },
    })
    expect(revoked.status).toBe(200)
    expect((revoked.json as { allowedTools: unknown[] }).allowedTools).toEqual([
      { server: 'motty-hosts', tool: 'terminal_exec' },
    ])

    // Revoking a tool that is already gone is idempotent.
    const again = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-allows/revoke`,
      body: { sessionId: 'session-allow', server: 'dbx', tool: 'dbx_execute_query' },
    })
    expect(again.status).toBe(200)
    expect((again.json as { allowedTools: unknown[] }).allowedTools).toEqual([
      { server: 'motty-hosts', tool: 'terminal_exec' },
    ])
    // Another Session keeps its own allowance.
    expect(listSessionAllows('session-other')).toEqual([
      { server: 'dbx', tool: 'dbx_execute_query' },
    ])

    expect((await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/session-allows` })).status)
      .toBe(400)
    expect((await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-allows/revoke`,
      body: { sessionId: 'session-allow', server: 'bad name', tool: 'x' },
    })).status).toBe(400)
    expect((await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-allows/revoke`,
      body: { sessionId: 'session-allow', server: 'srv' },
    })).status).toBe(400)
  })

  it('drops session allowances when a tool permission changes or a server is removed', async () => {
    await stubProfile()
    const server = installRoutes()
    allowToolForSession('session-policy', 'srv', 'tool')
    const changed = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/tools`,
      body: { name: 'srv', tool: 'tool', permission: 'allow' },
    })
    expect(changed.status).toBe(200)
    expect(listSessionAllows('session-policy')).toEqual([])

    await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/server`,
      body: stdioBody('fs'),
    })
    allowToolForSession('session-policy', 'fs', 'read')
    const removed = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/remove`,
      body: { name: 'fs' },
    })
    expect(removed.status).toBe(200)
    expect(listSessionAllows('session-policy')).toEqual([])
  })

  it('imports and exports mcpServers JSON', async () => {
    await stubProfile()
    const server = installRoutes()
    const imported = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/import`,
      body: {
        text: JSON.stringify({
          mcpServers: {
            github: { command: 'npx', args: ['-y', 'pkg'] },
            docs: { url: 'https://mcp.example.com/docs' },
          },
        }),
      },
    })
    expect(imported.status).toBe(200)
    const importedBody = imported.json as {
      ok: boolean
      imported: string[]
      state: McpManagerState
    }
    expect(importedBody.ok).toBe(true)
    expect(importedBody.imported.sort()).toEqual(['docs', 'github'])
    expect(importedBody.state.servers).toHaveLength(2)

    // Import overwrites by serverName.
    const overwritten = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/import`,
      body: {
        text: JSON.stringify({
          mcpServers: {
            github: { command: 'node', args: ['server.js'] },
          },
        }),
      },
    })
    expect(overwritten.status).toBe(200)
    const rows = await loadPatchRows()
    const github = rows.find((row) => row.config.serverName === 'github')
    expect(github?.config.command).toBe('node')

    const exported = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/export` })
    expect(exported.status).toBe(200)
    const exportedBody = exported.json as {
      ok: boolean
      result: { text: string; format: string }
    }
    expect(exportedBody.result.format).toBe('mcpServers')
    const parsed = JSON.parse(exportedBody.result.text) as {
      mcpServers: Record<string, { command?: string; url?: string }>
    }
    expect(parsed.mcpServers.github?.command).toBe('node')
    expect(parsed.mcpServers.docs?.url).toBe('https://mcp.example.com/docs')
  })

  it('refuses a non-loopback peer before any filesystem work', async () => {
    await stubProfile()
    const server = installRoutes()
    const response = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/state`,
      peer: '192.168.1.9',
    })
    expect(response.status).toBe(403)
    expect((response.json as { error: { code: string } }).error.code).toBe('not-trusted')
  })

  it('answers 405 for a wrong method and 404 for an unknown endpoint', async () => {
    await stubProfile()
    const server = installRoutes()
    const wrongMethod = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/state`,
    })
    expect(wrongMethod.status).toBe(405)
    expect((wrongMethod.json as { error: { code: string } }).error.code).toBe('bad-request')

    const unknown = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/nope`,
    })
    expect(unknown.status).toBe(404)
    expect((unknown.json as { error: { code: string } }).error.code).toBe('bad-request')
  })

  it('builds state through the exported helper without a live loader', async () => {
    await stubProfile()
    const ctx = createFakeContext({}) as unknown as Context
    await writePatchRows([
      {
        id: 'mcp-session-map-local',
        name: MCP_CLIENT_PACKAGE,
        config: {
          serverName: 'local',
          transport: 'stdio',
          command: 'echo',
        },
      },
    ])
    const state = await buildManagerState(ctx)
    expect(state.servers).toHaveLength(1)
    expect(state.servers[0]?.name).toBe('local')
    expect(state.servers[0]?.state).toBe('down')
    expect(state.servers[0]?.live).toBe(false)
  })

  it('fills toolList from tools.schemas so the detail pane can render names', async () => {
    await stubProfile()
    await writePatchRows([
      {
        id: 'mcp-session-map-motty',
        name: MCP_CLIENT_PACKAGE,
        config: {
          serverName: 'motty',
          transport: 'streamable-http',
          url: 'http://127.0.0.1:52701/mcp',
        },
      },
    ])
    const tools = {
      schemas() {
        return [
          {
            name: 'mcp__motty__list_sessions',
            description: 'List Motty sessions',
            parameters: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'mcp__motty__terminal_exec',
            description: 'Run one command',
            parameters: {
              type: 'object',
              properties: {
                command: { type: 'string' },
                session: { type: 'string' },
              },
              required: ['command'],
            },
          },
          { name: 'bash', description: 'unrelated' },
        ]
      },
    }
    const ctx = createFakeContext({ tools }) as unknown as Context
    const state = await buildManagerState(ctx)
    expect(state.servers[0]?.tools).toBe(2)
    expect(state.servers[0]?.state).toBe('online')
    expect(state.servers[0]?.toolList).toEqual([
      {
        name: 'list_sessions',
        description: 'List Motty sessions',
        parameters: { type: 'object', properties: {} },
        // A server with no policy still renders the controls, open by default.
        permission: 'allow',
      },
      {
        name: 'terminal_exec',
        description: 'Run one command',
        parameters: {
          type: 'object',
          properties: {
            command: { type: 'string' },
            session: { type: 'string' },
          },
          required: ['command'],
        },
        permission: 'allow',
      },
    ])
    expect(state.servers[0]?.policy).toEqual({
      fallback: 'allow',
      allow: 0,
      ask: 0,
      deny: 0,
      unnamed: 2,
    })
  })

  it('reads the current getAll() registry API', async () => {
    await stubProfile()
    await writePatchRows([
      {
        id: 'mcp-session-map-motty',
        name: MCP_CLIENT_PACKAGE,
        config: {
          serverName: 'motty',
          transport: 'streamable-http',
          url: 'http://127.0.0.1:52701/mcp',
        },
      },
    ])
    // dsh-tools 0.2.3 replaced definitions()/schemas() with getAll().
    const tools = {
      getAll() {
        return [
          { name: 'mcp__motty__list_sessions', description: 'List Motty sessions' },
          { name: 'mcp__motty__terminal_exec', description: 'Run one command' },
          { name: 'bash', description: 'unrelated' },
        ]
      },
    }
    const ctx = createFakeContext({ tools }) as unknown as Context
    const state = await buildManagerState(ctx)
    expect(state.servers[0]?.tools).toBe(2)
    expect(state.servers[0]?.toolList?.map((tool) => tool.name))
      .toEqual(['list_sessions', 'terminal_exec'])
  })
})

describe('profile resolution', () => {
  it('reads the profile out of an installed package path', () => {
    const own = join('C:', 'Users', 'me', '.dsh', 'profiles', 'web', 'node_modules', '@me', 'pkg')
    expect(profileDirFromOwnPath(own))
      .toBe(join('C:', 'Users', 'me', '.dsh', 'profiles', 'web'))
  })

  it('ignores a path that is not inside a profile', () => {
    expect(profileDirFromOwnPath(join('C:', 'work', 'pkg'))).toBeUndefined()
  })

  it('prefers DSH_PROFILE_DIR, then DSH_PROFILE, then detection', async () => {
    const dir = await makeTempDir()
    const home = join(dir, 'home')
    const profiles = join(home, 'profiles')
    await mkdir(join(profiles, 'web'), { recursive: true })
    await mkdir(join(profiles, 'desktop'), { recursive: true })

    expect(resolveProfileDir({ DSH_PROFILE_DIR: join('x', 'custom') }, home))
      .toBe(resolve(join('x', 'custom')))
    expect(resolveProfileDir({ DSH_PROFILE: 'web', DSH_HOME: home }, home))
      .toBe(join(resolve(home), 'profiles', 'web'))
  })

  it('detects the mounting profile when no profile variable is set', async () => {
    // Stands in for a `link:` install: the package resolves outside every
    // profile, and the profile that mounted it links to that checkout.
    const dir = await makeTempDir()
    const home = join(dir, 'home')
    const checkout = join(dir, 'checkout')
    const profileDir = join(home, 'profiles', 'web')
    await mkdir(join(profileDir, 'node_modules', '@me'), { recursive: true })
    await mkdir(checkout, { recursive: true })
    await writeFile(
      join(checkout, 'package.json'),
      JSON.stringify({ name: '@me/pkg', version: '0.0.0' }),
      'utf8',
    )
    await symlink(checkout, join(profileDir, 'node_modules', '@me', 'pkg'), 'junction')

    // resolveProfileDir runs the real chain against this checkout's own path,
    // so the injected-`own` assertion above is the meaningful one here.
    expect(detectProfileDir({ DSH_HOME: home }, home, realpathSync(checkout)))
      .toBe(resolve(profileDir))
  })

  it('falls back to the desktop profile when nothing identifies one', async () => {
    const dir = await makeTempDir()
    const home = join(dir, 'home')
    await mkdir(join(home, 'profiles'), { recursive: true })
    // No profile links this checkout, and the package is not installed in one.
    expect(resolveProfileDir({ DSH_HOME: home }, home))
      .toBe(join(resolve(home), 'profiles', 'desktop'))
  })
})

describe('reconnect', () => {
  it('re-answers state and rejects an unknown server', async () => {
    await stubProfile()
    await writePatchRows([
      {
        id: 'mcp-session-map-local',
        name: MCP_CLIENT_PACKAGE,
        config: { serverName: 'local', transport: 'stdio', command: 'echo' },
      },
    ])
    const server = installRoutes()

    const retried = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/reconnect`,
      body: { name: 'local' },
    })
    expect(retried.status).toBe(200)
    const body = retried.json as { ok: boolean; state: McpManagerState }
    expect(body.ok).toBe(true)
    expect(body.state.servers).toHaveLength(1)

    const missing = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/reconnect`,
      body: { name: 'ghost' },
    })
    expect(missing.status).toBe(404)
    expect((missing.json as { error: { code: string } }).error.code).toBe('not-found')
  })

  it('holds a failed probe in cache until a fresh read', async () => {
    await stubProfile()
    let status = 500
    const endpoint = createServer((_request, response) => {
      response.statusCode = status
      response.end('probe')
    })
    await new Promise<void>((ready) => endpoint.listen(0, '127.0.0.1', () => { ready() }))
    const port = (endpoint.address() as AddressInfo).port
    try {
      await writePatchRows([
        {
          id: 'mcp-session-map-probe',
          name: MCP_CLIENT_PACKAGE,
          config: {
            serverName: 'probe',
            transport: 'streamable-http',
            url: `http://127.0.0.1:${String(port)}/mcp`,
          },
        },
      ])
      const ctx = createFakeContext({}) as unknown as Context

      const down = await buildManagerState(ctx)
      expect(down.servers[0]?.state).toBe('down')

      // The endpoint recovers, but the cached failure still answers.
      status = 200
      const cached = await buildManagerState(ctx)
      expect(cached.servers[0]?.state).toBe('down')

      // A manual retry bypasses the cache and sees the endpoint again.
      const fresh = await buildManagerState(ctx, process.env, { fresh: true })
      expect(fresh.servers[0]?.state).toBe('idle')
      // Reachable but exposing nothing is not "starting up".
      expect(fresh.servers[0]?.message).toBe('已连上，未暴露工具')
    } finally {
      await new Promise<void>((closed) => endpoint.close(() => { closed() }))
    }
  })
})

describe('unmanaged scan and adoption', () => {
  /**
   * Realistic patch: one managed row inside our marker block, then
   * hand-written rows below it — a sole insert for xterminal and a mixed
   * insert holding yunxiao plus a foreign row that must survive.
   */
  function fixturePatch(): string {
    return [
      '# >>> dsh-session-map:mcp:begin',
      '- insert:',
      '    - id: mcp-session-map-github',
      `      name: "${MCP_CLIENT_PACKAGE}"`,
      '      config:',
      '        serverName: github',
      '        transport: stdio',
      '        command: npx',
      '# <<< dsh-session-map:mcp:end',
      '',
      '# xterminal bridge',
      '- insert:',
      '    - id: mcp-xterminal',
      `      name: "${MCP_CLIENT_PACKAGE}"`,
      '      config:',
      '        serverName: xterminal',
      '        transport: streamable-http',
      '        url: http://127.0.0.1:12335/mcp',
      '        headers:',
      '          Authorization: "Bearer folded',
      '            token-line"',
      '',
      '# mixed insert: yunxiao plus a foreign row',
      '- insert:',
      '    - id: mcp-yunxiao',
      `      name: "${MCP_CLIENT_PACKAGE}"`,
      '      config:',
      '        serverName: yunxiao',
      '        transport: streamable-http',
      '        url: http://127.0.0.1:52702/mcp',
      '    - id: other-tool',
      '      name: "@example/other"',
      '      config: {}',
      '',
    ].join('\n')
  }

  it('scans rows outside the block and skips managed ones', () => {
    const candidates = scanUnmanagedRows(fixturePatch())
    expect(candidates.map((row) => row.name)).toEqual(['xterminal', 'yunxiao'])
    for (const candidate of candidates) {
      expect(candidate.row).not.toBeNull()
      expect(candidate.end).toBeGreaterThan(candidate.start)
      expect(candidate.cutEnd).toBeGreaterThan(candidate.cutStart)
    }
  })

  it('reports a same-name conflict against the managed block', () => {
    const views = classifyUnmanaged(scanUnmanagedRows(fixturePatch()), [
      {
        id: 'mcp-session-map-yunxiao',
        name: MCP_CLIENT_PACKAGE,
        config: { serverName: 'yunxiao', transport: 'stdio', command: 'echo' },
      },
    ])
    expect(views.find((view) => view.name === 'yunxiao')?.conflict)
      .toContain('与已纳管服务器「yunxiao」同名')
    expect(views.find((view) => view.name === 'xterminal')?.conflict).toBeUndefined()
  })

  it('adopts hand-written rows into the block and keeps foreign rows', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(patchFile, fixturePatch(), 'utf8')
    const server = installRoutes()

    const adopted = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/adopt`,
      body: {},
    })
    expect(adopted.status).toBe(200)
    const adoptedBody = adopted.json as {
      ok: boolean
      result: { adopted: string[]; skipped: Array<{ name: string; reason: string }> }
      state: McpManagerState
    }
    expect(adoptedBody.ok).toBe(true)
    expect(adoptedBody.result.adopted.sort()).toEqual(['xterminal', 'yunxiao'])
    expect(adoptedBody.result.skipped).toEqual([])
    expect(adoptedBody.state.servers.map((row) => row.name).sort())
      .toEqual(['github', 'xterminal', 'yunxiao'])
    expect(adoptedBody.state.unmanaged).toEqual([])

    const raw = await readFile(patchFile, 'utf8')
    // Exactly one managed block now; the adopted ids live inside it.
    expect(raw.indexOf(MCP_BLOCK_BEGIN)).toBe(raw.lastIndexOf(MCP_BLOCK_BEGIN))
    expect(raw).toContain('mcp-xterminal')
    expect(raw).toContain('mcp-yunxiao')
    // The foreign row sharing yunxiao's insert survived the cut.
    expect(raw).toContain('@example/other')

    const rows = await loadPatchRows()
    expect(rows.map((row) => row.config.serverName).sort())
      .toEqual(['github', 'xterminal', 'yunxiao'])
    // The folded Authorization scalar folds to a single space in the value.
    const xterminal = rows.find((row) => row.config.serverName === 'xterminal')
    expect(xterminal?.config.headers?.Authorization).toBe('Bearer folded token-line')
  })

  it('skips conflicting rows, leaves them in place, and reports the reason', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(patchFile, fixturePatch(), 'utf8')
    await writePatchRows([
      {
        id: 'mcp-session-map-github',
        name: MCP_CLIENT_PACKAGE,
        config: { serverName: 'github', transport: 'stdio', command: 'npx' },
      },
      {
        id: 'mcp-session-map-yunxiao',
        name: MCP_CLIENT_PACKAGE,
        config: { serverName: 'yunxiao', transport: 'stdio', command: 'echo' },
      },
    ])
    const server = installRoutes()

    const adopted = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/adopt`,
      body: {},
    })
    expect(adopted.status).toBe(200)
    const adoptedBody = adopted.json as {
      ok: boolean
      result: { adopted: string[]; skipped: Array<{ name: string; reason: string }> }
      state: McpManagerState
    }
    expect(adoptedBody.result.adopted).toEqual(['xterminal'])
    expect(adoptedBody.result.skipped).toHaveLength(1)
    expect(adoptedBody.result.skipped[0]?.name).toBe('yunxiao')
    expect(adoptedBody.result.skipped[0]?.reason).toContain('同名')
    // The hand-written yunxiao row stayed outside the block (its id is exactly
    // mcp-yunxiao); the managed row inside the block keeps its own id.
    expect(adoptedBody.state.unmanaged).toHaveLength(1)
    expect(adoptedBody.state.unmanaged[0]?.conflict).toContain('同名')
    const raw = await readFile(patchFile, 'utf8')
    expect((raw.match(/id: mcp-yunxiao/g) ?? []).length).toBe(1)
    expect(raw).toContain('mcp-session-map-yunxiao')
  })

  it('adopts a !!js expression without corrupting it', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(
      patchFile,
      [
        '- insert:',
        '    - id: mcp-js',
        `      name: "${MCP_CLIENT_PACKAGE}"`,
        '      config:',
        '        serverName: jsrow',
        '        transport: stdio',
        '        command: !!js process.env.MCP_CMD',
        '',
      ].join('\n'),
      'utf8',
    )
    const server = installRoutes()

    const adopted = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/adopt`,
      body: {},
    })
    expect(adopted.status).toBe(200)
    const raw = await readFile(patchFile, 'utf8')
    expect(raw).toContain('!!js process.env.MCP_CMD')
    const rows = await loadPatchRows()
    expect(rows[0]?.config.command).toEqual({ __js: 'process.env.MCP_CMD' })
  })

  it('adopts only requested names and reports unknown ones', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(patchFile, fixturePatch(), 'utf8')
    const server = installRoutes()

    const adopted = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/adopt`,
      body: { names: ['xterminal', 'ghost'] },
    })
    expect(adopted.status).toBe(200)
    const adoptedBody = adopted.json as {
      ok: boolean
      result: { adopted: string[]; skipped: Array<{ name: string; reason: string }> }
    }
    expect(adoptedBody.result.adopted).toEqual(['xterminal'])
    expect(adoptedBody.result.skipped).toEqual([
      { name: 'ghost', id: '', reason: '管理块之外没有这台服务器' },
    ])
    // yunxiao was not requested, so it stays untouched and unreported.
    const raw = await readFile(patchFile, 'utf8')
    expect(raw).toContain('id: mcp-yunxiao')
    expect(await loadPatchRows()).toHaveLength(2)
  })

  it('surfaces unmanaged rows through the state route', async () => {
    const { patchFile } = await stubProfile()
    await writeFile(patchFile, fixturePatch(), 'utf8')
    const server = installRoutes()

    const state = await invokeRoute(server, { path: `${MCP_MANAGER_ROUTE}/state` })
    expect(state.status).toBe(200)
    const stateBody = state.json as { ok: boolean; state: McpManagerState }
    expect(stateBody.ok).toBe(true)
    expect(stateBody.state.unmanaged.map((row) => row.name)).toEqual(['xterminal', 'yunxiao'])
    expect(stateBody.state.unmanaged[0]?.endpoint).toBe('http://127.0.0.1:12335/mcp')
    expect(stateBody.state.unmanaged[0]?.conflict).toBeUndefined()
  })
})

describe('session visibility routes', () => {
  /** Three servers as the product's MCP manager would report them. */
  const manager = {
    list: () => [
      { name: 'dbx', configured: true, status: { state: 'connected', toolCount: 2 } },
      { name: 'grafana', configured: true, status: { state: 'connected', toolCount: 1 } },
      { name: 'linear', configured: true, status: { state: 'disabled' } },
    ],
  }

  /** The unscoped registry: every MCP tool the composition registered. */
  const tools = {
    getAll: () => [
      { name: 'mcp__dbx__sql' },
      { name: 'mcp__dbx__tables' },
      { name: 'mcp__grafana__query' },
      { name: 'read' },
    ],
  }

  it('answers one Session with the inventory and the computed visibility', async () => {
    await stubProfile()
    const server = installRoutes({ mcpManager: manager, tools })
    const result = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-state?sessionId=session-a`,
    })
    expect(result.status).toBe(200)
    const body = result.json as { ok: boolean; state: McpSessionState }
    expect(body.ok).toBe(true)
    expect(body.state.total).toBe(3)
    expect(body.state.visible).toBe(2)
    expect(body.state.tools).toEqual({ total: 3, visible: 3 })
    expect(body.state.source).toBe('computed')
    expect(body.state.servers.find(row => row.name === 'linear')).toMatchObject({
      enabled: false,
      state: 'off',
      visibleTools: 0,
    })
  })

  it('reads a live Agent registry as the exact visible set', async () => {
    await stubProfile()
    const agent = { id: 'session-live' }
    const scoped = {
      getAll: (scope?: unknown) => (scope === agent
        ? [{ name: 'mcp__dbx__sql' }]
        : [
          { name: 'mcp__dbx__sql' },
          { name: 'mcp__dbx__tables' },
          { name: 'mcp__grafana__query' },
        ]),
    }
    const server = installRoutes({
      mcpManager: manager,
      tools: scoped,
      agents: { get: (id: string) => (id === 'session-live' ? agent : undefined) },
    })
    const result = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-state?sessionId=session-live`,
    })
    const body = result.json as { ok: boolean; state: McpSessionState }
    expect(body.state.source).toBe('agent')
    expect(body.state.tools.visible).toBe(1)
    expect(body.state.servers.find(row => row.name === 'grafana')?.visibleTools).toBe(0)
  })

  it('writes one Session hidden set and answers the narrowed state', async () => {
    const { dir } = await stubProfile()
    const server = installRoutes({ mcpManager: manager, tools })
    const result = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-visibility`,
      body: { sessionId: 'session-b', hidden: ['grafana', 'grafana', 'bad name'] },
    })
    expect(result.status).toBe(200)
    const body = result.json as { ok: boolean; state: McpSessionState }
    expect(body.state.hidden).toEqual(['grafana'])
    expect(body.state.visible).toBe(1)
    expect(body.state.tools.visible).toBe(2)
    expect(body.state.servers.find(row => row.name === 'grafana')).toMatchObject({
      hidden: true,
      visibleTools: 0,
    })

    const file = JSON.parse(
      await readFile(join(dir, 'profile', 'mcp-session-visibility.json'), 'utf8'),
    ) as { sessions: Record<string, readonly string[]> }
    expect(file.sessions).toEqual({ 'session-b': ['grafana'] })
  })

  it('rejects a request without a Session id', async () => {
    await stubProfile()
    const server = installRoutes({ mcpManager: manager, tools })
    const result = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-state`,
    })
    expect(result.status).toBe(400)
  })

  it('hides every server by default in a Session that never chose a state', async () => {
    const { dir } = await stubProfile()
    await setDefaultEnabled(join(dir, 'profile'), false)
    const server = installRoutes({ mcpManager: manager, tools })
    const result = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-state?sessionId=session-new`,
    })
    const body = result.json as { ok: boolean; state: McpSessionState }
    expect(body.state.defaultEnabled).toBe(false)
    expect(body.state.defaultApplied).toBe(true)
    expect(body.state.hidden).toEqual(['dbx', 'grafana', 'linear'])
    expect(body.state.visible).toBe(0)
    expect(body.state.tools).toEqual({ total: 3, visible: 0 })
  })

  it('stops following the default once the Session shows everything', async () => {
    const { dir } = await stubProfile()
    await setDefaultEnabled(join(dir, 'profile'), false)
    const server = installRoutes({ mcpManager: manager, tools })
    const written = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-visibility`,
      body: { sessionId: 'session-show', hidden: [] },
    })
    const body = written.json as { ok: boolean; state: McpSessionState }
    expect(body.state.defaultApplied).toBe(false)
    expect(body.state.hidden).toEqual([])
    expect(body.state.visible).toBe(2)
  })

  it('persists the profile default and answers the saved value', async () => {
    const { dir } = await stubProfile()
    const server = installRoutes({ mcpManager: manager, tools })
    const result = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-default`,
      body: { enabled: false },
    })
    expect(result.status).toBe(200)
    expect(result.json).toEqual({ ok: true, defaultEnabled: false })
    const file = JSON.parse(
      await readFile(join(dir, 'profile', 'mcp-session-visibility.json'), 'utf8'),
    ) as { defaultEnabled?: boolean }
    expect(file.defaultEnabled).toBe(false)
  })

  it('rejects a non-boolean default', async () => {
    await stubProfile()
    const server = installRoutes({ mcpManager: manager, tools })
    const result = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-default`,
      body: { enabled: 'yes' },
    })
    expect(result.status).toBe(400)
  })
})

describe('session visibility edge cases', () => {
  it('falls back to computed numbers under a PTC program-entry root', async () => {
    await stubProfile()
    const agent = { id: 'session-ptc' }
    const scoped = {
      getAll: (scope?: unknown) => (scope === agent
        ? [{ name: 'run_code' }]
        : [
          { name: 'mcp__dbx__sql' },
          { name: 'mcp__grafana__query' },
          { name: 'run_code' },
        ]),
    }
    const server = installRoutes({
      mcpManager: {
        list: () => [
          { name: 'dbx', configured: true, status: { state: 'connected', toolCount: 1 } },
          { name: 'grafana', configured: true, status: { state: 'connected', toolCount: 1 } },
        ],
      },
      tools: scoped,
      agents: { get: (id: string) => (id === 'session-ptc' ? agent : undefined) },
    })
    const result = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-state?sessionId=session-ptc`,
    })
    const body = result.json as { ok: boolean; state: McpSessionState }
    // The PTC root answers with run_code only; that is not "no MCP tools".
    expect(body.state.source).toBe('computed')
    expect(body.state.tools).toEqual({ total: 2, visible: 2 })
    expect(body.state.servers.find(row => row.name === 'dbx')?.visibleTools).toBe(1)
  })

  it('assigns each tool to the longest matching server name', async () => {
    await stubProfile()
    const server = installRoutes({
      mcpManager: {
        list: () => [
          { name: 'a', configured: true, status: { state: 'connected', toolCount: 1 } },
          { name: 'a__b', configured: true, status: { state: 'connected', toolCount: 1 } },
        ],
      },
      // Both are valid server names, and mcp__a__b__y also starts with mcp__a__.
      tools: { getAll: () => [{ name: 'mcp__a__x' }, { name: 'mcp__a__b__y' }] },
    })
    const result = await invokeRoute(server, {
      path: `${MCP_MANAGER_ROUTE}/session-state?sessionId=session-nested`,
    })
    const body = result.json as { ok: boolean; state: McpSessionState }
    expect(body.state.servers.find(row => row.name === 'a')?.tools).toBe(1)
    expect(body.state.servers.find(row => row.name === 'a__b')?.tools).toBe(1)
    expect(body.state.tools.total).toBe(2)
  })

  it('skips retained records and filters removed names out of hidden', async () => {
    const { dir } = await stubProfile()
    const server = installRoutes({
      mcpManager: {
        list: () => [
          { name: 'dbx', configured: true, status: { state: 'connected', toolCount: 1 } },
          // configured:false is what the manager keeps for a removed server.
          { name: 'ghost', configured: false, status: { state: 'closed' } },
        ],
      },
      tools: { getAll: () => [{ name: 'mcp__dbx__sql' }] },
    })
    const result = await invokeRoute(server, {
      method: 'POST',
      path: `${MCP_MANAGER_ROUTE}/session-visibility`,
      body: { sessionId: 'session-stale', hidden: ['ghost', 'dbx'] },
    })
    const body = result.json as { ok: boolean; state: McpSessionState }
    expect(body.state.servers.map(row => row.name)).toEqual(['dbx'])
    // The count and the panel only name servers that exist.
    expect(body.state.hidden).toEqual(['dbx'])

    // The file keeps the unknown name, so a same-named server restored outside
    // the UI keeps the setting; removing it through the MCP page clears it.
    const file = JSON.parse(
      await readFile(join(dir, 'profile', 'mcp-session-visibility.json'), 'utf8'),
    ) as { sessions: Record<string, readonly string[]> }
    expect(file.sessions['session-stale']).toEqual(['dbx', 'ghost'])
  })
})
