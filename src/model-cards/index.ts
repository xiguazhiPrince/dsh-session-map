/**
 * 把模型卡片常驻平铺在输入框上方的模式预设下面。
 *
 * 只向 `conversation.input.dock` 增加一条列表项，不改输入框原本的模型按钮、
 * 菜单或其它设置。模型目录和保存入口继续使用产品共享的
 * `ctx.modelDirectories`，所以这里的切换与原来的选择器保持同步。
 *
 * @module dsh-session-map/model-cards
 */
import type { Context } from '@deepseek-ai/cordis'
import * as React from 'react'
import { lookup, type SlotsService } from '../session-map/sidebar-right'
import { ModelCardsDock, type SessionBlankStateLike } from './dock'
import { MODEL_CARDS_CSS } from './css'
import { currentLocaleOf, resolveBadgeTextOf } from './model'
import type {
  ModelDirectoriesFace,
  ModelDirectoryLike,
  RemoteResultLike,
  ResolveBadgeText,
} from './types'

/** 常驻模型网格所在的输入框上方插槽。 */
export const MODEL_CARDS_DOCK_SLOT = 'conversation.input.dock'

/** 本条目在 dock 里的稳定 id。 */
const ENTRY_ID = 'session-map-model-cards'

/** 排在模式预设卡片（order 50）之后，紧贴输入框上方。 */
const ENTRY_ORDER = 60

/** 语言服务中本控件使用的能力。 */
interface LocaleFace {
  resolveText?(text: string | Readonly<Record<string, string>>): string
  getLocale?(): unknown
  getSnapshot?(): unknown
}

/** 会话服务中判断模型可选性的能力。 */
interface SessionsSelectionFace {
  subagentAddress?(sessionId: string): { readonly mode?: string | undefined } | undefined
}

/** 智能体团队设置的远端能力。 */
interface AgentTeamsRemoteFace {
  setEnabled(sessionId: string, enabled: boolean): Promise<RemoteResultLike<unknown>>
}

/** 注册后组件从产品运行面收到的属性。 */
interface ModelCardsDockSeatProps {
  readonly sessionId?: string | undefined
  readonly useSessions?: <T>(selector: (state: SessionBlankStateLike) => T) => T
  readonly useProjection?: (<T>(key: string) => T | undefined) | undefined
  readonly useSession?: (<T>(selector: (snapshot: { readonly subagent?: unknown }) => T) => T) | undefined
}

/** 会话是否允许选择模型：普通会话与可续写子代理允许。 */
function selectableSession(
  sessions: SessionsSelectionFace | undefined,
  sessionId: string,
): boolean {
  if (sessions === undefined || typeof sessions.subagentAddress !== 'function') return true
  try {
    const address = sessions.subagentAddress(sessionId)
    return address === undefined || address.mode === 'continuable'
  } catch {
    return true
  }
}

/**
 * 安装常驻模型卡片网格。
 * @param ctx - 浏览器根上下文。
 */
export function installModelCards(ctx: Context): void {
  const slots = lookup<SlotsService>(ctx, 'slots')
  if (slots === undefined) return

  ctx.effect(() => {
    const element = document.createElement('style')
    element.textContent = MODEL_CARDS_CSS
    document.head.appendChild(element)
    return () => { element.remove() }
  }, 'model-cards: stylesheet')

  ctx.inject(['slots', 'modelDirectories'], (scope) => {
    const scopedSlots = lookup<SlotsService>(scope, 'slots')
    const directories = lookup<ModelDirectoriesFace>(scope, 'modelDirectories')
    if (scopedSlots === undefined || directories === undefined) return
    const directoryService = directories
    const locale = lookup<LocaleFace>(scope, 'locale')
    const sessions = lookup<SessionsSelectionFace>(scope, 'sessions')
    const agentTeams = lookup<AgentTeamsRemoteFace>(scope, 'remote.agentTeams')
    const resolveText: ResolveBadgeText = text => locale?.resolveText !== undefined
      ? locale.resolveText(text)
      : resolveBadgeTextOf(text, currentLocaleOf(locale))
    const setTeamEnabled = agentTeams === undefined
      ? undefined
      : async (sessionId: string, enabled: boolean): Promise<string | null> => {
        const result = await agentTeams.setEnabled(sessionId, enabled)
        if (result.ok) return null
        return result.error.message ?? result.error.code ?? '保存失败'
      }

    function ModelCardsDockSeat(props: ModelCardsDockSeatProps): React.ReactElement | null {
      const { sessionId, useSessions, useProjection, useSession } = props
      if (sessionId === undefined || useSessions === undefined) return null
      if (!selectableSession(sessions, sessionId)) return null
      let directory: ModelDirectoryLike
      try {
        directory = directoryService.directoryFor(sessionId)
      } catch {
        // 会话作用域尚未建立或已经销毁：这一帧不显示常驻网格。
        return null
      }
      return React.createElement(ModelCardsDock, {
        sessionId,
        useSessions,
        useProjection,
        useSession,
        directory,
        resolveText,
        setTeamEnabled,
      })
    }

    scope.effect(() => scopedSlots.inject(MODEL_CARDS_DOCK_SLOT, () => scopedSlots.register({
      name: MODEL_CARDS_DOCK_SLOT,
      id: ENTRY_ID,
      order: ENTRY_ORDER,
    }, ModelCardsDockSeat)), 'model-cards: dock grid')
  })
}

export { buildModelCardsView } from './model'
export type {
  ModelDirectoryLike,
  ModelDirectorySnapshotLike,
} from './types'
