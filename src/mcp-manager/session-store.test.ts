/**
 * 共享的会话级 MCP 状态：加载、开关、竞态与多入口共用。
 *
 * @module dsh-session-map/mcp-manager/session-store.test
 */
import { describe, expect, it } from 'vitest'
import {
  INITIAL_SESSION_SNAPSHOT,
  createMcpSessionStore,
  type McpSessionRuntime,
} from './session-store'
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
function snapshot(sessionId: string, servers: readonly McpSessionServerView[]): McpSessionState {
  return {
    sessionId,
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

/** 一次挂起的远端调用，可手动落定。 */
function deferred<T>(): {
  readonly promise: Promise<T>
  resolve(value: T): void
  reject(reason: unknown): void
} {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

/** 让已落定的 Promise 回调跑完。 */
async function tick(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

const twoServers = snapshot('s1', [
  server({ name: 'dbx', transport: 'stdio', tools: 12, visibleTools: 12 }),
  server({ name: 'grafana', transport: 'http', tools: 23, visibleTools: 23 }),
])

describe('createMcpSessionStore', () => {
  it('returns the same initial snapshot for a session nobody loaded', () => {
    const store = createMcpSessionStore({
      loadSessionState: () => new Promise(() => undefined),
      setSessionHidden: () => new Promise(() => undefined),
    })
    expect(store.getSnapshot('never-seen')).toBe(INITIAL_SESSION_SNAPSHOT)
    expect(store.getSnapshot('never-seen')).toBe(INITIAL_SESSION_SNAPSHOT)
  })

  it('loads a session and notifies its subscribers once ready', async () => {
    const runtime: McpSessionRuntime = {
      loadSessionState: async () => twoServers,
      setSessionHidden: async () => twoServers,
    }
    const store = createMcpSessionStore(runtime)
    let notified = 0
    store.subscribe('s1', () => { notified += 1 })
    store.refresh('s1')
    expect(store.getSnapshot('s1').phase).toBe('loading')
    expect(notified).toBe(1)
    await tick()
    const ready = store.getSnapshot('s1')
    expect(ready.phase).toBe('ready')
    expect(ready.state).toEqual(twoServers)
    expect(ready.error).toBeUndefined()
    expect(notified).toBe(2)
  })

  it('keeps the previous rows and records the error when a refresh fails', async () => {
    const failure = deferred<McpSessionState>()
    let call = 0
    const runtime: McpSessionRuntime = {
      loadSessionState: () => {
        call += 1
        return call === 1 ? Promise.resolve(twoServers) : failure.promise
      },
      setSessionHidden: async () => twoServers,
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('s1')
    await tick()
    store.refresh('s1')
    expect(store.getSnapshot('s1').phase).toBe('loading')
    failure.reject(new Error('HTTP 502'))
    await tick()
    const failed = store.getSnapshot('s1')
    expect(failed.phase).toBe('error')
    expect(failed.error).toBe('HTTP 502')
    expect(failed.state).toEqual(twoServers)
  })

  it('ignores a superseded load so an older answer cannot overwrite a newer one', async () => {
    const first = deferred<McpSessionState>()
    const second = deferred<McpSessionState>()
    let call = 0
    const runtime: McpSessionRuntime = {
      loadSessionState: () => {
        call += 1
        return call === 1 ? first.promise : second.promise
      },
      setSessionHidden: async () => twoServers,
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('s1')
    store.refresh('s1')
    second.resolve(twoServers)
    await tick()
    first.resolve(snapshot('s1', []))
    await tick()
    expect(store.getSnapshot('s1').state).toEqual(twoServers)
  })

  it('updates every seat subscribed to the same session after a toggle', async () => {
    const runtime: McpSessionRuntime = {
      loadSessionState: async () => twoServers,
      setSessionHidden: async (_id, hidden) => {
        const servers = twoServers.servers.map(row => ({ ...row, hidden: hidden.includes(row.name) }))
        return snapshot('s1', servers)
      },
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('s1')
    await tick()
    let chipTicks = 0
    let panelTicks = 0
    store.subscribe('s1', () => { chipTicks += 1 })
    store.subscribe('s1', () => { panelTicks += 1 })
    store.setHidden('s1', ['grafana'], 'grafana')
    expect(store.getSnapshot('s1').busy).toBe('grafana')
    await tick()
    const after = store.getSnapshot('s1')
    expect(after.busy).toBeUndefined()
    expect(after.state?.hidden).toEqual(['grafana'])
    expect(after.state?.visible).toBe(1)
    expect(chipTicks).toBe(2)
    expect(panelTicks).toBe(2)
  })

  it('skips a refresh while a toggle is still being written', async () => {
    const write = deferred<McpSessionState>()
    let loads = 0
    const runtime: McpSessionRuntime = {
      loadSessionState: async () => {
        loads += 1
        return twoServers
      },
      setSessionHidden: () => write.promise,
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('s1')
    await tick()
    store.setHidden('s1', ['grafana'], 'grafana')
    store.refresh('s1')
    expect(loads).toBe(1)
    write.resolve(twoServers)
    await tick()
    expect(store.getSnapshot('s1').busy).toBeUndefined()
  })

  it('drops an in-flight refresh answer once a toggle starts', async () => {
    const pendingLoad = deferred<McpSessionState>()
    let call = 0
    const runtime: McpSessionRuntime = {
      loadSessionState: () => {
        call += 1
        return call === 1 ? Promise.resolve(twoServers) : pendingLoad.promise
      },
      setSessionHidden: async () => snapshot('s1', twoServers.servers.map(row => ({ ...row, hidden: true }))),
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('s1')
    await tick()
    store.refresh('s1')
    store.setHidden('s1', ['dbx', 'grafana'], 'all-off')
    await tick()
    expect(store.getSnapshot('s1').state?.hidden).toEqual(['dbx', 'grafana'])
    pendingLoad.resolve(twoServers)
    await tick()
    expect(store.getSnapshot('s1').state?.hidden).toEqual(['dbx', 'grafana'])
  })

  it('keeps the rows and reports the write error when a toggle fails', async () => {
    const runtime: McpSessionRuntime = {
      loadSessionState: async () => twoServers,
      setSessionHidden: async () => { throw new Error('写入失败') },
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('s1')
    await tick()
    store.setHidden('s1', ['grafana'], 'grafana')
    await tick()
    const failed = store.getSnapshot('s1')
    expect(failed.busy).toBeUndefined()
    expect(failed.actionError).toBe('写入失败')
    expect(failed.state).toEqual(twoServers)
  })

  it('keeps sessions apart', async () => {
    const runtime: McpSessionRuntime = {
      loadSessionState: async id => snapshot(id, [server({ name: id, tools: 1, visibleTools: 1 })]),
      setSessionHidden: async () => { throw new Error('unused') },
    }
    const store = createMcpSessionStore(runtime)
    store.refresh('a')
    store.refresh('b')
    await tick()
    expect(store.getSnapshot('a').state?.servers[0]?.name).toBe('a')
    expect(store.getSnapshot('b').state?.servers[0]?.name).toBe('b')
  })
})
