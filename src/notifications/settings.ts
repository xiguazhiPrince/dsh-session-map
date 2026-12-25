/**
 * Settings → 通知 的交互组件：连接浏览器权限与偏好存储，维护请求中的状态
 * 并展示失败原因。纯展示在 `./view`。
 *
 * @module dsh-session-map/notifications/settings
 */
import * as React from 'react'
import { errorText } from '../session-map/format'
import { NotificationsPage, type PermissionState } from './view'

/** 设置页需要的浏览器能力。 */
export interface NotificationsSettingsRuntime {
  /** 当前通知权限；没有 Notification API 时为 `unsupported`。 */
  permission(): PermissionState
  /** 向浏览器请求一次通知权限。 */
  requestPermission(): Promise<PermissionState>
  /** 读取本浏览器是否开启了完成通知。 */
  readEnabled(): boolean
  /** 写入本浏览器的完成通知开关。 */
  writeEnabled(enabled: boolean): void
  /** 发一条测试通知。 */
  test(): void
}

/**
 * 构建设置页组件。
 * @param runtime - 浏览器能力。
 * @returns 可注册进 `settings.section` 的组件。
 */
export function createNotificationsSettings(
  runtime: NotificationsSettingsRuntime,
): () => React.ReactElement {
  return function NotificationsSettings(): React.ReactElement {
    const [permission, setPermission] = React.useState<PermissionState>(() => runtime.permission())
    const [enabled, setEnabled] = React.useState(() => runtime.readEnabled())
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState<string | null>(null)
    const alive = React.useRef(true)

    React.useEffect(() => {
      alive.current = true
      // 用户可能在地址栏的站点设置里改了权限，回到页面时同步一次。
      const refresh = (): void => { setPermission(runtime.permission()) }
      window.addEventListener('focus', refresh)
      document.addEventListener('visibilitychange', refresh)
      return () => {
        alive.current = false
        window.removeEventListener('focus', refresh)
        document.removeEventListener('visibilitychange', refresh)
      }
    }, [runtime])

    const toggle = React.useCallback(async (next: boolean): Promise<void> => {
      setError(null)
      if (!next) {
        runtime.writeEnabled(false)
        setEnabled(false)
        return
      }
      const current = runtime.permission()
      setPermission(current)
      if (current === 'unsupported') {
        setError('当前环境不支持浏览器通知。')
        return
      }
      if (current === 'denied') {
        setError('浏览器已拒绝通知权限，请在地址栏左侧的站点设置中允许通知，然后刷新页面。')
        return
      }
      let granted: PermissionState = current
      if (current === 'default') {
        setBusy(true)
        try {
          granted = await runtime.requestPermission()
        } catch (cause: unknown) {
          if (!alive.current) return
          setPermission(runtime.permission())
          setBusy(false)
          setError(`请求通知权限失败：${errorText(cause)}`)
          return
        }
        if (!alive.current) return
        setPermission(granted)
        setBusy(false)
      }
      if (granted !== 'granted') {
        setError(granted === 'denied'
          ? '浏览器已拒绝通知权限，请在地址栏左侧的站点设置中允许通知。'
          : '还没有获得通知权限；需要允许通知才能开启。')
        return
      }
      runtime.writeEnabled(true)
      setEnabled(true)
    }, [runtime])

    const sendTest = React.useCallback((): void => {
      setError(null)
      try {
        runtime.test()
      } catch (cause: unknown) {
        setError(errorText(cause))
      }
    }, [runtime])

    return React.createElement(NotificationsPage, {
      permission,
      enabled,
      busy,
      error,
      onToggle: (next: boolean) => { void toggle(next) },
      onTest: sendTest,
    })
  }
}
