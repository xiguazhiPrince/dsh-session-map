/**
 * 标准模式 `preset-standard` 中 `subagent_fork` 的模型选择开关与独立默认模型。
 *
 * 只读取标准模式现有的插件列表，找到 `tool-subagent-fork` 并把它自己的
 * `config.modelSelection` 设为 `true`；配置了独立 fork 模型时再写入
 * `config.agentOptions.provider/model`，其它插件、分组、表达式对象和字段
 * 全部原样保留。因此不需要复制整份内置标准模式，也不跟着 DSH 升级手工同步。
 *
 * @module dsh-session-map/fork-default-model/model
 */

/** 可以深拷贝的配置对象。 */
export type ConfigRecord = Record<string, unknown>

/** 只给分叉子智能体使用的默认模型。 */
export interface ForkModel {
  readonly provider: string
  readonly model: string
}

/** 一次开启操作的结果。 */
export interface ForkModelSelectionUpdate {
  /** 修改后的配置；没有改动时就是传入的同一个对象。 */
  readonly config: ConfigRecord
  /** 是否真正修改了配置。 */
  readonly changed: boolean
  /** 标准模式里是否存在 `tool-subagent-fork` 这一行。 */
  readonly found: boolean
}

/**
 * 验证并规范化一个 fork 默认模型值。
 * @param value - 用户输入或文件内容。
 * @param label - 错误信息中使用的字段名。
 * @returns 规范化后的模型；`null` 表示跟随内置子智能体默认模型。
 */
export function parseForkModel(value: unknown, label = 'fork default model'): ForkModel | null {
  if (value === null) return null
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be null or an object with provider and model`)
  }
  const { provider, model } = value as Record<string, unknown>
  if (typeof provider !== 'string' || provider.trim() === ''
    || typeof model !== 'string' || model.trim() === '') {
    throw new Error(`${label} needs non-empty provider and model strings`)
  }
  return { provider: provider.trim(), model: model.trim() }
}

/**
 * 比较两个 fork 默认模型是否相等。
 * @param left - 一个模型或 `null`。
 * @param right - 另一个模型或 `null`。
 * @returns 提供商和模型都相同时为 `true`。
 */
export function sameForkModel(left: ForkModel | null, right: ForkModel | null): boolean {
  return left?.provider === right?.provider && left?.model === right?.model
}

/**
 * 生成可用于 DOM 选项值的稳定键。
 * @param model - fork 默认模型。
 * @returns 由提供商与模型组成的键。
 */
export function forkModelKey(model: ForkModel): string {
  return JSON.stringify([model.provider, model.model])
}

function isRecord(value: unknown): value is ConfigRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * 在标准模式的插件树里找到 `tool-subagent-fork` 行。
 * @param rows - `plugins` 列表，或一个 `cordis:group` 的子列表。
 * @returns 匹配到的插件行，没有时返回 `undefined`。
 */
function findForkRow(rows: unknown): ConfigRecord | undefined {
  if (!Array.isArray(rows)) return undefined
  for (const row of rows) {
    if (!isRecord(row)) continue
    if (row.id === 'tool-subagent-fork') return row
    if (row.group === true) {
      const nested = findForkRow(row.config)
      if (nested !== undefined) return nested
    }
  }
  return undefined
}

/**
 * 给标准模式里 `tool-subagent-fork` 的配置开启 `modelSelection`，并按需设置
 * 仅作用于 fork 的默认模型。
 *
 * 原始输入不会被修改；需要写入时返回一份深拷贝。`forkModel` 为 `null` 时
 * 只开启模型选择，让 DSH 内置的「子智能体默认模型」继续决定 fork 的默认值。
 *
 * @param config - 当前 `preset-standard` 行的原始配置。
 * @param forkModel - 独立 fork 默认模型，或 `null` 表示跟随内置默认模型。
 * @returns 修改后的配置、是否发生修改以及目标行是否存在。
 */
export function applyForkModelSelection(
  config: ConfigRecord,
  forkModel: ForkModel | null,
): ForkModelSelectionUpdate {
  const row = findForkRow(config.plugins)
  if (row === undefined) return { config, changed: false, found: false }

  const current = row.config
  if (current !== undefined && !isRecord(current)) {
    return { config, changed: false, found: true }
  }
  const existing = current ?? {}
  const existingAgentOptions = isRecord(existing.agentOptions) ? existing.agentOptions : undefined
  const needsModelSelection = existing.modelSelection !== true
  const needsForkModel = forkModel !== null
    && (existingAgentOptions === undefined
      || existingAgentOptions.provider !== forkModel.provider
      || existingAgentOptions.model !== forkModel.model)
  if (!needsModelSelection && !needsForkModel) {
    return { config, changed: false, found: true }
  }

  const next = structuredClone(config)
  const target = findForkRow(next.plugins)
  if (target === undefined) {
    throw new Error('fork-default-model: cloned standard preset lost tool-subagent-fork')
  }
  if (target.config === undefined) {
    target.config = { modelSelection: true }
  }
  const targetConfig = target.config
  if (!isRecord(targetConfig)) {
    throw new Error('fork-default-model: tool-subagent-fork config is not an object')
  }
  targetConfig.modelSelection = true
  if (forkModel !== null) {
    const agentOptions = isRecord(targetConfig.agentOptions) ? targetConfig.agentOptions : {}
    targetConfig.agentOptions = {
      ...agentOptions,
      provider: forkModel.provider,
      model: forkModel.model,
    }
  }
  return { config: next, changed: true, found: true }
}
