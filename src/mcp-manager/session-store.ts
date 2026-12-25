/**
 * 会话级 MCP 可见性的共享状态。
 *
 * 输入框的 MCP 芯片弹层与会话面板里的「本会话的 MCP」一节都按会话读同一份
 * 快照：任一处切换服务器开关或批量显示/隐藏，另一处立刻看到新结果，不需要
 * 各自重新拉取。状态以会话 id 分桶；第一个订阅者出现前不发起请求，由入口在
 * 打开或挂载时调用 `refresh`。
 *
 * @module dsh-session-map/mcp-manager/session-store
 */
import * as React from 'react'
import { errorText } from '../session-map/format'
import type { McpSessionState } from './model'

/** 读取与写入一个会话 MCP 可见性所需的最小运行时面。 */
export interface McpSessionRuntime {
  /** 读取一个会话的 MCP 可见性。 */
  loadSessionState(sessionId: string, signal: AbortSignal): Promise<McpSessionState>
  /** 替换一个会话隐藏的服务器集合。 */
  setSessionHidden(
    sessionId: string,
    hidden: readonly string[],
    signal: AbortSignal,
  ): Promise<McpSessionState>
}

/** 一次加载的生命周期。 */
export type Phase = 'loading' | 'ready' | 'error'

/** 一个会话当前的 MCP 可见性快照。 */
export interface SessionMcpSnapshot {
  /** 最近一次 Host 回答；首次加载完成前为 undefined。 */
  readonly state: McpSessionState | undefined
  /** 一次加载的生命周期。 */
  readonly phase: Phase
  /** 最近一次加载失败的原因。 */
  readonly error: string | undefined
  /** 正在提交的开关：服务器名，或批量操作的 `all-on` / `all-off`。 */
  readonly busy: string | undefined
  /** 最近一次开关提交失败的原因。 */
  readonly actionError: string | undefined
}

/** 尚无任何回答时的快照。 */
export const INITIAL_SESSION_SNAPSHOT: SessionMcpSnapshot = {
  state: undefined,
  phase: 'loading',
  error: undefined,
  busy: undefined,
  actionError: undefined,
}

/** 一个会话的只读状态面，交给 `useSyncExternalStore` 订阅。 */
export interface McpSessionStore {
  /** 当前快照；未请求过的会话返回同一份初始快照。 */
  getSnapshot(sessionId: string): SessionMcpSnapshot
  /** 订阅一个会话的快照变化。 */
  subscribe(sessionId: string, listener: () => void): () => void
  /** 从 Host 重新读取；会取代尚未完成的读取。 */
  refresh(sessionId: string): void
  /** 提交隐藏集合；已有提交在进行时不重复提交。 */
  setHidden(sessionId: string, hidden: readonly string[], key: string): void
}

interface Entry {
  snapshot: SessionMcpSnapshot
  readonly listeners: Set<() => void>
  controller: AbortController | undefined
  /** 每次发起读取或写入时递增；只有最新一次的结果会落入快照。 */
  sequence: number
}

/**
 * 建一个按会话分桶的共享状态。同一份 store 交给芯片与会话面板分节，
 * 两边就共用同一份状态。
 * @param runtime - Host 传输面。
 */
export function createMcpSessionStore(runtime: McpSessionRuntime): McpSessionStore {
  const entries = new Map<string, Entry>()

  const entryOf = (sessionId: string): Entry => {
    let entry = entries.get(sessionId)
    if (entry === undefined) {
      entry = { snapshot: INITIAL_SESSION_SNAPSHOT, listeners: new Set(), controller: undefined, sequence: 0 }
      entries.set(sessionId, entry)
    }
    return entry
  }

  const update = (entry: Entry, patch: Partial<SessionMcpSnapshot>): void => {
    entry.snapshot = { ...entry.snapshot, ...patch }
    for (const listener of [...entry.listeners]) listener()
  }

  return {
    getSnapshot: (sessionId) => entries.get(sessionId)?.snapshot ?? INITIAL_SESSION_SNAPSHOT,
    subscribe: (sessionId, listener) => {
      const entry = entryOf(sessionId)
      entry.listeners.add(listener)
      return () => { entry.listeners.delete(listener) }
    },
    refresh: (sessionId) => {
      const entry = entryOf(sessionId)
      // 写操作尚未落盘时跳过读取：那份回答要么早于写入，要么会把忙碌状态冲掉。
      if (entry.snapshot.busy !== undefined) {
        if (entry.snapshot.actionError !== undefined) update(entry, { actionError: undefined })
        return
      }
      entry.controller?.abort()
      const controller = new AbortController()
      const sequence = ++entry.sequence
      entry.controller = controller
      update(entry, { phase: 'loading', actionError: undefined })
      runtime.loadSessionState(sessionId, controller.signal).then(
        (next) => {
          if (sequence !== entry.sequence || controller.signal.aborted) return
          update(entry, { state: next, phase: 'ready', error: undefined })
        },
        (reason: unknown) => {
          if (sequence !== entry.sequence || controller.signal.aborted) return
          update(entry, { phase: 'error', error: errorText(reason) })
        },
      )
    },
    setHidden: (sessionId, hidden, key) => {
      const entry = entryOf(sessionId)
      if (entry.snapshot.busy !== undefined) return
      // 一个正在进行的读取会被这次写入取代，否则它的旧答案会覆盖新结果。
      entry.controller?.abort()
      entry.controller = undefined
      const sequence = ++entry.sequence
      const patch: { -readonly [K in keyof SessionMcpSnapshot]?: SessionMcpSnapshot[K] } = {
        busy: key,
        actionError: undefined,
      }
      if (entry.snapshot.phase === 'loading') patch.phase = 'ready'
      update(entry, patch)
      runtime.setSessionHidden(sessionId, hidden, new AbortController().signal).then(
        (next) => {
          if (sequence !== entry.sequence) return
          update(entry, { state: next, phase: 'ready', busy: undefined })
        },
        (reason: unknown) => {
          if (sequence !== entry.sequence) return
          update(entry, { busy: undefined, actionError: errorText(reason) })
        },
      )
    },
  }
}

/**
 * 订阅一个会话的 MCP 快照。会话 id 缺省时不订阅，返回初始快照。
 * @param store - 共享状态。
 * @param sessionId - 当前会话。
 */
export function useMcpSessionSnapshot(
  store: McpSessionStore,
  sessionId: string | undefined,
): SessionMcpSnapshot {
  const subscribe = React.useCallback(
    (listener: () => void) => sessionId === undefined ? () => {} : store.subscribe(sessionId, listener),
    [store, sessionId],
  )
  const getSnapshot = React.useCallback(
    () => sessionId === undefined ? INITIAL_SESSION_SNAPSHOT : store.getSnapshot(sessionId),
    [store, sessionId],
  )
  return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
