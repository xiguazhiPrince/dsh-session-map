/**
 * 会话完成浏览器通知的安装入口与浏览器适配层。
 *
 * 这里不碰 Host：权限弹窗与通知展示都发生在浏览器里，所以它同时适用于
 * Web 页面和加载同一套 Web 客户端的 Desktop 应用。完成信号来自产品的
 * `uiSession.sessionStatus`（见 `./model`），只在当前浏览器偏好开启且
 * 权限已是 `granted` 时真正创建 `Notification`。点击通知会聚焦窗口并
 * 通过 `uiWorkspace.openSession` 切回对应会话。
 *
 * Settings →「通知」页与状态监听分开安装：没有会话状态表的组合仍然可以
 * 打开设置页看到说明，只是不会触发提醒。
 *
 * @module dsh-session-map/notifications
 */
import type { Context } from '@deepseek-ai/cordis'
import { errorText } from '../session-map/format'
import { lookup, type SlotsService } from '../session-map/sidebar-right'
import {
  createCompletionWatcher,
  enabledFromStored,
  NOTIFICATIONS_ENABLED_KEY,
  notificationCopy,
  type CompletionEvent,
  type SessionRowLike,
  type SessionStatusSnapshot,
} from './model'
import { createNotificationsSettings, type NotificationsSettingsRuntime } from './settings'
import type { PermissionState } from './view'

export type { PermissionState } from './view'

const SETTINGS_SLOT = 'settings.section'
const SETTINGS_ENTRY_ID = 'notifications'
const SETTINGS_ORDER = 50
const SETTINGS_LABEL = '通知'

/** 偏好存储只依赖读写的这一面，测试可不碰真实 localStorage。 */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** 产品会话状态表的最小订阅面。 */
export interface SessionStatusTableLike {
  getSnapshot(): SessionStatusSnapshot
  subscribe(listener: () => void): () => void
}

/** 会话列表服务里本功能用到的最小面。 */
export interface SessionsLike {
  readonly list: {
    getSnapshot(): { readonly byId: Readonly<Record<string, SessionRowLike | undefined>> }
  }
}

/** 打开一个会话所需的服务面。 */
export interface WorkspaceOpenLike {
  openSession(sessionId: string): void
}

/** 通知实例只用到点击与关闭；结构类型便于测试替换。 */
export interface NotificationInstanceLike {
  onclick: ((event: Event) => unknown) | null
  close(): void
}

/** 浏览器 Notification 构造函数的结构视图。 */
export interface NotificationCtorLike {
  readonly permission: NotificationPermission
  requestPermission(): Promise<NotificationPermission>
  new (title: string, options?: NotificationOptions): NotificationInstanceLike
}

/** 发送一次完成通知所需的回调与可选替换。 */
export interface CompletionNotificationDeps {
  /** 点击通知后打开对应会话。 */
  readonly openSession: (sessionId: string) => void
  /** 偏好存储；默认读取页面 localStorage。 */
  readonly storage?: StorageLike | undefined
  /** 通知构造函数；默认读取 globalThis.Notification。 */
  readonly ctor?: NotificationCtorLike | undefined
  /** 点击通知时聚焦窗口；测试可注入。 */
  readonly focusWindow?: (() => void) | undefined
}

/** 当前环境里的浏览器 Notification 构造函数。 */
function browserNotification(): NotificationCtorLike | undefined {
  const candidate = (globalThis as { Notification?: unknown }).Notification
  return typeof candidate === 'function' ? candidate as NotificationCtorLike : undefined
}

/** 当前页面的 localStorage，被禁用时返回 undefined。 */
function browserStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

/**
 * 汇总浏览器通知权限；没有 Notification API 时单独返回 `unsupported`。
 * @param ctor - 通知构造函数，默认取当前全局。
 * @returns 权限状态。
 */
export function permissionOf(
  ctor: NotificationCtorLike | undefined = browserNotification(),
): PermissionState {
  if (ctor === undefined) return 'unsupported'
  const permission = ctor.permission
  return permission === 'granted' || permission === 'denied' ? permission : 'default'
}

/**
 * 请求一次通知权限。已经授权或拒绝过时直接返回当前状态，不重复弹窗。
 * @param ctor - 通知构造函数，默认取当前全局。
 * @returns 请求后的权限状态；浏览器抛出错误时 Promise 拒绝。
 */
export function requestPermissionOf(
  ctor: NotificationCtorLike | undefined = browserNotification(),
): Promise<PermissionState> {
  if (ctor === undefined) return Promise.resolve('unsupported')
  const current = permissionOf(ctor)
  if (current !== 'default') return Promise.resolve(current)
  return Promise.resolve(ctor.requestPermission()).then((result) => {
    if (result === 'granted' || result === 'denied' || result === 'default') return result
    return permissionOf(ctor)
  })
}

/**
 * 读取本浏览器的完成通知开关，默认关闭。
 * @param storage - 偏好存储，默认 localStorage。
 * @returns 是否开启。
 */
export function readNotificationEnabled(
  storage: StorageLike | undefined = browserStorage(),
): boolean {
  if (storage === undefined) return false
  try {
    return enabledFromStored(storage.getItem(NOTIFICATIONS_ENABLED_KEY))
  } catch {
    return false
  }
}

/**
 * 保存本浏览器的完成通知开关；存储不可写时静默保持原值。
 * @param enabled - 新的开关值。
 * @param storage - 偏好存储，默认 localStorage。
 */
export function writeNotificationEnabled(
  enabled: boolean,
  storage: StorageLike | undefined = browserStorage(),
): void {
  if (storage === undefined) return
  try {
    storage.setItem(NOTIFICATIONS_ENABLED_KEY, enabled ? 'true' : 'false')
  } catch {
    // 隐私模式或站点数据被禁写时，下一次读取仍回到默认关闭。
  }
}

/**
 * 聚焦当前窗口。浏览器或 Electron 可能拒绝脚本聚焦，忽略即可。
 * @param focus - 测试注入的聚焦动作。
 */
function focusWindow(focus?: () => void): void {
  try {
    if (focus !== undefined) focus()
    else if (typeof window !== 'undefined') window.focus()
  } catch {
    // 通知点击仍会尝试切回对应会话。
  }
}

/**
 * 在开关开启且权限已允许时，为一次会话完成创建系统通知。
 * @param event - 会话完成事件。
 * @param deps - 打开会话与可替换的浏览器能力。
 * @returns 是否创建了通知；关闭、未授权或构造函数失败时为 false。
 */
export function showCompletionNotification(
  event: CompletionEvent,
  deps: CompletionNotificationDeps,
): boolean {
  if (!readNotificationEnabled(deps.storage)) return false
  const ctor = deps.ctor ?? browserNotification()
  if (ctor === undefined || ctor.permission !== 'granted') return false
  const copy = notificationCopy(event)
  try {
    const notification = new ctor(copy.title, {
      body: copy.body,
      tag: `dsh-session-complete-${event.sessionId}`,
    })
    notification.onclick = () => {
      focusWindow(deps.focusWindow)
      try {
        deps.openSession(event.sessionId)
      } finally {
        notification.close()
      }
    }
    return true
  } catch (cause) {
    console.warn('[dsh-session-map] 浏览器通知发送失败', cause)
    return false
  }
}

/**
 * 发一条测试通知（不受完成通知开关影响，但要求已授权）。
 * @param ctor - 通知构造函数，默认取当前全局。
 * @param focus - 点击时聚焦窗口的动作。
 * @throws 环境不支持、尚未授权或构造函数失败时抛出可显示的说明。
 */
export function showTestNotification(
  ctor: NotificationCtorLike | undefined = browserNotification(),
  focus?: () => void,
): void {
  if (ctor === undefined) throw new Error('当前环境不支持浏览器通知。')
  if (ctor.permission !== 'granted') throw new Error('浏览器尚未允许通知，请先打开通知开关并允许权限。')
  try {
    const notification = new ctor('DSH 通知测试', {
      body: '开启后，会话执行完成时会在这里提醒你。',
      tag: 'dsh-session-map-notification-test',
    })
    notification.onclick = () => {
      focusWindow(focus)
      notification.close()
    }
  } catch (cause) {
    throw new Error(`发送测试通知失败：${errorText(cause)}`)
  }
}

/** 设置页使用的浏览器能力实现。 */
function createSettingsRuntime(): NotificationsSettingsRuntime {
  return {
    permission: () => permissionOf(),
    requestPermission: () => requestPermissionOf(),
    readEnabled: () => readNotificationEnabled(),
    writeEnabled: (enabled) => { writeNotificationEnabled(enabled) },
    test: () => { showTestNotification() },
  }
}

/** 从宿主组合里按需找一个服务。 */
function openSessionFrom(ctx: Context, sessionId: string): void {
  const workspace = lookup<WorkspaceOpenLike>(ctx, 'uiWorkspace')
  if (workspace !== undefined && typeof workspace.openSession === 'function') {
    workspace.openSession(sessionId)
    return
  }
  const sessions = lookup<{ open?(sessionId: string): void }>(ctx, 'sessions')
  if (sessions !== undefined && typeof sessions.open === 'function') sessions.open(sessionId)
}

/**
 * 安装通知设置页与完成监听。
 * @param ctx - 浏览器根上下文。
 */
export function installNotifications(ctx: Context): void {
  const slots = lookup<SlotsService>(ctx, 'slots')
  if (slots === undefined) return

  const NotificationsSettings = createNotificationsSettings(createSettingsRuntime())
  ctx.effect(() => slots.inject(SETTINGS_SLOT, () => slots.register(
    { name: SETTINGS_SLOT, id: SETTINGS_ENTRY_ID, order: SETTINGS_ORDER, label: SETTINGS_LABEL },
    NotificationsSettings,
  )), 'notifications: settings section')

  ctx.inject(['sessions', 'uiSession', 'uiSession.sessionStatus'], (scope) => {
    const sessions = lookup<SessionsLike>(scope, 'sessions')
    const statusTable = lookup<SessionStatusTableLike>(scope, 'uiSession.sessionStatus')
    if (sessions === undefined || statusTable === undefined) return
    const watcher = createCompletionWatcher({
      rows: () => sessions.list.getSnapshot().byId,
      onComplete: (event) => {
        showCompletionNotification(event, {
          openSession: (sessionId) => { openSessionFrom(scope, sessionId) },
        })
      },
    })
    scope.effect(() => {
      const unsubscribe = statusTable.subscribe(() => { watcher.update(statusTable.getSnapshot()) })
      watcher.update(statusTable.getSnapshot())
      return () => {
        unsubscribe()
        watcher.dispose()
      }
    }, 'notifications: session completion watcher')
  })
}
