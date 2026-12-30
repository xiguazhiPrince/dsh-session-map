/**
 * 把共享模型目录整理成卡片视图。
 *
 * 每个模型展示它自己声明的推理等级；没有推理元数据的模型只保留一条
 * 模型选项。DeepSeek 账号与官方通道的 `off` 只在该模型以 `off` 为默认
 * 等级时出现，规则与内置模型选择器一致。
 *
 * @module dsh-session-map/model-cards/model
 */
import type {
  LevelView,
  ModelBadgeLike,
  ModelCardView,
  ModelCardsView,
  ModelCatalogModelLike,
  ModelDirectorySnapshotLike,
  ModelProviderGroupLike,
  RemoteFailureLike,
  ResolveBadgeText,
} from './types'

/** 沿用提供商默认等级时显示的文案。 */
export const PROVIDER_DEFAULT_LABEL = 'Default'

/** 模型不提供可调推理等级时显示的说明。 */
export const NO_REASONING_LABEL = '无推理等级'

/** 未提供某语言的标记文字时使用的回退。 */
export const DEFAULT_BADGE_TEXT = ''

/** `off` 默认隐藏的内置通道。 */
const OFF_HIDDEN_PROVIDERS: ReadonlySet<string> = new Set(['deepseek-account', 'deepseek-official'])

/**
 * 两个模型的完整选项键。
 * @param providerId - 提供商 id。
 * @param modelId - 模型 id。
 * @returns 可安全放进 DOM 属性的稳定键。
 */
export function modelKey(providerId: string, modelId: string): string {
  return JSON.stringify([providerId, modelId])
}

/**
 * 一个模型加推理等级的选项键。
 * @param providerId - 提供商 id。
 * @param modelId - 模型 id。
 * @param effort - 推理等级 id；`undefined` 表示提供商默认等级。
 * @returns 可安全放进 DOM 属性的稳定键。
 */
export function levelKey(providerId: string, modelId: string, effort: string | undefined): string {
  return JSON.stringify([providerId, modelId, effort ?? null])
}

/**
 * 把 DeepSeek 账号与官方通道移到前面，其余提供商保持目录顺序。
 * @param groups - 目录返回的提供商分组。
 * @returns 排好序的新数组。
 */
export function orderModelProviders<T extends { readonly id: string }>(groups: readonly T[]): T[] {
  const rank = (id: string): number => id === 'deepseek-account' ? 0 : id === 'deepseek-official' ? 1 : 2
  return [...groups].sort((left, right) => rank(left.id) - rank(right.id))
}

/**
 * 提供商在卡片上的显示名。
 * @param group - 提供商分组。
 * @returns 显示名；没有名称时使用 id。
 */
export function providerDisplayName(group: Pick<ModelProviderGroupLike, 'id' | 'name'>): string {
  if (group.id === 'deepseek-account') return 'DeepSeek 账号'
  return group.name !== '' ? group.name : group.id
}

/**
 * 解析提供商标记在当前语言里的文字。
 * @param text - 字面文字或各语言词典。
 * @param locale - 当前语言。
 * @returns 用于显示的字符串；无法解析时为空字符串。
 */
export function resolveBadgeTextOf(
  text: ModelBadgeLike['text'],
  locale: string,
): string {
  if (typeof text === 'string') return text
  const language = locale.split('-')[0] ?? locale
  return text[locale] ?? text[language] ?? text.zh ?? text.en ?? Object.values(text)[0] ?? DEFAULT_BADGE_TEXT
}

/** 在缺少语言服务时，优先取简体中文。 */
const fallbackResolveBadge: ResolveBadgeText = text => resolveBadgeTextOf(text, 'zh')

/**
 * 读取目录里的语言偏好。
 * @param service - 带语言快照的服务。
 * @returns 当前语言代码；无法读取时为 `zh`。
 */
export function currentLocaleOf(service: unknown): string {
  if (service === null || typeof service !== 'object') return 'zh'
  const candidate = service as { getLocale?: () => unknown; getSnapshot?: () => unknown }
  try {
    const snapshot = typeof candidate.getLocale === 'function' ? candidate.getLocale() : candidate.getSnapshot?.()
    if (snapshot !== null && typeof snapshot === 'object') {
      const value = snapshot as { locale?: unknown; language?: unknown; id?: unknown; active?: unknown }
      const selected = value.locale ?? value.language ?? value.id ?? value.active
      if (typeof selected === 'string' && selected !== '') return selected
    }
  } catch {
    // 语言服务没有就绪时使用中文回退。
  }
  return 'zh'
}

/**
 * 一个模型实际展示的推理选项。
 * @param providerId - 提供商 id。
 * @param model - 目录里的模型。
 * @returns 按目录顺序排列的等级；没有可调等级时为空数组。
 */
export function effortChoicesFor(
  providerId: string,
  model: ModelCatalogModelLike,
): readonly { readonly effort: string | undefined; readonly label: string; readonly id: string }[] {
  const reasoning = model.reasoning
  if (reasoning === undefined) return []
  const hidesOff = OFF_HIDDEN_PROVIDERS.has(providerId)
  const offered = hidesOff
    ? reasoning.efforts.filter(effort => effort.id !== 'off' || effort.id === reasoning.defaultEffort)
    : reasoning.efforts
  const choices: { effort: string | undefined; label: string; id: string }[] = []
  if (reasoning.defaultEffort === undefined) {
    choices.push({ effort: undefined, label: PROVIDER_DEFAULT_LABEL, id: 'provider-default' })
  }
  for (const effort of offered) {
    choices.push({ effort: effort.id, label: effort.name, id: `effort:${effort.id}` })
  }
  return choices
}

/**
 * 当前模型实际生效的推理等级。
 * @param model - 目录里的模型。
 * @param current - 当前保存的模型选择。
 * @returns 推理等级 id；没有时沿用默认等级或被保留的旧值。
 */
export function effectiveEffortOf(
  model: ModelCatalogModelLike,
  current: ModelDirectorySnapshotLike['current'],
): string | undefined {
  return current?.reasoningEffort ?? model.reasoning?.defaultEffort
}

/**
 * 把模型选择失败整理成用户能读懂的文字。
 * @param error - 远端返回的失败信息。
 * @returns 可直接显示的错误文字。
 */
export function modelOperationFailure(error: RemoteFailureLike | undefined): string {
  if (error?.code === 'session/writer-held') {
    return '模型操作失败：当前会话已被占用，可能是其他正在运行的 DSH 导致的。请退出其他正在运行的 DSH 后重试。'
  }
  const code = error?.code === undefined || error.code === '' ? undefined : error.code
  const message = error?.message === undefined || error.message === '' ? undefined : error.message
  const detail = [code, message].filter(value => value !== undefined).join(': ')
  return `模型操作失败：${detail === '' ? '未知错误' : detail}`
}

/**
 * 把目录快照整理成一次渲染需要的卡片与选中状态。
 * @param state - 该会话共享的模型目录快照。
 * @param resolveText - 解析模型标记文字的函数。
 * @returns 平铺卡片与键盘进入网格时的焦点目标。
 */
export function buildModelCardsView(
  state: ModelDirectorySnapshotLike,
  resolveText: ResolveBadgeText = fallbackResolveBadge,
): ModelCardsView {
  const groups = orderModelProviders(state.groups)
  const showProviders = groups.length > 1
  let selectedOptionKey: string | undefined
  let firstOptionKey: string | undefined
  let firstSelectedCardOptionKey: string | undefined

  const cards: ModelCardView[] = []
  for (const group of groups) {
    const providerName = providerDisplayName(group)
    for (const model of group.models) {
      const key = modelKey(group.id, model.id)
      const selected = state.current !== null
        && state.current.provider === group.id
        && state.current.model === model.id
      const effectiveEffort = effectiveEffortOf(model, state.current)
      const levels: LevelView[] = effortChoicesFor(group.id, model).map((choice) => {
        const optionKey = levelKey(group.id, model.id, choice.effort)
        const isSelected = selected && choice.effort === effectiveEffort
        if (firstOptionKey === undefined) firstOptionKey = optionKey
        if (selected && firstSelectedCardOptionKey === undefined) firstSelectedCardOptionKey = optionKey
        if (isSelected) selectedOptionKey = optionKey
        return { key: optionKey, effort: choice.effort, label: choice.label, selected: isSelected }
      })
      if (levels.length === 0) {
        if (firstOptionKey === undefined) firstOptionKey = key
        if (selected) {
          selectedOptionKey = key
          firstSelectedCardOptionKey = key
        }
      }
      cards.push({
        key,
        providerId: group.id,
        providerName,
        modelId: model.id,
        modelName: model.name,
        badgeText: model.badge === undefined ? undefined : resolveText(model.badge.text),
        selected,
        levels,
      })
    }
  }

  return {
    cards,
    showProviders,
    selectedOptionKey,
    tabbableKey: selectedOptionKey ?? firstSelectedCardOptionKey ?? firstOptionKey,
    busy: state.pending !== null || state.status === 'selecting',
  }
}
