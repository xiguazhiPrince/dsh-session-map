/**
 * 浏览器通知适配层与安装入口的测试：权限汇总与请求、偏好存储、通知创建与
 * 点击回跳，以及用假上下文跑通「设置页注册 + 状态表监听」的接线。
 *
 * @module dsh-session-map/notifications/index.test
 */
import type { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  installNotifications,
  permissionOf,
  readNotificationEnabled,
  requestPermissionOf,
  showCompletionNotification,
  showTestNotification,
  writeNotificationEnabled,
  type NotificationCtorLike,
  type NotificationInstanceLike,
  type SessionStatusTableLike,
  type StorageLike,
} from './index'
import {
  NOTIFICATIONS_ENABLED_KEY,
  type SessionStatusLike,
  type SessionStatusSnapshot,
} from './model'

/** 可配置的假 Notification 构造函数。 */
class FakeNotification implements NotificationInstanceLike {
  static permission: NotificationPermission = 'default'
  static nextPermission: NotificationPermission = 'granted'
  static requestCount = 0
  static rejectRequest = false
  static throwOnConstruct = false
  static created: FakeNotification[] = []

  static reset(permission: NotificationPermission = 'default'): void {
    FakeNotification.permission = permission
    FakeNotification.nextPermission = 'granted'
    FakeNotification.requestCount = 0
    FakeNotification.rejectRequest = false
    FakeNotification.throwOnConstruct = false
    FakeNotification.created = []
  }

  static requestPermission(): Promise<NotificationPermission> {
    FakeNotification.requestCount += 1
    if (FakeNotification.rejectRequest) return Promise.reject(new Error('权限请求被中止'))
    FakeNotification.permission = FakeNotification.nextPermission
    return Promise.resolve(FakeNotification.nextPermission)
  }

  readonly title: string
  readonly options: NotificationOptions | undefined
  onclick: ((event: Event) => unknown) | null = null
  closed = false

  constructor(title: string, options?: NotificationOptions) {
    if (FakeNotification.throwOnConstruct) throw new Error('构造失败')
    this.title = title
    this.options = options
    FakeNotification.created.push(this)
  }

  close(): void {
    this.closed = true
  }
}

const fakeCtor = FakeNotification as unknown as NotificationCtorLike

/** 只带指定权限的假构造函数，不需要真正构造实例。 */
function ctorWith(permission: NotificationPermission): NotificationCtorLike {
  return class {
    static readonly permission = permission
    static requestPermission(): Promise<NotificationPermission> { return Promise.resolve(permission) }
  } as unknown as NotificationCtorLike
}

/** 一个内存偏好存储。 */
function memoryStorage(initial: Record<string, string> = {}): StorageLike & { values: Map<string, string> } {
  const values = new Map(Object.entries(initial))
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
  }
}

/** 一个同步执行 effect、立即调用 inject 回调的假上下文。 */
function fakeContext(services: Record<string, unknown>): { ctx: Context; disposeAll: () => void } {
  const disposers: (() => void)[] = []
  const ctx = {
    get: (name: string) => services[name],
    effect: (callback: () => unknown) => {
      const dispose = callback()
      if (typeof dispose === 'function') disposers.push(dispose as () => void)
      return dispose
    },
    inject: (_deps: string[], callback: (scope: Context) => void) => {
      callback(ctx as unknown as Context)
    },
  } as unknown as Context
  return {
    ctx,
    disposeAll: () => {
      for (const dispose of disposers.reverse()) dispose()
    },
  }
}

afterEach(() => {
  FakeNotification.reset()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('permission helpers', () => {
  it('没有 Notification 时报告 unsupported', () => {
    expect(permissionOf(undefined)).toBe('unsupported')
    expect(permissionOf(ctorWith('granted'))).toBe('granted')
    expect(permissionOf(ctorWith('denied'))).toBe('denied')
    expect(permissionOf(ctorWith('default'))).toBe('default')
  })

  it('仅在尚未决定时请求权限，并返回结果', async () => {
    FakeNotification.reset('default')
    FakeNotification.nextPermission = 'granted'
    await expect(requestPermissionOf(fakeCtor)).resolves.toBe('granted')
    expect(FakeNotification.requestCount).toBe(1)

    FakeNotification.reset('granted')
    await expect(requestPermissionOf(fakeCtor)).resolves.toBe('granted')
    expect(FakeNotification.requestCount).toBe(0)

    FakeNotification.reset('denied')
    await expect(requestPermissionOf(fakeCtor)).resolves.toBe('denied')
    expect(FakeNotification.requestCount).toBe(0)

    await expect(requestPermissionOf(undefined)).resolves.toBe('unsupported')
  })

  it('请求权限被浏览器拒绝时把错误交给调用方显示', async () => {
    FakeNotification.reset('default')
    FakeNotification.rejectRequest = true
    await expect(requestPermissionOf(fakeCtor)).rejects.toThrow('权限请求被中止')
  })
})

describe('preference storage', () => {
  it('默认关闭，写入后可读回', () => {
    const storage = memoryStorage()
    expect(readNotificationEnabled(storage)).toBe(false)
    writeNotificationEnabled(true, storage)
    expect(storage.values.get(NOTIFICATIONS_ENABLED_KEY)).toBe('true')
    expect(readNotificationEnabled(storage)).toBe(true)
    writeNotificationEnabled(false, storage)
    expect(storage.values.get(NOTIFICATIONS_ENABLED_KEY)).toBe('false')
    expect(readNotificationEnabled(storage)).toBe(false)
  })

  it('存储被禁用时读取退回关闭、写入不抛错', () => {
    const broken: StorageLike = {
      getItem: () => { throw new Error('denied') },
      setItem: () => { throw new Error('denied') },
    }
    expect(readNotificationEnabled(broken)).toBe(false)
    expect(() => { writeNotificationEnabled(true, broken) }).not.toThrow()
    expect(readNotificationEnabled(undefined)).toBe(false)
  })
})

describe('showCompletionNotification', () => {
  const event = { sessionId: 's1', title: '修复登录', failed: false }

  it('开关关闭或权限未允许时不创建通知', () => {
    const disabled = memoryStorage()
    FakeNotification.reset('granted')
    expect(showCompletionNotification(event, { openSession: () => {}, storage: disabled, ctor: fakeCtor })).toBe(false)

    const enabled = memoryStorage({ [NOTIFICATIONS_ENABLED_KEY]: 'true' })
    FakeNotification.reset('default')
    expect(showCompletionNotification(event, { openSession: () => {}, storage: enabled, ctor: fakeCtor })).toBe(false)
    expect(FakeNotification.created).toHaveLength(0)
  })

  it('开启且已授权时创建通知，点击后聚焦窗口、打开会话并关闭通知', () => {
    const storage = memoryStorage({ [NOTIFICATIONS_ENABLED_KEY]: 'true' })
    FakeNotification.reset('granted')
    const openSession = vi.fn()
    const focusWindow = vi.fn()
    expect(showCompletionNotification(event, {
      openSession,
      storage,
      ctor: fakeCtor,
      focusWindow,
    })).toBe(true)
    const notification = FakeNotification.created[0]
    expect(notification).toBeDefined()
    expect(notification?.title).toBe('任务完成 · 修复登录')
    expect(notification?.options).toEqual({
      body: '会话执行完成，点击查看。',
      tag: 'dsh-session-complete-s1',
    })
    notification?.onclick?.({} as Event)
    expect(focusWindow).toHaveBeenCalledTimes(1)
    expect(openSession).toHaveBeenCalledWith('s1')
    expect(notification?.closed).toBe(true)
  })

  it('失败的完成使用出错文案', () => {
    const storage = memoryStorage({ [NOTIFICATIONS_ENABLED_KEY]: 'true' })
    FakeNotification.reset('granted')
    expect(showCompletionNotification({ ...event, failed: true }, {
      openSession: () => {},
      storage,
      ctor: fakeCtor,
    })).toBe(true)
    expect(FakeNotification.created[0]?.title).toBe('执行出错 · 修复登录')
    expect(FakeNotification.created[0]?.options?.body).toBe('会话执行出错，点击查看。')
  })

  it('构造函数抛错时不抛出到调用方，并留下告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const storage = memoryStorage({ [NOTIFICATIONS_ENABLED_KEY]: 'true' })
    FakeNotification.reset('granted')
    FakeNotification.throwOnConstruct = true
    expect(showCompletionNotification(event, { openSession: () => {}, storage, ctor: fakeCtor })).toBe(false)
    expect(warn).toHaveBeenCalled()
  })
})

describe('showTestNotification', () => {
  it('不支持或未授权时给出可读的失败原因', () => {
    expect(() => { showTestNotification(undefined) }).toThrow('当前环境不支持浏览器通知')
    FakeNotification.reset('default')
    expect(() => { showTestNotification(fakeCtor) }).toThrow('浏览器尚未允许通知')
  })

  it('已授权时创建测试通知，点击后关闭并聚焦', () => {
    FakeNotification.reset('granted')
    const focus = vi.fn()
    showTestNotification(fakeCtor, focus)
    const notification = FakeNotification.created[0]
    expect(notification?.title).toBe('DSH 通知测试')
    expect(notification?.options?.tag).toBe('dsh-session-map-notification-test')
    notification?.onclick?.({} as Event)
    expect(focus).toHaveBeenCalledTimes(1)
    expect(notification?.closed).toBe(true)
  })
})

describe('installNotifications', () => {
  it('注册通知设置页，并在主会话运行结束且未读时弹通知，点击切回会话', () => {
    const storage = memoryStorage({ [NOTIFICATIONS_ENABLED_KEY]: 'true' })
    vi.stubGlobal('Notification', FakeNotification)
    vi.stubGlobal('localStorage', storage)
    FakeNotification.reset('granted')

    let rows: Record<string, { displayTitle?: string; origin?: string } | undefined> = {
      s1: { displayTitle: '修复登录' },
    }
    const sessions = { list: { getSnapshot: () => ({ byId: rows }) } }
    const opened: string[] = []
    const uiWorkspace = { openSession: (id: string) => { opened.push(id) } }
    let snapshot: SessionStatusSnapshot = new Map()
    const listeners = new Set<() => void>()
    const statusTable: SessionStatusTableLike = {
      getSnapshot: () => snapshot,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
    }
    const setStatus = (id: string, status: SessionStatusLike): void => {
      snapshot = new Map([[id, status]])
      for (const listener of [...listeners]) listener()
    }
    const registrations: { options: unknown; component: unknown }[] = []
    const slots = {
      inject: (_key: string, callback: () => () => void) => callback(),
      register: (options: unknown, component: unknown) => {
        registrations.push({ options, component })
        return () => {}
      },
    }
    const { ctx, disposeAll } = fakeContext({
      slots,
      sessions,
      uiWorkspace,
      'uiSession.sessionStatus': statusTable,
    })

    installNotifications(ctx)
    expect(registrations[0]?.options).toEqual({
      name: 'settings.section',
      id: 'notifications',
      order: 50,
      label: '通知',
    })
    expect(typeof registrations[0]?.component).toBe('function')

    setStatus('s1', { running: true, completionUnread: false, completionFailed: false })
    setStatus('s1', { running: false, completionUnread: true, completionFailed: false })
    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0]?.title).toBe('任务完成 · 修复登录')
    FakeNotification.created[0]?.onclick?.({} as Event)
    expect(opened).toEqual(['s1'])

    // 移除子会话不会触发：子代理完成不应弹通知。
    rows = { s1: { displayTitle: '修复登录' }, sub: { displayTitle: '子代理', origin: 'subagent' } }
    FakeNotification.created = []
    setStatus('sub', { running: true, completionUnread: false, completionFailed: false })
    setStatus('sub', { running: false, completionUnread: true, completionFailed: false })
    expect(FakeNotification.created).toHaveLength(0)

    disposeAll()
    expect(listeners.size).toBe(0)
  })

  it('设置页在没有会话状态服务的组合里仍然注册', () => {
    const storage = memoryStorage()
    vi.stubGlobal('localStorage', storage)
    const registrations: unknown[] = []
    const slots = {
      inject: (_key: string, callback: () => () => void) => callback(),
      register: (options: unknown) => {
        registrations.push(options)
        return () => {}
      },
    }
    const { ctx } = fakeContext({ slots })
    installNotifications(ctx)
    expect(registrations).toEqual([
      { name: 'settings.section', id: 'notifications', order: 50, label: '通知' },
    ])
  })
})
