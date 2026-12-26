/**
 * 常驻网格下方的智能体团队协作控制。
 *
 * 开启与关闭两个按钮直接展示，不再先展开设置面板。状态仍来自会话的
 * `agentTeam` 投影，保存仍调用原来的 `remote.agentTeams.setEnabled`。
 * 已记录模型请求后关闭时会先要求确认，规则与产品内置菜单一致。
 *
 * @module dsh-session-map/model-cards/team
 */
import * as React from 'react'
import type { DockSessionStateLike } from './types'

const h = React.createElement

/** 团队协作投影里本控件读取的字段。 */
interface TeamModeLike {
  readonly enabled: boolean
}

/** 模型选择投影里判断是否已发起请求的字段。 */
interface ModelSelectionProjectionLike {
  readonly lastUsed?: unknown
}

/** 团队协作控制需要的标准钩子与保存函数。 */
export interface TeamControlProps {
  readonly sessionId: string
  readonly useProjection: <T>(key: string) => T | undefined
  readonly useSession: <T>(selector: (snapshot: { readonly subagent?: unknown }) => T) => T
  readonly useSessions: <T>(selector: (state: DockSessionStateLike) => T) => T
  readonly setTeamEnabled: (sessionId: string, enabled: boolean) => Promise<string | null>
}

/** 读取异常的文字内容。 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * 关闭团队协作是否需要先确认。
 * @param currentEnabled - 当前保存的团队开关。
 * @param nextEnabled - 用户这次选择的开关。
 * @param lastUsed - 会话模型选择投影里的最近一次请求选择。
 * @returns 只有当前开启、目标关闭且已记录模型请求时为真。
 */
export function needsTeamDisableConfirmation(
  currentEnabled: boolean,
  nextEnabled: boolean,
  lastUsed: unknown,
): boolean {
  return currentEnabled && !nextEnabled && lastUsed !== null && lastUsed !== undefined
}

/**
 * 渲染常驻的团队协作按钮行与关闭确认。
 * @param props - 会话、投影钩子与保存函数。
 * @returns 团队协作控制；投影不可用或位于子代理时为空。
 */
export function TeamControl({
  sessionId, useProjection, useSession, useSessions, setTeamEnabled,
}: TeamControlProps): React.ReactElement | null {
  const teamMode = useProjection<TeamModeLike>('agentTeam')
  const modelSelection = useProjection<ModelSelectionProjectionLike>('modelSelection')
  const addressedChild = useSession(snapshot => snapshot.subagent !== null && snapshot.subagent !== undefined)
  const listedChild = useSessions(state => state.byId[sessionId]?.origin === 'subagent')
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  if (teamMode === undefined || addressedChild || listedChild) return null

  const save = (next: boolean): void => {
    if (saving) return
    setSaving(true)
    setError(undefined)
    void setTeamEnabled(sessionId, next).then((failure) => {
      setSaving(false)
      if (failure !== null) {
        setError(failure)
        return
      }
      setConfirmOpen(false)
      setError(undefined)
    }, (reason: unknown) => {
      setSaving(false)
      setError(messageOf(reason))
    })
  }

  const choose = (next: boolean): void => {
    if (saving) return
    if (next === teamMode.enabled) {
      setError(undefined)
      return
    }
    if (needsTeamDisableConfirmation(teamMode.enabled, next, modelSelection?.lastUsed)) {
      setError(undefined)
      setConfirmOpen(true)
      return
    }
    save(next)
  }

  return h('div', {
    className: 'dsm-models__team',
    'data-dsm-team-control': '',
  },
    h('span', { className: 'dsm-models__teamLabel' }, '智能体团队协作'),
    h('div', {
      className: 'dsm-models__teamActions',
      role: 'group',
      'aria-label': '智能体团队协作',
      'aria-busy': saving ? true : undefined,
    },
      h('button', {
        type: 'button',
        className: 'dsm-models__teamButton',
        'aria-pressed': !teamMode.enabled,
        'aria-disabled': saving ? true : undefined,
        'data-selected': !teamMode.enabled ? 'true' : undefined,
        'data-dsm-team-option': 'off',
        onClick: () => { choose(false) },
      }, '关闭'),
      h('button', {
        type: 'button',
        className: 'dsm-models__teamButton',
        'aria-pressed': teamMode.enabled,
        'aria-disabled': saving ? true : undefined,
        'data-selected': teamMode.enabled ? 'true' : undefined,
        'data-dsm-team-option': 'on',
        onClick: () => { choose(true) },
      }, '开启'),
    ),
    error === undefined || confirmOpen
      ? null
      : h('p', { className: 'dsm-models__teamError', role: 'alert' },
        `无法确认智能体团队协作设置已保存，请重试：${error}`),
    confirmOpen
      ? h(TeamDisableDialog, {
        saving,
        error,
        onCancel: () => {
          if (saving) return
          setConfirmOpen(false)
          setError(undefined)
        },
        onConfirm: () => { save(false) },
      })
      : null,
  )
}

/**
 * 已记录模型请求后关闭团队协作时的原生确认对话框。
 * @param props - 保存状态、错误与确认回调。
 * @returns 原生模态对话框。
 */
export function TeamDisableDialog({
  saving, error, onCancel, onConfirm,
}: {
  readonly saving: boolean
  readonly error?: string | undefined
  readonly onCancel: () => void
  readonly onConfirm: () => void
}): React.ReactElement {
  const dialogRef = React.useRef<HTMLDialogElement | null>(null)
  const titleId = React.useId()
  const descriptionId = React.useId()
  const warningId = React.useId()
  React.useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return undefined
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])
  return h('dialog', {
    ref: dialogRef,
    className: 'dsm-models__confirm',
    'aria-labelledby': titleId,
    'aria-describedby': `${descriptionId} ${warningId}`,
    onCancel: (event: React.SyntheticEvent<HTMLDialogElement>) => {
      event.preventDefault()
      if (!saving) onCancel()
    },
  },
    h('h2', { className: 'dsm-models__confirmTitle', id: titleId }, '确认关闭智能体团队协作？'),
    h('p', { className: 'dsm-models__confirmCopy', id: descriptionId },
      '对话过程中关闭智能体团队协作，将停止共享任务工具和团队协调指令。'),
    h('p', { className: 'dsm-models__confirmCopy', id: warningId },
      '关闭后可能影响缓存复用、增加后续 token 用量与开销，并影响当前任务的协作效果。'),
    error === undefined
      ? null
      : h('p', { className: 'dsm-models__confirmError', role: 'alert' },
        `无法确认智能体团队协作设置已保存，请重试：${error}`),
    h('div', { className: 'dsm-models__confirmActions' },
      h('button', {
        type: 'button',
        className: 'dsm-models__confirmButton',
        disabled: saving,
        autoFocus: true,
        onClick: onCancel,
      }, '取消'),
      h('button', {
        type: 'button',
        className: 'dsm-models__confirmButton dsm-models__confirmButton--primary',
        disabled: saving,
        onClick: onConfirm,
      }, '确认关闭'),
    ),
  )
}
