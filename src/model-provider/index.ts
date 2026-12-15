/**
 * 输入框底部的供应商文本：在模型按钮旁边单独显示当前供应商名称。
 *
 * 不改产品的模型按钮，也不覆盖 `conversation.input.model.label` 插槽：模型
 * 按钮保持原样（模型名 + 强度 + 菜单），供应商只是它左侧的一段普通文本，
 * 按钮；文本显示成「供应商 · 」，其中圆点是外置文本的一部分。条目挂在
 * `conversation.input.right` 列表插槽里，紧挨着模型按钮；当前供应商从
 * 模型选择插件共享的 `ctx.modelDirectories` 读取，
 * 切换模型时跟随更新。
 *
 * 不依赖产品的浏览器包，只用本地结构类型；`modelDirectories` 是可选能力，
 * 没有模型选择插件的组合自动跳过。输入框空间不足、模型按钮收成图标时，
 * 供应商文本也一起隐藏。
 *
 * @module dsh-session-map/model-provider
 */
import * as React from 'react'
import type { Context } from '@deepseek-ai/cordis'
import { lookup, type SlotsService } from '../session-map/sidebar-right'

/** 供应商文本所在的列表插槽。 */
export const MODEL_PROVIDER_SLOT = 'conversation.input.right'

/** 本条目在列表插槽里的稳定 id。 */
const ENTRY_ID = 'session-map-model-provider'

/** 排在已有右侧控件之后，紧邻模型按钮。 */
const ENTRY_ORDER = 90

/** 外部 store 的最小订阅面，与产品的 SnapshotStore 兼容。 */
export interface SnapshotStoreLike<T> {
  subscribe(listener: () => void): () => void
  getSnapshot(): T
}

/** 当前选中的供应商/模型。 */
export interface ModelSelectionLike {
  readonly provider: string
  readonly model: string
}

/** 模型目录快照里本功能用到的字段。 */
export interface ModelDirectorySnapshotLike {
  readonly current: ModelSelectionLike | null
  readonly groups: readonly {
    readonly id: string
    readonly name: string
  }[]
}

/** 一个 Session 的模型目录。 */
export interface ModelDirectoryLike {
  readonly store: SnapshotStoreLike<ModelDirectorySnapshotLike>
}

/** `ctx.modelDirectories` 的最小面。 */
export interface ModelDirectoriesFace {
  directoryFor(sessionId: string): ModelDirectoryLike
}

/** 会话作用域列表条目的标准 props。 */
export interface ModelProviderProps {
  /** 当前 Session；插槽在没有 Session 时也可能渲染。 */
  readonly sessionId?: string | undefined
}

/** 列表条目样式；只在模型按钮已收成图标的紧凑行里一并隐藏。 */
export const MODEL_PROVIDER_CSS = `
.dsm-model-provider {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  /* 收起与模型按钮之间的固定间距，让「供应商 · 模型」读成一个整体；
     模型按钮自带 8px 左内边距，圆点后面正好留出自然的呼吸空间。 */
  margin-right: -12px;
  min-width: 0;
  max-width: 180px;
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--dsw-alias-label-secondary, inherit);
  white-space: nowrap;
  user-select: text;
}
.dsm-model-provider__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsm-model-provider__separator {
  flex: none;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary, inherit));
}
[data-model-compact] .dsm-model-provider {
  display: none;
}
`

/**
 * 从快照里取当前供应商的显示名。
 * @param snapshot - 模型目录快照。
 * @returns 供应商显示名；没有当前选择时为 undefined。
 */
export function providerNameOf(snapshot: ModelDirectorySnapshotLike): string | undefined {
  if (snapshot.current === null) return undefined
  const group = snapshot.groups.find(item => item.id === snapshot.current?.provider)
  return group?.name ?? snapshot.current.provider
}

/**
 * 创建供应商文本组件。
 * @param directories - 共享的模型目录服务。
 * @returns 可注册进 `conversation.input.right` 的列表条目。
 */
export function createModelProvider(
  directories: ModelDirectoriesFace,
): (props: ModelProviderProps) => React.ReactElement | null {
  /**
   * 订阅一个 Session 的模型目录，渲染当前供应商文本。
   * @param props.store - 该 Session 共享的模型目录 store。
   */
  function ProviderObserver({ store }: { readonly store: SnapshotStoreLike<ModelDirectorySnapshotLike> }): React.ReactElement | null {
    const subscribe = React.useCallback((listener: () => void) => store.subscribe(listener), [store])
    const getSnapshot = React.useCallback(() => store.getSnapshot(), [store])
    const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    const name = providerNameOf(snapshot)
    if (name === undefined) return null
    return React.createElement('span', {
      className: 'dsm-model-provider',
      title: name,
    }, [
      React.createElement('span', { key: 'name', className: 'dsm-model-provider__name' }, name),
      React.createElement('span', { key: 'separator', className: 'dsm-model-provider__separator', 'aria-hidden': true }, '·'),
    ])
  }

  return function ModelProvider({ sessionId }: ModelProviderProps): React.ReactElement | null {
    if (sessionId === undefined) return null
    let directory: ModelDirectoryLike
    try {
      directory = directories.directoryFor(sessionId)
    } catch {
      // Session 作用域尚未建立（或已销毁）：这一帧不显示供应商，不让列表崩掉。
      return null
    }
    return React.createElement(ProviderObserver, { store: directory.store })
  }
}

/**
 * 安装供应商文本：注入样式，等模型目录服务就绪后在右侧列表插槽注册条目。
 * @param ctx - 浏览器根上下文。
 */
export function installModelProvider(ctx: Context): void {
  const slots = lookup<SlotsService>(ctx, 'slots')
  if (slots === undefined) return

  ctx.effect(() => {
    const element = document.createElement('style')
    element.textContent = MODEL_PROVIDER_CSS
    document.head.appendChild(element)
    return () => { element.remove() }
  }, 'model-provider: stylesheet')

  ctx.inject(['modelDirectories'], (scope) => {
    const directories = lookup<ModelDirectoriesFace>(scope, 'modelDirectories')
    if (directories === undefined) return
    const ModelProvider = createModelProvider(directories)
    scope.effect(() => slots.inject(MODEL_PROVIDER_SLOT, () => slots.register(
      { name: MODEL_PROVIDER_SLOT, id: ENTRY_ID, order: ENTRY_ORDER },
      ModelProvider,
    )), 'model-provider: provider text')
  })
}
