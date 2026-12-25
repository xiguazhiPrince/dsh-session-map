/**
 * 设置页交互组件的服务端渲染冒烟测试：确认它从 runtime 读取初始权限与
 * 开关，并把错误与服务注入纯展示页。
 *
 * @module dsh-session-map/notifications/settings.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createNotificationsSettings, type NotificationsSettingsRuntime } from './settings'
import type { PermissionState } from './view'

/** 一个只提供固定初始状态的假 runtime。 */
function runtimeOf(initial: {
  permission: PermissionState
  enabled?: boolean
  testError?: string
}): NotificationsSettingsRuntime {
  return {
    permission: () => initial.permission,
    requestPermission: async () => initial.permission,
    readEnabled: () => initial.enabled ?? false,
    writeEnabled: () => {},
    test: () => {
      if (initial.testError !== undefined) throw new Error(initial.testError)
    },
  }
}

/** 渲染设置页组件。 */
function render(runtime: NotificationsSettingsRuntime): string {
  const Component = createNotificationsSettings(runtime)
  return renderToStaticMarkup(React.createElement(Component))
}

describe('createNotificationsSettings', () => {
  it('初始渲染读取 runtime 的权限与开关', () => {
    const granted = render(runtimeOf({ permission: 'granted', enabled: true }))
    expect(granted).toContain('通知')
    expect(granted).toContain('已允许通知')
    expect(granted).toContain('checked=""')

    const denied = render(runtimeOf({ permission: 'denied' }))
    expect(denied).toContain('站点设置')
    expect(denied).not.toContain('checked=""')
  })

  it('不支持的浏览器如实显示', () => {
    const markup = render(runtimeOf({ permission: 'unsupported' }))
    expect(markup).toContain('当前环境不支持浏览器通知')
  })
})
