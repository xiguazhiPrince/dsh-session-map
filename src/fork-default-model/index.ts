/**
 * 让内置标准模式的 `subagent_fork` 跟随独立默认模型或「默认子智能体模型」。
 *
 * 这是 `dsh-session-map` 主 Host 插件在启动时安装的能力。它不改 profile
 * 的插件配置，也不复制内置标准模式：每当 Loader 装入或重组
 * `preset-standard` 时，在 `loader/patch-context` 阶段把内存中的
 * `tool-subagent-fork` 打开 `modelSelection`，并按当前配置写入只作用于 fork
 * 的 `agentOptions.provider/model`。设置变化时重新应用；dsh-session-map 被
 * 停用时把之前改过的行恢复为原配置。
 *
 * @module dsh-session-map/fork-default-model
 */
import type { Context } from '@deepseek-ai/cordis'
import { isDeepStrictEqual } from 'node:util'
import { applyForkModelSelection, type ConfigRecord, type ForkModel } from './model'
import type { ForkModelSource } from './settings'

/** Loader 中标准模式声明行的 id。 */
const STANDARD_ENTRY_ID = 'preset-standard'

interface LoaderEntryLike {
  options: {
    readonly id?: string
    config?: unknown
    readonly [key: string]: unknown
  }
  readonly fiber?: unknown
  update(options: { config?: unknown }): Promise<void>
}

interface LoaderLike {
  entries(): Iterable<LoaderEntryLike>
}

interface LoaderEventScope {
  on(event: string, listener: (entry: LoaderEntryLike, next: () => unknown) => unknown): () => void
}

interface ServiceLocator {
  get(name: string): unknown
}

interface AppliedState {
  readonly original: ConfigRecord
  readonly applied: ConfigRecord
}

function isRecord(value: unknown): value is ConfigRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function lookup<T>(scope: Context, name: string): T | undefined {
  return (scope as unknown as ServiceLocator).get(name) as T | undefined
}

/**
 * 装入标准模式拦截器。
 * @param ctx - Host 插件上下文。
 * @param source - 独立 fork 默认模型的内存来源。
 */
export function installForkDefaultModel(ctx: Context, source: ForkModelSource): void {
  ctx.inject(['loader'], (scope) => {
    const loader = lookup<LoaderLike>(scope, 'loader')
    if (loader === undefined) return
    const log = scope.logger('fork-default-model')
    const states = new Map<LoaderEntryLike, AppliedState>()
    let active = true
    let warnedMissing = false

    const warnMissing = (): void => {
      if (warnedMissing) return
      warnedMissing = true
      log.warn('standard preset has no tool-subagent-fork row; subagent_fork keeps inheriting the parent model')
    }

    const writeEntry = async (entry: LoaderEntryLike, next: ConfigRecord): Promise<void> => {
      if (entry.fiber === undefined) entry.options.config = next
      else await entry.update({ config: next })
    }

    /** 把一份当前原始配置按现在的 fork 默认模型同步到 Loader 条目。 */
    const applyToEntry = async (entry: LoaderEntryLike): Promise<void> => {
      if (!active || entry.options.id !== STANDARD_ENTRY_ID) return
      const current = entry.options.config
      if (!isRecord(current)) return
      const existing = states.get(entry)

      if (existing !== undefined && existing.applied === current) {
        const desired = applyForkModelSelection(existing.original, source.current())
        if (!desired.found) {
          warnMissing()
          states.delete(entry)
          await writeEntry(entry, existing.original)
          return
        }
        if (!desired.changed) {
          states.delete(entry)
          await writeEntry(entry, existing.original)
          return
        }
        if (isDeepStrictEqual(desired.config, existing.applied)) return
        states.set(entry, { original: existing.original, applied: desired.config })
        await writeEntry(entry, desired.config)
        return
      }

      const desired = applyForkModelSelection(current, source.current())
      if (!desired.found) {
        warnMissing()
        states.delete(entry)
        return
      }
      if (!desired.changed) {
        states.delete(entry)
        return
      }
      states.set(entry, { original: structuredClone(current), applied: desired.config })
      await writeEntry(entry, desired.config)
    }

    const syncAll = async (): Promise<void> => {
      for (const entry of loader.entries()) {
        if (entry.options.id === STANDARD_ENTRY_ID) await applyToEntry(entry)
      }
    }

    let chain: Promise<void> = Promise.resolve()
    const scheduleSync = (): void => {
      chain = chain.then(syncAll).catch((error: unknown) => {
        log.warn('could not apply the fork default model to the standard preset', error)
      })
    }

    const listener = (entry: LoaderEntryLike, next: () => unknown): unknown => {
      if (active && entry.options.id === STANDARD_ENTRY_ID) {
        const current = entry.options.config
        if (isRecord(current)) {
          const existing = states.get(entry)
          if (!(existing !== undefined && existing.applied === current)) {
            const desired = applyForkModelSelection(current, source.current())
            if (!desired.found) {
              warnMissing()
              states.delete(entry)
            } else if (desired.changed) {
              states.set(entry, { original: structuredClone(current), applied: desired.config })
              entry.options.config = desired.config
            } else {
              states.delete(entry)
            }
          }
        }
      }
      return next()
    }

    scope.effect(() => {
      const off = (scope as unknown as LoaderEventScope).on('loader/patch-context', listener)
      const unsubscribe = source.subscribe(scheduleSync)
      scheduleSync()
      return async () => {
        active = false
        off()
        unsubscribe()
        await chain
        const live = new Set(loader.entries())
        for (const [entry, state] of states) {
          if (!live.has(entry)) continue
          if (entry.options.config !== state.applied) continue
          await entry.update({ config: state.original })
        }
        states.clear()
      }
    }, 'fork-default-model: standard preset interception')
  })
}
