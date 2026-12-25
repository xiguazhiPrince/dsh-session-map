/**
 * 完成观察器与通知文案的单元测试：覆盖基线静默、运行结束通知、未读后到、
 * 正在查看不提醒、手动标未读、子代理、等待窗口过期与销毁。
 *
 * @module dsh-session-map/notifications/model.test
 */
import { describe, expect, it } from 'vitest'
import {
  createCompletionWatcher,
  enabledFromStored,
  NOTIFICATION_TITLE_MAX,
  notificationCopy,
  PENDING_UNREAD_MS,
  sessionTitle,
  type CompletionEvent,
  type SessionRowLike,
  type SessionStatusLike,
  type SessionStatusSnapshot,
} from './model'

/** 构造一条状态。 */
function status(
  running: boolean | undefined,
  unread = false,
  failed = false,
): SessionStatusLike {
  return { running, completionUnread: unread, completionFailed: failed }
}

/** 构造一份状态表快照。 */
function snapshotOf(entries: Record<string, SessionStatusLike>): SessionStatusSnapshot {
  return new Map(Object.entries(entries))
}

/** 一个可手动推进的观察器测试装置。 */
function harness(rows: Record<string, SessionRowLike | undefined> = { a: { displayTitle: '主会话' } }) {
  const events: CompletionEvent[] = []
  const timers = new Map<number, () => void>()
  const waits: number[] = []
  let nextTimer = 0
  const watcher = createCompletionWatcher({
    onComplete: event => { events.push(event) },
    rows: () => rows,
    setTimer: (callback, ms) => {
      const id = ++nextTimer
      timers.set(id, callback)
      waits.push(ms)
      return () => { timers.delete(id) }
    },
  })
  return {
    watcher,
    events,
    waits,
    pending: () => timers.size,
    runTimers: () => {
      const callbacks = [...timers.values()]
      timers.clear()
      for (const callback of callbacks) callback()
    },
  }
}

describe('createCompletionWatcher', () => {
  it('初始基线里的旧未读与旧运行状态都不触发通知', () => {
    const { watcher, events } = harness()
    watcher.update(snapshotOf({ a: status(false, true, true) }))
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    expect(events).toEqual([])
  })

  it('主会话运行结束且未读时通知一次，并带上失败标记', () => {
    const { watcher, events } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, true, true) }))
    expect(events).toEqual([{ sessionId: 'a', title: '主会话', failed: true }])
    watcher.update(snapshotOf({ a: status(false, true, true) }))
    expect(events).toHaveLength(1)
  })

  it('未读记录晚于运行结束时，在收到未读后通知', () => {
    const { watcher, events, pending, waits } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, false) }))
    expect(events).toEqual([])
    expect(waits).toEqual([PENDING_UNREAD_MS])
    expect(pending()).toBe(1)
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    expect(events).toEqual([{ sessionId: 'a', title: '主会话', failed: false }])
    expect(pending()).toBe(0)
  })

  it('未读先于运行结束到达时，等运行结束再通知', () => {
    const { watcher, events } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(true, true, false) }))
    expect(events).toEqual([])
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    expect(events).toEqual([{ sessionId: 'a', title: '主会话', failed: false }])
  })

  it('正在查看的会话完成时状态表保持已读，不提醒；超时后迟到的未读也不补弹', () => {
    const { watcher, events, pending, runTimers } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, false) }))
    expect(pending()).toBe(1)
    runTimers()
    expect(pending()).toBe(0)
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    expect(events).toEqual([])
  })

  it('空闲会话被手动标未读不会触发通知', () => {
    const { watcher, events } = harness()
    watcher.update(snapshotOf({ a: status(false, false) }))
    watcher.update(snapshotOf({ a: status(false, true, true) }))
    expect(events).toEqual([])
  })

  it('子代理不单独通知，也不会留下等待窗口', () => {
    const { watcher, events, pending } = harness({ sub: { displayTitle: '子代理', origin: 'subagent' } })
    watcher.update(snapshotOf({ sub: status(true, false) }))
    watcher.update(snapshotOf({ sub: status(false, false) }))
    expect(pending()).toBe(0)
    watcher.update(snapshotOf({ sub: status(false, true, true) }))
    expect(events).toEqual([])
  })

  it('新一轮运行开始会取消上一轮的等待窗口，但不会吞掉新完成的提醒', () => {
    const { watcher, events, pending } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, false) }))
    expect(pending()).toBe(1)
    watcher.update(snapshotOf({ a: status(true, false) }))
    expect(pending()).toBe(0)
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    expect(events).toEqual([{ sessionId: 'a', title: '主会话', failed: false }])
  })

  it('运行期间从未被观察到的会话不会因为直接出现未读而通知', () => {
    const { watcher, events } = harness({
      a: { displayTitle: '主会话' },
      b: { displayTitle: '另一个' },
    })
    watcher.update(snapshotOf({ a: status(false, false) }))
    watcher.update(snapshotOf({ a: status(false, false), b: status(false, true, true) }))
    expect(events).toEqual([])
  })

  it('会话从快照移除时清理它的等待窗口', () => {
    const { watcher, events, pending } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, false) }))
    expect(pending()).toBe(1)
    watcher.update(snapshotOf({}))
    expect(pending()).toBe(0)
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    expect(events).toEqual([])
  })

  it('销毁后取消所有等待窗口且不再响应更新', () => {
    const { watcher, events, pending } = harness()
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, false) }))
    expect(pending()).toBe(1)
    watcher.dispose()
    expect(pending()).toBe(0)
    watcher.update(snapshotOf({ a: status(false, true, false) }))
    watcher.update(snapshotOf({ a: status(true, false) }))
    watcher.update(snapshotOf({ a: status(false, true, true) }))
    expect(events).toEqual([])
  })
})

describe('notificationCopy', () => {
  it('成功与失败的标题、正文不同', () => {
    expect(notificationCopy({ title: '修复登录', failed: false })).toEqual({
      title: '任务完成 · 修复登录',
      body: '会话执行完成，点击查看。',
    })
    expect(notificationCopy({ title: '修复登录', failed: true })).toEqual({
      title: '执行出错 · 修复登录',
      body: '会话执行出错，点击查看。',
    })
  })
})

describe('sessionTitle', () => {
  it('优先 displayTitle，退回 title，再退回「会话」', () => {
    expect(sessionTitle({ displayTitle: '  修复登录  ', title: '旧标题' })).toBe('修复登录')
    expect(sessionTitle({ displayTitle: '   ', title: '备用' })).toBe('备用')
    expect(sessionTitle(undefined)).toBe('会话')
  })

  it('过长的标题截断并保留省略号', () => {
    const title = sessionTitle({ displayTitle: 'x'.repeat(NOTIFICATION_TITLE_MAX + 20) })
    expect(title.length).toBe(NOTIFICATION_TITLE_MAX)
    expect(title.endsWith('…')).toBe(true)
  })
})

describe('enabledFromStored', () => {
  it('只有显式写入的 true 才算开启', () => {
    expect(enabledFromStored('true')).toBe(true)
    expect(enabledFromStored('false')).toBe(false)
    expect(enabledFromStored(null)).toBe(false)
    expect(enabledFromStored('1')).toBe(false)
  })
})
