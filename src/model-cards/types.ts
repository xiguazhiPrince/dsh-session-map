/**
 * 模型卡片读取的产品数据面。
 *
 * 只声明本功能用到的字段，结构上与模型选择插件共享的目录快照兼容。
 * 推理选项和模型一样都来自目录，不在客户端预设一套固定等级。
 *
 * @module dsh-session-map/model-cards/types
 */

/** 与产品 SnapshotStore 兼容的最小订阅面。 */
export interface SnapshotStoreLike<T> {
  subscribe(listener: () => void): () => void
  getSnapshot(): T
}

/** 远端调用的失败信息。 */
export interface RemoteFailureLike {
  readonly code?: string | undefined
  readonly message?: string | undefined
}

/** 远端调用结果，只区分成功与失败。 */
export type RemoteResultLike<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: RemoteFailureLike }

/** 一个模型可选的推理等级。 */
export interface ModelReasoningEffortLike {
  readonly id: string
  readonly name: string
  readonly description?: string | undefined
}

/** 一个模型的推理能力描述。 */
export interface ModelReasoningLike {
  readonly efforts: readonly ModelReasoningEffortLike[]
  readonly defaultEffort?: string | undefined
}

/** 模型名称旁的提供商标记。 */
export interface ModelBadgeLike {
  readonly text: string | Readonly<Record<string, string>>
  readonly tone?: string | undefined
}

/** 模型目录里的一个模型。 */
export interface ModelCatalogModelLike {
  readonly id: string
  readonly name: string
  readonly description?: string | undefined
  readonly reasoning?: ModelReasoningLike | undefined
  readonly badge?: ModelBadgeLike | undefined
}

/** 一个提供商及其可用的模型。 */
export interface ModelProviderGroupLike {
  readonly id: string
  readonly name: string
  readonly models: readonly ModelCatalogModelLike[]
}

/** 一个提供商目录加载失败的说明。 */
export interface ModelCatalogFailureLike {
  readonly id: string
  readonly name: string
  readonly message: string
}

/** 当前选择的提供商、模型和推理等级。 */
export interface ModelSelectionLike {
  readonly provider: string
  readonly model: string
  readonly reasoningEffort?: string | undefined
}

/** 一个会话共享的模型目录快照。 */
export interface ModelDirectorySnapshotLike {
  readonly current: ModelSelectionLike | null
  readonly retainedEffort?: string | undefined
  readonly groups: readonly ModelProviderGroupLike[]
  readonly failures: readonly ModelCatalogFailureLike[]
  readonly status: 'idle' | 'loading' | 'ready' | 'selecting' | 'error'
  readonly pending: ModelSelectionLike | null
  readonly error: string | null
}

/** 一个会话共享的模型目录。 */
export interface ModelDirectoryLike {
  readonly store: SnapshotStoreLike<ModelDirectorySnapshotLike>
  load(): Promise<ModelDirectorySnapshotLike>
  select(selection: ModelSelectionLike): Promise<RemoteResultLike<void>>
}

/** 浏览器上下文可用的模型目录服务。 */
export interface ModelDirectoriesFace {
  directoryFor(sessionId: string): ModelDirectoryLike
}

/** 输入框 dock 判断新会话和子代理需要读取的会话列表字段。 */
export interface DockSessionStateLike {
  readonly byId: Readonly<Record<string, {
    readonly blank?: boolean | undefined
    readonly origin?: string | undefined
  }>>
}

/** 解析模型标记文字的本地化能力。 */
export type ResolveBadgeText = (text: ModelBadgeLike['text']) => string

/** 卡片上的一个可点击推理选项。 */
export interface LevelView {
  /** 整个网格里唯一的选项键。 */
  readonly key: string
  /** 传给目录的推理等级 id；`undefined` 表示沿用提供商默认等级。 */
  readonly effort: string | undefined
  readonly label: string
  readonly selected: boolean
}

/** 一张模型卡片。 */
export interface ModelCardView {
  readonly key: string
  readonly providerId: string
  readonly providerName: string
  readonly modelId: string
  readonly modelName: string
  readonly badgeText: string | undefined
  readonly selected: boolean
  /** 没有推理选项时，整张卡片就是一个模型选项。 */
  readonly levels: readonly LevelView[]
}

/** 一次渲染模型选择网格所需的展示数据。 */
export interface ModelCardsView {
  readonly cards: readonly ModelCardView[]
  /** 模型来自多个提供商时，在卡片上显示提供商名称。 */
  readonly showProviders: boolean
  /** 当前选中的模型或模型加等级组合。 */
  readonly selectedOptionKey: string | undefined
  /** 键盘进入网格时首先聚焦的选项。 */
  readonly tabbableKey: string | undefined
  readonly busy: boolean
}
