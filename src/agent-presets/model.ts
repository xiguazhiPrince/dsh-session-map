/**
 * Agent 预设卡片横排用到的纯数据规则：名单过滤、展示文案和拒绝原因的读取。
 *
 * 这些规则与内置 Agent 预设界面保持一致：内置预设的文案走
 * `settings.agentPreset` 词典，自定义预设只显示自己声明的名称与说明；
 * 无法加载的预设不进入列表；关闭代码工作工具时隐藏内置的 PTC 与极简模式。
 *
 * @module dsh-session-map/agent-presets/model
 */

/** 一条 Host 返回的预设名单记录（只需要列表用到的字段）。 */
export interface PresetRow {
  readonly id: string
  readonly isDefault?: boolean | undefined
  readonly name?: string | undefined
  readonly description?: string | undefined
  readonly broken?: string | undefined
}

/** 可供选择的一条预设。 */
export interface PresetOption {
  readonly id: string
  readonly name?: string | undefined
  readonly description?: string | undefined
}

/** 预设文案的翻译函数；命名空间缺失时返回 key 本身。 */
export type PresetTranslate = (key: string, params?: Record<string, unknown>) => string

/** 内置预设的文案 key；与内置预设界面共用 `settings.agentPreset` 词典。 */
const BUILT_IN_PRESET_KEYS: Readonly<Record<string, { readonly name: string; readonly description: string }>> = {
  standard: { name: 'presetStandardName', description: 'presetStandardDescription' },
  chat: { name: 'presetChatName', description: 'presetChatDescription' },
  ptc: { name: 'presetPtcName', description: 'presetPtcDescription' },
  minimal: { name: 'presetMinimalName', description: 'presetMinimalDescription' },
  cordis: { name: 'presetCordisName', description: 'presetCordisDescription' },
}

/**
 * 是否是内置预设：内置预设不自己声明名称，文案由词典提供。
 * @param preset - 名单记录。
 * @returns 是内置预设时为 true。
 */
export function isBuiltInPreset(preset: PresetOption): boolean {
  return preset.name === undefined && BUILT_IN_PRESET_KEYS[preset.id] !== undefined
}

/**
 * 该预设是否依赖“代码工作工具”偏好。
 * @param preset - 名单记录。
 * @returns 仅内置 PTC 与极简模式为 true。
 */
export function requiresCodingTools(preset: PresetOption): boolean {
  return isBuiltInPreset(preset) && (preset.id === 'ptc' || preset.id === 'minimal')
}

/**
 * 从 Host 名单中取出可选择项：去掉加载失败的，按代码工作工具开关过滤。
 * @param rows - Host 名单。
 * @param developerTools - 代码工作工具是否开启。
 * @returns 保持名单顺序的可选项。
 */
export function selectablePresets(
  rows: readonly PresetRow[],
  developerTools: boolean,
): PresetOption[] {
  return rows
    .filter(row => row.broken === undefined)
    .filter(row => developerTools || !requiresCodingTools(row))
    .map(row => ({
      id: row.id,
      ...row.name === undefined ? {} : { name: row.name },
      ...row.description === undefined ? {} : { description: row.description },
    }))
}

/**
 * 当前可选项默认高亮的预设：被过滤或加载失败时退回到第一项。
 * @param rows - Host 名单。
 * @param options - 过滤后的可选项。
 * @returns 默认预设 id，没有可选项时为空字符串。
 */
export function defaultPresetId(
  rows: readonly PresetRow[],
  options: readonly PresetOption[],
): string {
  const marked = rows.find(row => row.isDefault === true)?.id
  if (marked !== undefined && options.some(option => option.id === marked)) return marked
  return options[0]?.id ?? ''
}

/**
 * 解析一条预设的名称与说明；词典缺失时退回预设自己声明的文案或 id。
 * @param preset - 预设记录。
 * @param translate - `settings.agentPreset` 词典的翻译函数。
 * @returns 名称与可选说明。
 */
export function presetDisplayText(
  preset: PresetOption,
  translate: PresetTranslate,
): { readonly name: string; readonly description?: string } {
  const keys = isBuiltInPreset(preset) ? BUILT_IN_PRESET_KEYS[preset.id] : undefined
  if (keys !== undefined) {
    const name = translate(keys.name)
    const description = translate(keys.description)
    return {
      name: name === keys.name ? preset.name ?? preset.id : name,
      ...description === keys.description
        ? { ...preset.description === undefined ? {} : { description: preset.description } }
        : { description },
    }
  }
  return {
    name: preset.name ?? preset.id,
    ...preset.description === undefined ? {} : { description: preset.description },
  }
}

/**
 * 没有说明时使用的兜底文案。
 * @param translate - `settings.agentPreset` 词典的翻译函数。
 * @returns 本地化的“暂无描述”，词典不可用时使用中文兜底。
 */
export function noDescriptionText(translate: PresetTranslate): string {
  const text = translate('noDescription')
  return text === 'noDescription' ? '暂无描述。' : text
}

/** 一次预设读取或选择失败时，从远端错误中取出给用户看的原因。 */
export interface RemoteFailureLike {
  readonly code?: string | undefined
  readonly message?: string | undefined
  readonly details?: unknown
}

/**
 * 读取远端错误的可读原因；`details.reason` 比通用消息更具体时优先使用它。
 * @param failure - 远端错误。
 * @param fallback - 连消息都没有时的兜底。
 * @returns 可读原因。
 */
export function failureReason(failure: unknown, fallback: string): string {
  if (failure === null || typeof failure !== 'object') return fallback
  const value = failure as RemoteFailureLike
  const details = value.details
  if (details !== null && typeof details === 'object' && 'reason' in details) {
    const reason = (details as { readonly reason?: unknown }).reason
    if (typeof reason === 'string' && reason !== '') return reason
  }
  if (typeof value.message === 'string' && value.message !== '') return value.message
  return fallback
}
