/**
 * 客户端安装：把预设卡片横排注册进输入框上方的 dock 插槽。
 *
 * 只在远端 `remote.agentPresets` 就绪后安装；该能力缺失的组合直接跳过，
 * 不改动原页面。名单在安装时读取一次，并在设置文档更新或连接重置时刷新；
 * 代码工作工具偏好可用时跟随它过滤 PTC 与极简模式。卡片需要的名称与说明
 * 使用内置 Agent 预设界面的 `settings.agentPreset` 词典，词典缺失时退回
 * 预设自己声明的文案。
 *
 * @module dsh-session-map/agent-presets
 */
import type { Context } from '@deepseek-ai/cordis'
import { createAgentPresetBar, type PresetBarRuntime } from './bar'
import { PRESET_BAR_CSS } from './css'
import {
  AgentPresetBarController,
  composedPreset,
  selectPreset,
  type AgentPresetsRemote,
  type SnapshotStore,
} from './store'
import { lookup, type SlotsService } from '../session-map/sidebar-right'

/** 卡片横排所在的列表插槽。 */
export const PRESET_BAR_SLOT = 'conversation.input.dock'

/** 本条目在 dock 里的稳定 id。 */
const ENTRY_ID = 'session-map-agent-presets'

/** 排在其它 dock 条目之后，紧贴输入框卡片。 */
const ENTRY_ORDER = 50

/** 设置文档更新的远端事件与预设默认值所在的命名空间。 */
const SETTINGS_EVENT = 'settings/document-updated'
const AGENT_PRESET_SETTINGS_NS = 'agent-preset-registry'

interface RemoteEventsFace {
  $on?(event: string, listener: (namespace: string) => void): () => void
}

interface ConfigFormsFace {
  readonly developerTools?: {
    readonly enabled?: SnapshotStore<boolean>
  }
}

interface EventSourceFace {
  on(event: string, listener: () => void): () => void
}

/**
 * 安装卡片横排。
 * @param ctx - 浏览器根上下文。
 */
export function installAgentPresetBar(ctx: Context): void {
  const slots = lookup<SlotsService>(ctx, 'slots')
  if (slots === undefined) return

  ctx.effect(() => {
    const element = document.createElement('style')
    element.textContent = PRESET_BAR_CSS
    document.head.appendChild(element)
    return () => { element.remove() }
  }, 'agent-presets: stylesheet')

  ctx.inject(['slots', 'remote', 'remote.agentPresets'], (scope) => {
    const scopedSlots = lookup<SlotsService>(scope, 'slots')
    const presets = lookup<AgentPresetsRemote>(scope, 'remote.agentPresets')
    if (scopedSlots === undefined || presets === undefined) return

    const remoteEvents = lookup<RemoteEventsFace>(scope, 'remote')
    const controller = new AgentPresetBarController(presets)
    const ensureRoster = (): Promise<void> => controller.ensure()
    const loadComposed = (sessionId: string): Promise<string | undefined> => composedPreset(presets, sessionId)
    const selectForSession = (sessionId: string, presetId: string) => selectPreset(presets, sessionId, presetId)
    const runtime: PresetBarRuntime = {
      store: controller.store,
      ensureRoster,
      loadComposed,
      selectPreset: selectForSession,
    }
    const AgentPresetBar = createAgentPresetBar(runtime)

    // 首次加载与外部变更刷新。触发事件不存在时仍保留首次加载。
    scope.effect(() => {
      void controller.refresh()
      const disposers: (() => void)[] = []
      const events = scope as unknown as EventSourceFace
      if (typeof events.on === 'function') {
        disposers.push(events.on('connection/reset', () => { void controller.refresh() }))
      }
      if (remoteEvents !== undefined && typeof remoteEvents.$on === 'function') {
        try {
          disposers.push(remoteEvents.$on(SETTINGS_EVENT, (namespace) => {
            if (namespace === AGENT_PRESET_SETTINGS_NS) void controller.refresh()
          }))
        } catch {
          // 事件通道不可用时仅保留首读与连接重置刷新。
        }
      }
      return () => {
        for (const dispose of disposers) dispose()
      }
    }, 'agent-presets: roster refresh')

    // 代码工作工具是可选能力；可用时跟随它过滤内置 PTC 与极简模式。
    scope.inject(['configForms'], (configScope) => {
      const forms = lookup<ConfigFormsFace>(configScope, 'configForms')
      const enabled = forms?.developerTools?.enabled
      if (enabled === undefined) return
      configScope.effect(() => {
        controller.setDeveloperTools(enabled.getSnapshot())
        return enabled.subscribe(() => { controller.setDeveloperTools(enabled.getSnapshot()) })
      }, 'agent-presets: developer tools gate')
    })

    scope.effect(() => scopedSlots.inject(PRESET_BAR_SLOT, () => scopedSlots.register({
      name: PRESET_BAR_SLOT,
      id: ENTRY_ID,
      order: ENTRY_ORDER,
      locale: 'settings.agentPreset',
    }, AgentPresetBar)), 'agent-presets: flat preset cards')
  })
}
