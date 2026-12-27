/**
 * 独立 fork 默认模型的持久化：profile 目录下的 `fork-default-model.json`。
 *
 * 文件内容是 `null` 或 `{ "provider": "...", "model": "..." }`。Host 在启动
 * 时同步读取一次，之后通过目录监听感知手动编辑；设置页的保存走本模块的
 * 原子写入，并立即通知运行时重新应用到标准模式。
 *
 * @module dsh-session-map/fork-default-model/settings
 */
import { randomUUID } from 'node:crypto'
import { readFileSync, watch, type FSWatcher } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { errorMessage } from '../git-workspace/git'
import { parseForkModel, sameForkModel, type ForkModel } from './model'

/** 设置文件名，位于当前 profile 目录内。 */
export const FORK_DEFAULT_MODEL_FILE_NAME = 'fork-default-model.json'

/** 一个只读的模型来源，供 Host 运行时与设置页共享。 */
export interface ForkModelSource {
  /** 当前生效的独立 fork 模型，或 `null`。 */
  current(): ForkModel | null
  /** 订阅设置变化，返回取消订阅函数。 */
  subscribe(listener: () => void): () => void
}

/** fork 默认模型文件的绝对路径。 */
export function forkDefaultModelPath(profileDir: string): string {
  return join(profileDir, FORK_DEFAULT_MODEL_FILE_NAME)
}

/**
 * 解析 `fork-default-model.json` 的文本。
 * @param text - 文件内容。
 * @returns 规范化后的模型，或 `null`。
 */
export function parseForkDefaultModelDocument(text: string): ForkModel | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch (error) {
    throw new Error(`fork-default-model.json is not valid JSON: ${errorMessage(error)}`)
  }
  return parseForkModel(parsed, 'fork-default-model.json')
}

function isNotFound(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | null)?.code === 'ENOENT'
}

/** 当前 profile 的独立 fork 默认模型；设置页和运行时共用这一份内存镜像。 */
export class ForkModelStore implements ForkModelSource {
  private value: ForkModel | null = null
  private failure: string | null = null
  private readonly listeners = new Set<() => void>()

  constructor(readonly path: string) {}

  current(): ForkModel | null {
    return this.value
  }

  /** 最近一次读取或校验失败的说明；成功时清除。 */
  lastError(): string | null {
    return this.failure
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private commit(next: ForkModel | null, failure: string | null): void {
    const changed = !sameForkModel(this.value, next)
    this.value = next
    this.failure = failure
    if (changed) for (const listener of [...this.listeners]) listener()
  }

  /** 启动时同步读取。文件损坏时保留内置行为并记录错误，避免阻塞整个插件。 */
  loadSync(): void {
    try {
      this.commit(parseForkDefaultModelDocument(readFileSync(this.path, 'utf8')), null)
    } catch (error) {
      if (isNotFound(error)) {
        this.commit(null, null)
        return
      }
      this.failure = errorMessage(error)
    }
  }

  /** 从磁盘重新读取；文件不存在视为 `null`，损坏时抛错并保留上次的有效值。 */
  async reload(): Promise<void> {
    try {
      this.commit(parseForkDefaultModelDocument(await readFile(this.path, 'utf8')), null)
    } catch (error) {
      if (isNotFound(error)) {
        this.commit(null, null)
        return
      }
      const message = errorMessage(error)
      this.failure = message
      throw new Error(message)
    }
  }

  /** 原子写入并立即更新内存镜像。 */
  async save(model: ForkModel | null): Promise<void> {
    const next = parseForkModel(model, 'fork default model')
    const dir = dirname(this.path)
    await mkdir(dir, { recursive: true })
    const temp = join(dir, `.${basename(this.path)}.${process.pid}.${randomUUID()}.tmp`)
    await writeFile(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
    await rename(temp, this.path)
    this.commit(next, null)
  }

  /** 监听 profile 目录中目标文件的变化，返回停止监听的函数。 */
  watch(onError: (error: unknown) => void): () => void {
    let closed = false
    let chain: Promise<void> = Promise.resolve()
    let watcher: FSWatcher
    try {
      watcher = watch(dirname(this.path), { persistent: false }, (_event, filename) => {
        if (closed) return
        if (filename !== null && filename !== undefined && String(filename) !== basename(this.path)) return
        chain = chain.then(() => this.reload()).catch(onError)
      })
    } catch (error) {
      onError(error)
      return () => { closed = true }
    }
    return () => {
      closed = true
      watcher.close()
    }
  }
}
