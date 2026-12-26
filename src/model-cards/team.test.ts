/**
 * 常驻团队协作按钮的测试：默认直接显示开关按钮、关闭确认与文案。
 *
 * @module dsh-session-map/model-cards/team.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  needsTeamDisableConfirmation,
  TeamControl,
  TeamDisableDialog,
  type TeamControlProps,
} from './team'

/** 构造一个可渲染的团队控制。 */
function control(overrides: Partial<TeamControlProps & { teamEnabled: boolean }> = {}) {
  const { teamEnabled = false, ...rest } = overrides
  const props: TeamControlProps = {
    sessionId: 'session-1',
    useProjection: <T,>(key: string): T | undefined => (
      key === 'agentTeam'
        ? { enabled: teamEnabled }
        : key === 'modelSelection' ? { lastUsed: null } : undefined
    ) as T | undefined,
    useSession: selector => selector({ subagent: null }),
    useSessions: selector => selector({ byId: { 'session-1': { blank: true, origin: undefined } } }),
    setTeamEnabled: async () => null,
    ...rest,
  }
  return props
}

describe('常驻团队协作按钮', () => {
  it('团队关闭时直接显示关闭与开启两个按钮，默认按下关闭', () => {
    const markup = renderToStaticMarkup(React.createElement(TeamControl, control()))
    expect(markup).toContain('data-dsm-team-control')
    expect(markup).toContain('智能体团队协作')
    expect(markup).toContain('data-dsm-team-option="off"')
    expect(markup).toContain('data-dsm-team-option="on"')
    expect(markup).toMatch(/data-selected="true"[^>]*>关闭|aria-pressed="true"[^>]*data-dsm-team-option="off"/)
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).not.toContain('<dialog')
  })

  it('团队已经开启时默认按下开启', () => {
    const markup = renderToStaticMarkup(React.createElement(TeamControl, control({ teamEnabled: true })))
    expect(markup).toMatch(/aria-pressed="true"[^>]*data-dsm-team-option="on"/)
    expect(markup).toMatch(/aria-pressed="false"[^>]*data-dsm-team-option="off"/)
  })

  it('子代理不显示根会话的团队按钮', () => {
    const markup = renderToStaticMarkup(React.createElement(TeamControl, control({
      useSession: selector => selector({ subagent: { mode: 'continuable' } }),
    })))
    expect(markup).toBe('')
  })

  it('当前开启、目标关闭且已经记录模型请求时才要求确认', () => {
    expect(needsTeamDisableConfirmation(true, false, { provider: 'p', model: 'm' })).toBe(true)
    expect(needsTeamDisableConfirmation(true, false, null)).toBe(false)
    expect(needsTeamDisableConfirmation(true, false, undefined)).toBe(false)
    expect(needsTeamDisableConfirmation(false, true, { provider: 'p', model: 'm' })).toBe(false)
    expect(needsTeamDisableConfirmation(true, true, { provider: 'p', model: 'm' })).toBe(false)
  })

  it('确认框使用原生 dialog、说明影响并默认聚焦取消', () => {
    const markup = renderToStaticMarkup(React.createElement(TeamDisableDialog, {
      saving: false,
      onCancel: () => undefined,
      onConfirm: () => undefined,
    }))
    expect(markup).toContain('<dialog')
    expect(markup).toContain('aria-labelledby=')
    expect(markup).toContain('aria-describedby=')
    expect(markup).toContain('确认关闭智能体团队协作？')
    expect(markup).toContain('将停止共享任务工具和团队协调指令')
    expect(markup).toContain('可能影响缓存复用、增加后续 token 用量与开销')
    expect(markup).toContain('autofocus=""')
    expect(markup).toContain('取消')
    expect(markup).toContain('确认关闭')
    expect(markup).not.toContain('role="alert"')
  })
})
