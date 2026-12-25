/**
 * Settings → 通知 的纯展示层。所有输入通过 props 传入，服务端渲染测试可以
 * 直接覆盖各个权限状态；持久化、权限请求与测试通知在 `./settings` 和 `./index`。
 *
 * @module dsh-session-map/notifications/view
 */
import * as React from 'react'
import { NOTIFICATIONS_CSS } from './css'

const h = React.createElement

/** 浏览器通知权限，外加当前环境没有 Notification API 的一档。 */
export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported'

/** 设置页组件属性。 */
export interface NotificationsPageProps {
  /** 当前权限状态。 */
  readonly permission: PermissionState
  /** 用户是否打开了完成通知开关。 */
  readonly enabled: boolean
  /** 是否正在等待浏览器返回权限结果。 */
  readonly busy: boolean
  /** 最近一次操作失败的说明。 */
  readonly error: string | null
  /** 用户切换开关。 */
  readonly onToggle: (enabled: boolean) => void
  /** 用户点击「发送测试通知」。 */
  readonly onTest: () => void
}

/**
 * 权限状态的中文说明。
 * @param permission - 当前权限状态。
 * @returns 直接显示在设置页上的句子。
 */
export function permissionText(permission: PermissionState): string {
  switch (permission) {
    case 'granted':
      return '已允许通知'
    case 'denied':
      return '已被浏览器拒绝，请在地址栏左侧的站点设置中允许通知后刷新页面'
    case 'default':
      return '尚未授权，打开开关时浏览器会询问'
    case 'unsupported':
      return '当前环境不支持浏览器通知'
  }
}

/**
 * 渲染通知设置页。
 * @param props - 权限、开关与回调。
 * @returns 页面元素。
 */
export function NotificationsPage(props: NotificationsPageProps): React.ReactElement {
  const blocked = props.permission === 'denied' || props.permission === 'unsupported'
  // 已经打开但后来被收回权限时仍允许关掉开关。
  const toggleDisabled = props.busy || (blocked && !props.enabled)
  const canTest = props.permission === 'granted'

  return h(
    'div',
    { className: 'ntf-page' },
    h('style', { key: 'style' }, NOTIFICATIONS_CSS),
    h(
      'div',
      { className: 'ntf-inner', key: 'inner' },
      h(
        'header',
        { className: 'ntf-head', key: 'head' },
        h('h1', { className: 'ntf-title', key: 'title' }, '通知'),
        h(
          'p',
          { className: 'ntf-desc', key: 'desc' },
          '会话执行完成时，用浏览器通知提醒你；桌面浏览器会以系统通知显示。',
        ),
      ),
      h(
        'section',
        { className: 'ntf-card', key: 'card' },
        h(
          'div',
          { className: 'ntf-row', key: 'row' },
          h(
            'div',
            { className: 'ntf-copy', key: 'copy' },
            h(
              'label',
              { className: 'ntf-label', htmlFor: 'dsm-notifications-toggle', key: 'label' },
              '会话执行完成时通知我',
            ),
            h(
              'p',
              { className: 'ntf-hint', key: 'hint' },
              '切到后台、最小化或查看别的会话时提醒；正在看着的会话不弹。需要保持 DSH 页面打开。',
            ),
          ),
          h('input', {
            key: 'toggle',
            id: 'dsm-notifications-toggle',
            className: 'ntf-toggle',
            type: 'checkbox',
            role: 'switch',
            'aria-checked': props.enabled,
            'aria-label': '会话执行完成时通知我',
            checked: props.enabled,
            disabled: toggleDisabled,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              props.onToggle(event.target.checked)
            },
          }),
        ),
        h(
          'div',
          { className: 'ntf-statusRow', key: 'status' },
          h(
            'span',
            { className: 'ntf-status', key: 'text', 'data-permission': props.permission },
            h('span', { className: 'ntf-dot', key: 'dot' }),
            h('span', { key: 'label' }, permissionText(props.permission)),
          ),
          props.busy ? h('span', { className: 'ntf-busy', key: 'busy' }, '正在请求权限…') : null,
          h(
            'button',
            {
              className: 'ntf-btn',
              key: 'test',
              type: 'button',
              disabled: !canTest,
              onClick: props.onTest,
            },
            '发送测试通知',
          ),
        ),
        props.error === null
          ? null
          : h('p', { className: 'ntf-error', key: 'error', role: 'alert' }, props.error),
      ),
      h(
        'p',
        { className: 'ntf-foot', key: 'foot' },
        '通知由浏览器或操作系统负责发出；关闭页面后不会再提醒，已授权的权限可随时在浏览器站点设置里收回。',
      ),
    ),
  )
}
