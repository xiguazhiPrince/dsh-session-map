/**
 * 输入框上方常驻的模型卡片网格。
 *
 * 只在空白新会话首页显示，位置紧接在模式预设卡片下方；不再有触发器，
 * 也不需要点击展开。每次选择仍提交给共享的模型目录，成功后由目录快照
 * 更新选中样式，原本的输入框模型按钮和菜单保持原样。
 *
 * @module dsh-session-map/model-cards/dock
 */
import * as React from 'react'
import {
  buildModelCardsView,
  modelOperationFailure,
} from './model'
import { ModelCardItem } from './panel'
import { TeamControl, type TeamControlProps } from './team'
import type {
  DockSessionStateLike,
  LevelView,
  ModelCardView,
  ModelDirectoryLike,
  ModelSelectionLike,
  ResolveBadgeText,
} from './types'

const h = React.createElement

/** 判断新会话状态所需的列表快照。 */
export type SessionBlankStateLike = DockSessionStateLike

/** 模型网格从产品运行面接收的属性。 */
export interface ModelCardsDockProps {
  readonly sessionId: string
  readonly useSessions: <T>(selector: (state: SessionBlankStateLike) => T) => T
  readonly useProjection?: (<T>(key: string) => T | undefined) | undefined
  readonly useSession?: (<T>(selector: (snapshot: { readonly subagent?: unknown }) => T) => T) | undefined
  readonly directory: ModelDirectoryLike
  readonly resolveText: ResolveBadgeText
  readonly setTeamEnabled?: ((sessionId: string, enabled: boolean) => Promise<string | null>) | undefined
}

/** 读取异常的文字内容。 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * 仅在空白新会话显示常驻模型网格。
 * @param props - 会话、空白状态钩子与共享模型目录。
 * @returns 模型网格或空。
 */
export function ModelCardsDock({
  sessionId, useSessions, useProjection, useSession, directory, resolveText, setTeamEnabled,
}: ModelCardsDockProps): React.ReactElement | null {
  const blank = useSessions(state => state.byId[sessionId]?.blank === true)
  if (!blank) return null
  const team: TeamControlProps | undefined = setTeamEnabled === undefined
    || useProjection === undefined
    || useSession === undefined
    ? undefined
    : { sessionId, useProjection, useSession, useSessions, setTeamEnabled }
  return h(ModelCardsGrid, { directory, resolveText, team })
}

/**
 * 订阅目录快照并绘制全部模型卡片。
 * @param props - 共享目录与标记文字解析函数。
 * @returns 常驻网格。
 */
export function ModelCardsGrid({
  directory, resolveText, team,
}: {
  readonly directory: ModelDirectoryLike
  readonly resolveText: ResolveBadgeText
  readonly team?: TeamControlProps | undefined
}): React.ReactElement | null {
  const subscribe = React.useCallback((listener: () => void) => directory.store.subscribe(listener), [directory])
  const getSnapshot = React.useCallback(() => directory.store.getSnapshot(), [directory])
  const state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const view = React.useMemo(() => buildModelCardsView(state, resolveText), [state, resolveText])
  const [actionError, setActionError] = React.useState<string | undefined>(undefined)
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const submittingRef = React.useRef(false)
  const busy = view.busy

  React.useEffect(() => {
    void directory.load().catch(() => { /* 目录存储已记录加载失败，原模型菜单仍可使用 */ })
  }, [directory])

  const submit = (selection: ModelSelectionLike): void => {
    if (busy || submittingRef.current) return
    submittingRef.current = true
    setActionError(undefined)
    void directory.select(selection).then((result) => {
      submittingRef.current = false
      if (result.ok) {
        setActionError(undefined)
        return
      }
      setActionError(modelOperationFailure(result.error))
    }, (error: unknown) => {
      submittingRef.current = false
      setActionError(`模型操作失败：${messageOf(error)}`)
    })
  }

  const chooseModel = (card: ModelCardView): void => {
    if (busy || submittingRef.current) return
    if (card.selected) {
      setActionError(undefined)
      return
    }
    submit({ provider: card.providerId, model: card.modelId })
  }

  const chooseLevel = (card: ModelCardView, level: LevelView): void => {
    if (busy || submittingRef.current) return
    if (level.selected) {
      setActionError(undefined)
      return
    }
    submit({
      provider: card.providerId,
      model: card.modelId,
      ...level.effort === undefined ? {} : { reasoningEffort: level.effort },
    })
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.nativeEvent.isComposing) return
    const target = event.target
    if (!(target instanceof HTMLElement) || target.dataset.dsmModelOption === undefined) return
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[data-dsm-model-option]') ?? [])
      .filter(item => item.getAttribute('aria-disabled') !== 'true' && !item.disabled)
    if (items.length === 0) return
    const active = items.indexOf(target as HTMLButtonElement)
    if (active < 0) return
    event.preventDefault()
    const previous = (active - 1 + items.length) % items.length
    const next = (active + 1) % items.length
    const index = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : event.key === 'ArrowDown' || event.key === 'ArrowRight'
          ? next
          : previous
    items[index]?.focus()
  }

  if (view.cards.length === 0) return null

  return h('div', {
    ref: rootRef,
    className: 'dsm-models',
    role: 'group',
    'aria-label': '模型与推理等级',
    'aria-busy': busy ? true : undefined,
    'data-dsm-model-grid': '',
    onKeyDown,
  },
    actionError === undefined
      ? null
      : h('div', { className: 'dsm-models__notice', role: 'alert' },
        h('span', { className: 'dsm-models__noticeText' }, actionError)),
    h('div', { className: 'dsm-models__grid' },
      view.cards.map(card => h(ModelCardItem, {
        key: card.key,
        card,
        showProvider: view.showProviders,
        tabbableKey: view.tabbableKey,
        disabled: busy,
        onChooseModel: chooseModel,
        onChooseLevel: chooseLevel,
      })),
    ),
    team === undefined ? null : h(TeamControl, team),
  )
}
