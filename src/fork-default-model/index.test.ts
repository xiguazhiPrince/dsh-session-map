/**
 * Host 接线测试：标准模式在装载、重装、独立默认模型修改以及插件停用时，
 * `tool-subagent-fork` 的模型选择和默认模型都能同步到正确状态。
 *
 * @module dsh-session-map/fork-default-model/index.test
 */
import type { Context } from '@deepseek-ai/cordis'
import { describe, expect, it } from 'vitest'
import { installForkDefaultModel } from './index'
import type { ForkModel } from './model'
import type { ForkModelSource } from './settings'

interface FakeOptions {
  readonly id?: string
  config?: unknown
  [key: string]: unknown
}

interface FakeEntry {
  options: FakeOptions
  fiber?: unknown
  readonly updates: Array<{ config?: unknown }>
  update(options: { config?: unknown }): Promise<void>
}

type Listener = (entry: FakeEntry, next: () => unknown) => unknown

const FORK_MODEL: ForkModel = { provider: 'opencode-go', model: 'deepseek-v4.1-flash' }

function standardConfig(): Record<string, unknown> {
  return {
    id: 'standard',
    order: 1,
    plugins: [
      { id: 'persona', config: { prefix: 'You are a coding agent.' } },
      {
        id: 'delegation',
        name: 'cordis:group',
        group: true,
        config: [
          { id: 'tool-subagent', name: '@deepseek-ai/dsh-tool-subagent', config: { modelSelection: true, modelDiscovery: true } },
          { id: 'tool-subagent-fork', name: '@deepseek-ai/dsh-tool-subagent', config: { provider: 'fork', toolName: 'subagent_fork' } },
        ],
      },
    ],
  }
}

function forkConfigOf(config: unknown): Record<string, unknown> | undefined {
  if (typeof config !== 'object' || config === null) return undefined
  const plugins = (config as Record<string, unknown>).plugins
  if (!Array.isArray(plugins)) return undefined
  for (const plugin of plugins) {
    if (typeof plugin !== 'object' || plugin === null) continue
    if ((plugin as Record<string, unknown>).id === 'tool-subagent-fork') {
      const fork = (plugin as Record<string, unknown>).config
      return typeof fork === 'object' && fork !== null ? fork as Record<string, unknown> : undefined
    }
    if ((plugin as Record<string, unknown>).group === true) {
      const nested = (plugin as Record<string, unknown>).config
      if (!Array.isArray(nested)) continue
      for (const child of nested) {
        if (typeof child === 'object' && child !== null && (child as Record<string, unknown>).id === 'tool-subagent-fork') {
          const fork = (child as Record<string, unknown>).config
          return typeof fork === 'object' && fork !== null ? fork as Record<string, unknown> : undefined
        }
      }
    }
  }
  return undefined
}

function setup(initialModel: ForkModel | null = null) {
  const listeners = new Set<Listener>()
  const disposers: Array<() => unknown> = []
  const warnings: unknown[][] = []
  const sourceListeners = new Set<() => void>()
  let model = initialModel
  const source: ForkModelSource = {
    current: () => model,
    subscribe: (listener) => {
      sourceListeners.add(listener)
      return () => { sourceListeners.delete(listener) }
    },
  }
  const setModel = (next: ForkModel | null): void => {
    model = next
    for (const listener of [...sourceListeners]) listener()
  }

  const entries: FakeEntry[] = []
  const makeEntry = (id: string, config: unknown, active = true): FakeEntry => {
    const entry: FakeEntry = {
      options: { id, config },
      ...(active ? { fiber: {} } : {}),
      updates: [],
      async update(next) {
        entry.updates.push(next)
        if (Object.hasOwn(next, 'config')) entry.options.config = next.config
        for (const listener of [...listeners]) listener(entry, () => undefined)
      },
    }
    return entry
  }

  const loader = { entries: () => entries }
  const scope: Record<string, unknown> = {
    get: (name: string) => name === 'loader' ? loader : undefined,
    inject: (_deps: string[], callback: (inner: unknown) => void) => callback(scope),
    logger: () => ({ warn: (...args: unknown[]) => { warnings.push(args) } }),
    effect: (callback: () => unknown) => {
      const result = callback()
      if (typeof result === 'function') disposers.push(result as () => unknown)
      return result
    },
    on: (_event: string, listener: Listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }

  const dispose = async (): Promise<void> => {
    for (const disposer of disposers.reverse()) await disposer()
  }

  return { ctx: scope as unknown as Context, entries, listeners, warnings, makeEntry, dispose, setModel, source }
}

const flush = (): Promise<void> => new Promise(resolve => setImmediate(resolve))

describe('installForkDefaultModel', () => {
  it('没有独立模型时开启模型选择，其它行不变，停用后恢复原始配置', async () => {
    const harness = setup()
    const original = standardConfig()
    const standard = harness.makeEntry('preset-standard', original)
    const other = harness.makeEntry('other-row', { plugins: [{ id: 'tool-subagent-fork', config: {} }] })
    harness.entries.push(standard, other)

    installForkDefaultModel(harness.ctx, harness.source)
    await flush()

    expect(forkConfigOf(standard.options.config)).toEqual({ provider: 'fork', toolName: 'subagent_fork', modelSelection: true })
    expect(standard.updates).toHaveLength(1)
    expect(original).toEqual(standardConfig())
    expect(other.options.config).toEqual({ plugins: [{ id: 'tool-subagent-fork', config: {} }] })
    expect(other.updates).toHaveLength(0)

    await harness.dispose()
    expect(standard.options.config).toEqual(standardConfig())
    expect(forkConfigOf(standard.options.config)).toEqual({ provider: 'fork', toolName: 'subagent_fork' })
  })

  it('启动时已有独立模型，会写入 agentOptions.provider/model；停用后恢复原始配置', async () => {
    const harness = setup(FORK_MODEL)
    const standard = harness.makeEntry('preset-standard', standardConfig())
    harness.entries.push(standard)

    installForkDefaultModel(harness.ctx, harness.source)
    await flush()

    expect(forkConfigOf(standard.options.config)).toEqual({
      provider: 'fork', toolName: 'subagent_fork', modelSelection: true,
      agentOptions: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
    })

    await harness.dispose()
    expect(standard.options.config).toEqual(standardConfig())
  })

  it('独立模型变化时立即重新应用，清空后回到只开启模型选择', async () => {
    const harness = setup()
    const standard = harness.makeEntry('preset-standard', standardConfig())
    harness.entries.push(standard)

    installForkDefaultModel(harness.ctx, harness.source)
    await flush()
    expect(forkConfigOf(standard.options.config)?.agentOptions).toBeUndefined()

    harness.setModel(FORK_MODEL)
    await flush()
    expect(forkConfigOf(standard.options.config)?.agentOptions).toEqual({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' })

    harness.setModel({ provider: 'deepseek-official', model: 'deepseek-flash' })
    await flush()
    expect(forkConfigOf(standard.options.config)?.agentOptions).toEqual({ provider: 'deepseek-official', model: 'deepseek-flash' })

    harness.setModel(null)
    await flush()
    expect(forkConfigOf(standard.options.config)).toEqual({
      provider: 'fork', toolName: 'subagent_fork', modelSelection: true,
    })

    await harness.dispose()
    expect(standard.options.config).toEqual(standardConfig())
  })

  it('Loader 重新从 bundle 取回原始标准模式时按当前独立模型再次拦截', async () => {
    const harness = setup(FORK_MODEL)
    const standard = harness.makeEntry('preset-standard', standardConfig())
    harness.entries.push(standard)

    installForkDefaultModel(harness.ctx, harness.source)
    await flush()
    expect(forkConfigOf(standard.options.config)?.modelSelection).toBe(true)

    await standard.update({ config: standardConfig() })
    expect(forkConfigOf(standard.options.config)?.agentOptions).toEqual({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' })

    await harness.dispose()
    expect(standard.options.config).toEqual(standardConfig())
  })

  it('标准模式晚于本插件创建时，创建阶段也会被改写并在停用时恢复', async () => {
    const harness = setup(FORK_MODEL)
    installForkDefaultModel(harness.ctx, harness.source)
    await flush()
    expect(harness.listeners.size).toBe(1)

    const standard = harness.makeEntry('preset-standard', standardConfig(), false)
    harness.entries.push(standard)
    await standard.update({ config: standardConfig() })
    expect(forkConfigOf(standard.options.config)?.agentOptions).toEqual({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' })
    standard.fiber = {}

    await harness.dispose()
    expect(standard.options.config).toEqual(standardConfig())
  })

  it('标准模式没有 tool-subagent-fork 时只警告一次，不改动任何内容', async () => {
    const harness = setup()
    const original = { id: 'standard', plugins: [{ id: 'persona' }] }
    const standard = harness.makeEntry('preset-standard', original)
    harness.entries.push(standard)

    installForkDefaultModel(harness.ctx, harness.source)
    await flush()
    await standard.update({ config: { id: 'standard', plugins: [{ id: 'persona' }] } })
    await standard.update({ config: { id: 'standard', plugins: [{ id: 'persona' }] } })

    expect(standard.updates).toHaveLength(2)
    expect(standard.options.config).toEqual({ id: 'standard', plugins: [{ id: 'persona' }] })
    expect(harness.warnings).toHaveLength(1)
    expect(String(harness.warnings[0]?.[0])).toContain('no tool-subagent-fork')
  })

  it('标准模式已被移除时不向旧条目恢复配置，停用后不再响应模型变化', async () => {
    const harness = setup()
    const standard = harness.makeEntry('preset-standard', standardConfig())
    harness.entries.push(standard)
    installForkDefaultModel(harness.ctx, harness.source)
    await flush()
    const updateCount = standard.updates.length

    harness.entries.length = 0
    await harness.dispose()
    expect(standard.updates).toHaveLength(updateCount)
    expect(forkConfigOf(standard.options.config)?.modelSelection).toBe(true)

    harness.setModel(FORK_MODEL)
    await flush()
    expect(standard.updates).toHaveLength(updateCount)
  })
})
