/**
 * 预设卡片横排的共享名单状态与 Host 调用。
 *
 * 订阅者只拿到已经过滤好的可选项与默认项；名单回到 `loading` / `error`
 * 时保留上一份列表，避免切换会话或连接重连时卡片突然消失。
 *
 * @module dsh-session-map/agent-presets/store
 */
import {
  defaultPresetId,
  failureReason,
  selectablePresets,
  type PresetOption,
  type PresetRow,
} from './model'

/** 与产品 SnapshotStore 兼容的最小订阅面。 */
export interface SnapshotStore<T> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
}

/** 远端调用结果（只依赖 `ok` 与 `value` / `error` 两态）。 */
export type RemoteResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: { readonly code?: string; readonly message?: string; readonly details?: unknown } }

/** 本功能用到的 `ctx.remote.agentPresets` 面。 */
export interface AgentPresetsRemote {
  list(): Promise<RemoteResult<{ readonly presets?: readonly PresetRow[] }>>
  composed(sessionId: string): Promise<RemoteResult<string | null>>
  select(sessionId: string, presetId: string): Promise<RemoteResult<string>>
}

/** 卡片横排读取的名单状态。 */
export interface PresetBarState {
  /** `idle` / `loading` 时组件还没有可画的内容。 */
  readonly status: 'idle' | 'loading' | 'ready' | 'unavailable' | 'error'
  readonly error: string | null
  readonly options: readonly PresetOption[]
  readonly defaultId: string
}

const INITIAL: PresetBarState = {
  status: 'idle',
  error: null,
  options: [],
  defaultId: '',
}

/** 读取并持有当前 profile 的预设名单。 */
export class AgentPresetBarController {
  /** 给组件订阅的只读状态。 */
  readonly store: SnapshotStore<PresetBarState>

  private state: PresetBarState = INITIAL
  private readonly listeners = new Set<() => void>()
  private rows: readonly PresetRow[] = []
  private developerTools = true
  private loadGeneration = 0

  /**
   * @param remote - `ctx.remote.agentPresets` 的调用面。
   */
  constructor(private readonly remote: AgentPresetsRemote) {
    this.store = {
      getSnapshot: () => this.state,
      subscribe: (listener) => {
        this.listeners.add(listener)
        return () => { this.listeners.delete(listener) }
      },
    }
  }

  /**
   * 记录代码工作工具开关；关闭时从列表里拿掉 PTC 与极简模式。
   * @param enabled - 开关当前值。
   */
  setDeveloperTools(enabled: boolean): void {
    if (this.developerTools === enabled) return
    this.developerTools = enabled
    if (this.rows.length === 0) return
    this.publish('ready')
  }

  /**
   * 读取或重新读取名单。并发读取只让最新一次结果落地。
   * @returns 本次读取完成。
   */
  async refresh(): Promise<void> {
    const generation = ++this.loadGeneration
    this.setState({ ...this.state, status: 'loading', error: null })
    let result: RemoteResult<{ readonly presets?: readonly PresetRow[] }>
    try {
      result = await this.remote.list()
    } catch (error) {
      result = { ok: false, error: { message: failureReason(error, '读取预设失败') } }
    }
    if (generation !== this.loadGeneration) return
    if (!result.ok) {
      if (result.error.code === 'gateway/invocation-unavailable') {
        this.rows = []
        this.setState({ status: 'unavailable', error: null, options: [], defaultId: '' })
        return
      }
      const error = failureReason(result.error, '读取预设失败')
      this.setState({
        ...this.state,
        status: this.state.options.length > 0 ? 'ready' : 'error',
        error,
      })
      return
    }
    const presets = result.value.presets
    this.rows = Array.isArray(presets) ? presets : []
    this.publish(this.rows.length === 0 ? 'unavailable' : 'ready')
  }

  /**
   * 首次进入时读取名单；已有数据或正在读取时不重复请求。
   * @returns 本次等待的读取。
   */
  async ensure(): Promise<void> {
    if (this.state.status === 'ready' || this.state.status === 'loading' || this.state.status === 'unavailable') {
      return
    }
    await this.refresh()
  }

  private publish(status: 'ready' | 'unavailable'): void {
    const options = selectablePresets(this.rows, this.developerTools)
    this.setState({
      status: options.length === 0 ? 'unavailable' : status,
      error: this.state.error,
      options,
      defaultId: defaultPresetId(this.rows, options),
    })
  }

  private setState(next: PresetBarState): void {
    if (next.status === this.state.status
      && next.error === this.state.error
      && next.defaultId === this.state.defaultId
      && next.options === this.state.options) return
    this.state = next
    for (const listener of this.listeners) listener()
  }
}

/**
 * 读取会话当前装配的预设；日志还没有记录 preset 的空白会话需要它。
 * @param remote - Host 远端。
 * @param sessionId - 当前 Session。
 * @returns 预设 id；没有或读取失败时返回 undefined。
 */
export async function composedPreset(
  remote: AgentPresetsRemote,
  sessionId: string,
): Promise<string | undefined> {
  try {
    const result = await remote.composed(sessionId)
    return result.ok && typeof result.value === 'string' && result.value !== ''
      ? result.value
      : undefined
  } catch {
    return undefined
  }
}

/** 一次预设切换的结果。 */
export type PresetSelectResult =
  | { readonly ok: true; readonly id: string }
  | { readonly ok: false; readonly reason: string }

/**
 * 让 Host 把当前会话切到指定预设。
 * @param remote - Host 远端。
 * @param sessionId - 当前 Session。
 * @param presetId - 目标预设。
 * @returns 成功时的实际预设 id，或拒绝原因。
 */
export async function selectPreset(
  remote: AgentPresetsRemote,
  sessionId: string,
  presetId: string,
): Promise<PresetSelectResult> {
  try {
    const result = await remote.select(sessionId, presetId)
    if (result.ok) return { ok: true, id: typeof result.value === 'string' ? result.value : presetId }
    return { ok: false, reason: failureReason(result.error, '切换失败') }
  } catch (error) {
    return { ok: false, reason: failureReason(error, '切换失败') }
  }
}
