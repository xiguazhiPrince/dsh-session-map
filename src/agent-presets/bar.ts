/**
 * 输入框上方的预设卡片横排。
 *
 * 新会话首页（空白会话）在输入框上方展示全部可选模式，每张卡片带名称
 * 与一句说明，点一下就切到对应预设。它只读当前会话的 preset 投影，
 * 投影尚未记录时读取会话当前装配的预设，再退回到名单默认项。
 *
 * 已开始对话的会话不显示这排卡片；内置的 hero 下拉与输入框工具行预设
 * 选择器保持原样，由产品自己维护。
 *
 * @module dsh-session-map/agent-presets/bar
 */
import * as React from 'react'
import {
  noDescriptionText,
  presetDisplayText,
  type PresetOption,
  type PresetTranslate,
} from './model'
import type { PresetBarState, PresetSelectResult, SnapshotStore } from './store'

/** 卡片横排启动时需要的运行面。 */
export interface PresetBarRuntime {
  /** 共享名单状态。 */
  readonly store: SnapshotStore<PresetBarState>
  /** 首次挂载时按需读取名单。 */
  ensureRoster(): Promise<void>
  /** 读取会话当前装配的预设，日志尚未记录时使用。 */
  loadComposed(sessionId: string): Promise<string | undefined>
  /** 让 Host 把当前会话切到指定预设。 */
  selectPreset(sessionId: string, presetId: string): Promise<PresetSelectResult>
}

/** 会话列表快照里本组件读到的字段。 */
export interface SessionListLike {
  readonly byId: Readonly<Record<string, {
    readonly blank?: boolean | undefined
    readonly projectionValues?: { readonly agentPreset?: unknown } | undefined
  }>>
}

/** 纯展示组件 props。 */
export interface PresetBarViewProps {
  readonly options: readonly PresetOption[]
  readonly currentId: string
  readonly pendingId?: string | undefined
  readonly error?: string | undefined
  readonly translate: PresetTranslate
  readonly onSelect: (id: string) => void
}

/**
 * 渲染卡片横排与可选的错误提示；没有可选项时不占位。
 * @param props - 状态与回调。
 * @returns 卡片横排，或 null。
 */
export function PresetBarView({
  options, currentId, pendingId, error, translate, onSelect,
}: PresetBarViewProps): React.ReactElement | null {
  if (options.length === 0) return null
  const busy = pendingId !== undefined
  const cards = options.map((option) => {
    const text = presetDisplayText(option, translate)
    const selected = option.id === currentId
    const pending = option.id === pendingId
    const indicator = pending
      ? React.createElement('span', { className: 'dsm-presets__spinner', 'aria-hidden': true })
      : selected
        ? React.createElement('span', { className: 'dsm-presets__check', 'aria-hidden': true },
          React.createElement('svg', {
            width: 10,
            height: 10,
            viewBox: '0 0 10 10',
            fill: 'none',
          }, React.createElement('path', {
            d: 'M2 5.2 4.1 7.3 8 3.1',
            stroke: 'currentColor',
            strokeWidth: 1.6,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          })))
        : null
    return React.createElement('button', {
      key: option.id,
      type: 'button',
      className: 'dsm-presets__card',
      'data-preset-id': option.id,
      'data-selected': selected ? 'true' : undefined,
      'data-pending': pending ? 'true' : undefined,
      'aria-pressed': selected,
      'aria-busy': pending ? true : undefined,
      title: text.description,
      onClick: () => { if (!busy) onSelect(option.id) },
    },
      React.createElement('span', { className: 'dsm-presets__head' },
        React.createElement('span', { className: 'dsm-presets__name' }, text.name),
        indicator,
      ),
      React.createElement('span', { className: 'dsm-presets__desc' },
        text.description ?? noDescriptionText(translate),
      ),
    )
  })
  return React.createElement('section', {
    className: 'dsm-presets',
    'aria-label': '选择会话模式',
  },
    React.createElement('div', {
      className: 'dsm-presets__row',
      role: 'group',
      'aria-label': '会话模式',
      'data-busy': busy ? 'true' : undefined,
    }, cards),
    error === undefined
      ? null
      : React.createElement('p', { className: 'dsm-presets__error', role: 'alert' }, error),
  )
}

/** 组件 props：注入的运行面加上 Session 作用域标准 props。 */
export interface AgentPresetBarProps {
  readonly sessionId?: string | undefined
  /** `settings.agentPreset` 词典的翻译函数，由插槽的 locale 声明提供。 */
  readonly t?: PresetTranslate | undefined
  readonly useSessions: <T>(selector: (state: SessionListLike) => T) => T
}

interface LocalState {
  readonly sessionId: string | undefined
  /** 会话日志尚未记录 preset 时读到的当前装配预设。 */
  readonly composed?: string | undefined
  /** 本次刚确认的选择；记录它被确认时的投影，用于与产品下拉同步。 */
  readonly choice?: { readonly id: string; readonly base: string | null } | undefined
  readonly pendingId?: string | undefined
  readonly error?: string | undefined
}

/** 词典尚未注入时的兜底翻译。 */
const identityTranslate: PresetTranslate = key => key

/**
 * 创建卡片横排组件。
 * @param runtime - 共享名单与 Host 调用。
 * @returns 可注册进 `conversation.input.dock` 的组件。
 */
export function createAgentPresetBar(
  runtime: PresetBarRuntime,
): (props: AgentPresetBarProps) => React.ReactElement | null {
  const { store, ensureRoster, loadComposed, selectPreset } = runtime

  return function AgentPresetBar({ sessionId, useSessions, t }: AgentPresetBarProps) {
    const translate: PresetTranslate = t ?? identityTranslate
    const subscribe = React.useCallback(
      (listener: () => void) => store.subscribe(listener),
      [],
    )
    const getSnapshot = React.useCallback(() => store.getSnapshot(), [])
    const bar = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    const blank = useSessions(state => sessionId === undefined ? false : state.byId[sessionId]?.blank === true)
    const projected = useSessions((state) => {
      if (sessionId === undefined) return null
      const value = state.byId[sessionId]?.projectionValues?.agentPreset
      return typeof value === 'string' && value !== '' ? value : null
    })
    const [local, setLocal] = React.useState<LocalState>({ sessionId })

    React.useEffect(() => {
      void ensureRoster()
    }, [ensureRoster])

    React.useEffect(() => {
      setLocal({ sessionId })
      if (sessionId === undefined || !blank) return undefined
      let cancelled = false
      void loadComposed(sessionId).then((id) => {
        if (cancelled || id === undefined) return
        setLocal(prev => prev.sessionId === sessionId ? { ...prev, composed: id } : prev)
      })
      return () => { cancelled = true }
    }, [sessionId, blank, loadComposed])

    // 选择确认后、投影追上来之前用本地结果高亮；投影追上来或变成
    // 另一个值时清掉，避免产品下拉又切走后留下过期高亮。
    React.useEffect(() => {
      setLocal((prev) => {
        if (prev.sessionId !== sessionId || prev.choice === undefined) return prev
        if (projected !== null && projected !== prev.choice.base) return { ...prev, choice: undefined }
        return prev
      })
    }, [sessionId, projected])

    const same = local.sessionId === sessionId
    const choice = same ? local.choice : undefined
    const composed = same ? local.composed : undefined
    const pendingId = same ? local.pendingId : undefined
    const error = same ? local.error : undefined
    let currentId = projected ?? ''
    if (projected === null) {
      if (choice !== undefined) currentId = choice.id
      else if (composed !== undefined) currentId = composed
      else currentId = bar.defaultId
    } else if (choice !== undefined && (projected === choice.base || projected === choice.id)) {
      currentId = choice.id
    }

    const onSelect = React.useCallback((id: string) => {
      if (sessionId === undefined || pendingId !== undefined) return
      const base = projected
      setLocal(prev => prev.sessionId === sessionId
        ? { ...prev, pendingId: id, error: undefined }
        : { sessionId, pendingId: id })
      void selectPreset(sessionId, id).then((result) => {
        setLocal((prev) => {
          if (prev.sessionId !== sessionId) return prev
          if (result.ok) {
            return { ...prev, pendingId: undefined, error: undefined, choice: { id: result.id, base } }
          }
          const option = bar.options.find(item => item.id === id)
          const name = option === undefined ? id : presetDisplayText(option, translate).name
          return { ...prev, pendingId: undefined, error: `无法切换到「${name}」：${result.reason}` }
        })
      })
    }, [sessionId, pendingId, projected, selectPreset, bar.options, translate])

    if (!blank || bar.options.length === 0) return null
    return React.createElement(PresetBarView, {
      options: bar.options,
      currentId,
      pendingId,
      error,
      translate,
      onSelect,
    })
  }
}
