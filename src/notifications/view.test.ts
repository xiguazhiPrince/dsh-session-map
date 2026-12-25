/**
 * 通知设置页的渲染测试：每种权限状态、开关状态与错误提示都直接以静态
 * 标记验证；交互逻辑在 `settings.test` 里用假 runtime 覆盖。
 *
 * @module dsh-session-map/notifications/view.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  NotificationsPage,
  permissionText,
  type NotificationsPageProps,
  type PermissionState,
} from './view'

/** 渲染设置页并返回 HTML。 */
function render(overrides: Partial<NotificationsPageProps> = {}): string {
  return renderToStaticMarkup(React.createElement(NotificationsPage, {
    permission: 'default',
    enabled: false,
    busy: false,
    error: null,
    onToggle: () => {},
    onTest: () => {},
    ...overrides,
  }))
}

describe('permissionText', () => {
  it('四种状态都有中文说明', () => {
    expect(permissionText('granted')).toBe('已允许通知')
    expect(permissionText('denied')).toContain('站点设置')
    expect(permissionText('default')).toContain('会询问')
    expect(permissionText('unsupported')).toBe('当前环境不支持浏览器通知')
  })
})

describe('NotificationsPage', () => {
  it('未授权时可以勾选开关，测试按钮禁用', () => {
    const markup = render({ permission: 'default' })
    expect(markup).toContain('会话执行完成时通知我')
    expect(markup).toContain('发送测试通知')
    expect(markup).toContain('尚未授权')
    expect(markup).not.toContain('role="alert"')
    expect(markup).toContain('<input')
    expect(markup).not.toMatch(/<input[^>]*disabled=""/)
    expect(markup).toMatch(/<button[^>]*disabled=""/)
  })

  it('已授权且已开启时开关勾选、测试按钮可用', () => {
    const markup = render({ permission: 'granted', enabled: true })
    expect(markup).toContain('已允许通知')
    expect(markup).toContain('checked=""')
    expect(markup).toMatch(/<button[^>]*type="button"[^>]*>发送测试通知<\/button>/)
    expect(markup).not.toContain('disabled=""')
  })

  it('被浏览器拒绝且未开启时开关与测试按钮都禁用，并提示去站点设置', () => {
    const markup = render({ permission: 'denied', enabled: false })
    expect(markup).toContain('站点设置')
    expect(markup).toMatch(/<input[^>]*disabled=""/)
    expect(markup).toMatch(/<button[^>]*disabled=""/)
  })

  it('已开启但后来被收回权限时仍允许关掉开关', () => {
    const markup = render({ permission: 'denied', enabled: true })
    expect(markup).toMatch(/<input[^>]*checked=""/)
    expect(markup).not.toMatch(/<input[^>]*disabled=""/)
  })

  it('请求权限中禁用开关并显示进度文字', () => {
    const markup = render({ permission: 'default', busy: true })
    expect(markup).toContain('正在请求权限…')
    expect(markup).toMatch(/<input[^>]*disabled=""/)
  })

  it('不支持的浏览器显示说明并禁用开关', () => {
    const markup = render({ permission: 'unsupported' })
    expect(markup).toContain('当前环境不支持浏览器通知')
    expect(markup).toMatch(/<input[^>]*disabled=""/)
  })

  it('错误信息以 alert 展示', () => {
    const markup = render({ error: '还没有获得通知权限；需要允许通知才能开启。' })
    expect(markup).toContain('role="alert"')
    expect(markup).toContain('还没有获得通知权限')
  })

  it('渲染每个权限状态的属性标记', () => {
    for (const permission of ['granted', 'denied', 'default', 'unsupported'] as PermissionState[]) {
      expect(render({ permission })).toContain(`data-permission="${permission}"`)
    }
  })
})
