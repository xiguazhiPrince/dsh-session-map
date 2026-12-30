/**
 * Settings →「子智能体分叉」页：为 `subagent_fork` 设置独立的默认模型。
 *
 * 页面注册进 `settings.section`，第一项是「跟随内置『子智能体默认模型』」，
 * 其余选项直接来自 DSH 的模型目录。未设置独立模型时保持已有行为；选定模型
 * 后 Host 只在内存中给标准模式的 `tool-subagent-fork` 写入固定默认值。
 *
 * @module dsh-session-map/fork-default-model/client
 */
import type { Context } from '@deepseek-ai/cordis'
import * as React from 'react'
import { lookup, type SlotsService } from '../session-map/sidebar-right'
import { FORK_DEFAULT_MODEL_CSS } from './css'
import { forkModelKey, parseForkModel, type ForkModel } from './model'

/** 设置路由族，与 Host 的 `route.ts` 一致。 */
const ROUTE = '/plugin-fork-default-model'

/** 模型目录里一项模型。 */
export interface ForkModelCatalogModel {
  readonly id: string
  readonly name?: string | undefined
}

/** 模型目录里一个提供商分组。 */
export interface ForkModelCatalogGroup {
  readonly id: string
  readonly name?: string | undefined
  readonly models?: readonly ForkModelCatalogModel[] | undefined
}

/** `remote.models.catalog()` 的最小结构视图。 */
interface ModelsRemote {
  catalog(): Promise<
    | { readonly ok: true; readonly value: { readonly groups?: readonly ForkModelCatalogGroup[] | undefined } }
    | { readonly ok: false; readonly error: { readonly code?: string | undefined; readonly message?: string | undefined } }
  >
}

/** 页面运行时：读取、保存当前设置，以及读取模型目录。 */
export interface ForkModelSettingsRuntime {
  /** 从 Host 读取已保存的独立模型；未设置为 `null`。 */
  loadModel(): Promise<ForkModel | null>
  /** 保存独立模型；`null` 表示恢复跟随内置「子智能体默认模型」。 */
  saveModel(model: ForkModel | null): Promise<ForkModel | null>
  /** 读取当前模型目录。 */
  loadCatalog(): Promise<readonly ForkModelCatalogGroup[]>
}

/** 一个可在下拉框里选择的 fork 默认模型。 */
export interface ForkModelChoice {
  readonly provider: string
  readonly model: string
  readonly label: string
}

/** 一个可渲染的选择器分组。 */
export interface ForkModelChoiceGroup {
  readonly id: string
  readonly label: string
  readonly choices: readonly ForkModelChoice[]
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** 把模型目录整理成下拉框分组；已保存但不在目录中的模型仍保留可选项。 */
export function buildForkModelChoices(
  groups: readonly ForkModelCatalogGroup[],
  saved: ForkModel | null,
): readonly ForkModelChoiceGroup[] {
  const result: ForkModelChoiceGroup[] = []
  let savedListed = saved === null
  for (const group of groups) {
    if (typeof group.id !== 'string' || group.id === '') continue
    const models = Array.isArray(group.models) ? group.models : []
    const choices: ForkModelChoice[] = []
    for (const model of models) {
      if (typeof model.id !== 'string' || model.id === '') continue
      if (saved !== null && saved.provider === group.id && saved.model === model.id) savedListed = true
      const name = typeof model.name === 'string' && model.name !== '' ? model.name : model.id
      choices.push({ provider: group.id, model: model.id, label: name })
    }
    if (choices.length === 0) continue
    result.push({
      id: group.id,
      label: typeof group.name === 'string' && group.name !== '' ? group.name : group.id,
      choices,
    })
  }
  if (!savedListed && saved !== null) {
    result.unshift({
      id: '__saved__',
      label: '已保存但当前不可用',
      choices: [{ provider: saved.provider, model: saved.model, label: `${saved.provider} / ${saved.model}` }],
    })
  }
  return result
}

function findChoiceByKey(groups: readonly ForkModelChoiceGroup[], key: string): ForkModel | undefined {
  for (const group of groups) {
    for (const choice of group.choices) {
      if (forkModelKey(choice) === key) return { provider: choice.provider, model: choice.model }
    }
  }
  return undefined
}

function parseEnvelopeModel(body: unknown): ForkModel | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new Error('Host 返回了无法识别的设置响应')
  }
  const envelope = body as { readonly ok?: unknown; readonly model?: unknown; readonly error?: { readonly message?: unknown } }
  if (envelope.ok !== true) {
    const message = typeof envelope.error?.message === 'string' && envelope.error.message !== ''
      ? envelope.error.message
      : '保存子智能体分叉默认模型失败'
    throw new Error(message)
  }
  return parseForkModel(envelope.model ?? null, 'Host 返回的子智能体分叉默认模型')
}

async function requestModel(path: string, init?: RequestInit): Promise<ForkModel | null> {
  const response = await fetch(new URL(path, document.baseURI), {
    cache: 'no-store',
    ...init,
  })
  const text = await response.text()
  let body: unknown
  try {
    body = text === '' ? undefined : JSON.parse(text) as unknown
  } catch {
    throw new Error(`Host 返回了无法解析的响应（HTTP ${response.status}）`)
  }
  if (!response.ok) {
    const message = typeof (body as { error?: { message?: unknown } } | undefined)?.error?.message === 'string'
      ? (body as { error: { message: string } }).error.message
      : `请求失败（HTTP ${response.status}）`
    throw new Error(message)
  }
  return parseEnvelopeModel(body)
}

async function loadCatalogFrom(models: ModelsRemote): Promise<readonly ForkModelCatalogGroup[]> {
  const result = await models.catalog()
  if (!result.ok) {
    throw new Error(result.error.message ?? result.error.code ?? '读取模型目录失败')
  }
  return Array.isArray(result.value.groups) ? result.value.groups : []
}

/** 用 Host 路由和产品模型目录构建页面运行时。 */
export function createForkDefaultModelSettingsRuntime(models: ModelsRemote): ForkModelSettingsRuntime {
  return {
    loadModel: async () => await requestModel(`${ROUTE}/state`),
    saveModel: async (model) => await requestModel(`${ROUTE}/model`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model }),
    }),
    loadCatalog: async () => await loadCatalogFrom(models),
  }
}

/** 纯展示组件属性。 */
export interface ForkDefaultModelPageProps {
  readonly loading: boolean
  readonly saving: boolean
  readonly error: string | null
  readonly notice: string | null
  readonly groups: readonly ForkModelChoiceGroup[]
  readonly value: ForkModel | null
  readonly onSelect: (model: ForkModel | null) => void
  readonly onRetry: () => void
}

/** 设置页纯展示组件；状态和网络动作在 `createForkDefaultModelSettings`。 */
export function ForkDefaultModelPage(props: ForkDefaultModelPageProps): React.ReactElement {
  const selectedKey = props.value === null ? '' : forkModelKey(props.value)
  const blocked = props.loading || props.saving || (props.error !== null && props.groups.length === 0)
  const status = props.error !== null
    ? ''
    : props.saving
      ? '正在保存…'
      : props.loading
        ? '正在读取…'
        : props.notice ?? ''

  return React.createElement('div', { className: 'fdm-page' },
    React.createElement('div', { className: 'fdm-inner' },
      React.createElement('header', { className: 'fdm-head', key: 'head' },
        React.createElement('h1', { className: 'fdm-title' }, '子智能体分叉'),
        React.createElement('p', { className: 'fdm-desc' },
          '为 subagent_fork 单独指定默认模型；未指定时跟随 DSH 内置的「子智能体默认模型」。'),
      ),
      React.createElement('section', { className: 'fdm-card', key: 'card' },
        React.createElement('div', { className: 'fdm-field', key: 'field' },
          React.createElement('label', { className: 'fdm-label', htmlFor: 'dsm-fork-default-model' }, '子智能体分叉默认模型'),
          React.createElement('select', {
            id: 'dsm-fork-default-model',
            className: 'fdm-select',
            value: selectedKey,
            disabled: blocked,
            'aria-describedby': 'dsm-fork-default-hint',
            onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
              const key = event.target.value
              if (key === '') {
                props.onSelect(null)
                return
              }
              const next = findChoiceByKey(props.groups, key)
              if (next !== undefined) props.onSelect(next)
            },
          },
          React.createElement('option', { value: '' }, '跟随内置「子智能体默认模型」'),
          props.groups.map(group => React.createElement('optgroup', { key: group.id, label: group.label },
            group.choices.map(choice => React.createElement('option', {
              key: forkModelKey(choice),
              value: forkModelKey(choice),
            }, choice.label)),
          )),
          ),
          React.createElement('p', { className: 'fdm-hint', id: 'dsm-fork-default-hint' },
            props.loading
              ? '正在读取模型列表…'
              : '选择具体模型后，subagent_fork 的默认调用使用它；subagent 仍使用内置「子智能体默认模型」。'),
        ),
        React.createElement('div', { className: 'fdm-statusRow', key: 'status' },
          React.createElement('span', { className: 'fdm-status', role: 'status', 'aria-live': 'polite' }, status),
          React.createElement('button', {
            type: 'button',
            className: 'fdm-btn',
            disabled: props.saving || props.loading,
            onClick: props.onRetry,
          }, props.error !== null ? '重新读取' : '刷新模型列表'),
        ),
        props.error === null
          ? null
          : React.createElement('p', { className: 'fdm-error', role: 'alert', key: 'error' }, props.error),
      ),
      React.createElement('p', { className: 'fdm-foot', key: 'foot' },
        '修改后新建任务生效；已有会话保留启动时的预设版本。使用与父会话不同的模型时，fork 继承的历史需要重新计算 KV 缓存。'),
    ),
  )
}

interface PageState {
  readonly loading: boolean
  readonly saving: boolean
  readonly error: string | null
  readonly notice: string | null
  readonly catalog: readonly ForkModelCatalogGroup[]
  readonly groups: readonly ForkModelChoiceGroup[]
  readonly model: ForkModel | null
}

const INITIAL: PageState = {
  loading: true, saving: false, error: null, notice: null, catalog: [], groups: [], model: null,
}

/**
 * 构造带网络状态与保存动作的设置页组件。
 * @param runtime - 读取/保存模型和读取目录的运行时。
 * @returns 可注册进 `settings.section` 的 React 组件。
 */
export function createForkDefaultModelSettings(
  runtime: ForkModelSettingsRuntime,
): () => React.ReactElement {
  return function ForkDefaultModelSettings(): React.ReactElement {
    const [state, setState] = React.useState<PageState>(INITIAL)
    const [reload, setReload] = React.useState(0)
    const alive = React.useRef(true)

    React.useEffect(() => {
      alive.current = true
      return () => { alive.current = false }
    }, [])

    React.useEffect(() => {
      let cancelled = false
      setState(prev => ({ ...prev, loading: true, error: null, notice: null }))
      void Promise.all([runtime.loadModel(), runtime.loadCatalog()]).then(([model, catalog]) => {
        if (cancelled || !alive.current) return
        setState({
          loading: false,
          saving: false,
          error: null,
          notice: null,
          catalog,
          groups: buildForkModelChoices(catalog, model),
          model,
        })
      }).catch((error: unknown) => {
        if (cancelled || !alive.current) return
        setState(prev => ({ ...prev, loading: false, error: errorText(error) }))
      })
      return () => { cancelled = true }
    }, [runtime, reload])

    const save = React.useCallback((next: ForkModel | null): void => {
      const previous = state.model
      setState(prev => ({ ...prev, saving: true, error: null, notice: null }))
      void runtime.saveModel(next).then((saved) => {
        if (!alive.current) return
        setState(prev => ({
          ...prev,
          saving: false,
          model: saved,
          groups: buildForkModelChoices(prev.catalog, saved),
          notice: '已保存',
        }))
      }).catch((error: unknown) => {
        if (!alive.current) return
        setState(prev => ({ ...prev, saving: false, model: previous, error: errorText(error), notice: null }))
      })
    }, [runtime, state.model])

    return React.createElement(ForkDefaultModelPage, {
      loading: state.loading,
      saving: state.saving,
      error: state.error,
      notice: state.notice,
      groups: state.groups,
      value: state.model,
      onSelect: save,
      onRetry: () => { setReload(value => value + 1) },
    })
  }
}

/**
 * 在浏览器侧注册 Settings →「子智能体分叉」页。
 * @param ctx - 浏览器根上下文。
 */
export function installForkDefaultModelSettings(ctx: Context): void {
  const slots = lookup<SlotsService>(ctx, 'slots')
  if (slots === undefined) return

  ctx.effect(() => {
    const element = document.createElement('style')
    element.textContent = FORK_DEFAULT_MODEL_CSS
    document.head.appendChild(element)
    return () => { element.remove() }
  }, 'fork-default-model: stylesheet')

  ctx.inject(['slots', 'remote', 'remote:models'], (scope) => {
    const scopedSlots = lookup<SlotsService>(scope, 'slots')
    const models = lookup<ModelsRemote>(scope, 'remote:models')
    if (scopedSlots === undefined || models === undefined) return
    const Page = createForkDefaultModelSettings(createForkDefaultModelSettingsRuntime(models))
    scope.effect(() => scopedSlots.inject('settings.section', () => scopedSlots.register(
      { name: 'settings.section', id: 'fork-default-model', order: 55, label: '子智能体分叉' },
      Page,
    )), 'fork-default-model: settings section')
  })
}
