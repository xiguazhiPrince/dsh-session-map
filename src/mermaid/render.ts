/**
 * Mermaid 渲染器：懒加载、串行渲染、按源码与主题缓存。
 *
 * mermaid 本体约 7 MB（未压缩），不能塞进每次页面启动都要加载的 client.js；它单独
 * 打成一个 `client.mermaid.js` 分块，第一次点「图表预览」时才通过模块加载器的
 * `require.async` 取回。加载、初始化与渲染都走同一个串行队列：mermaid 的
 * `initialize` 是全局配置，并发渲染不同主题的图会互相覆盖。
 *
 * @module dsh-session-map/mermaid/render
 */

/** mermaid 初始化配置里本功能用到的字段。 */
export interface MermaidInitializeConfig {
  readonly startOnLoad: boolean
  readonly securityLevel: 'strict'
  readonly suppressErrorRendering: boolean
  readonly theme: 'default' | 'dark'
  readonly fontFamily?: string
}

/** 本功能用到的 mermaid 最小接口。 */
export interface MermaidApi {
  initialize(config: MermaidInitializeConfig): void
  render(id: string, text: string): Promise<{ readonly svg: string }>
}

/** 懒加载 mermaid 模块。 */
export type MermaidLoader = () => Promise<MermaidApi>

/** 浏览器模块加载器提供的 `require`（只声明本功能用到的异步分块能力）。 */
interface AsyncRequire {
  (spec: string): unknown
  async(spec: string): Promise<unknown>
}

declare const require: AsyncRequire

/** 缓存上限：图表源码通常不多，封顶避免长期会话里无限增长。 */
const CACHE_LIMIT = 64

/** 当前正在加载的 mermaid 模块；失败后清空以便重试。 */
let mermaidPromise: Promise<MermaidApi> | undefined

/** 把任意异常转成可展示的一行文本。 */
export function errorMessageOf(error: unknown): string {
  if (error instanceof Error) return error.message.trim() === '' ? '未知错误' : error.message
  if (typeof error === 'string') return error.trim() === '' ? '未知错误' : error
  if (error === null || error === undefined) return '未知错误'
  const text = String(error)
  return text === '' ? '未知错误' : text
}

/** 校验懒加载回来的模块确实带有 mermaid 接口。 */
function asMermaidApi(value: unknown): MermaidApi {
  if (value === null || typeof value !== 'object') throw new Error('mermaid 模块导出为空')
  const candidate = value as Partial<MermaidApi>
  if (typeof candidate.initialize !== 'function' || typeof candidate.render !== 'function') {
    throw new Error('mermaid 模块缺少 initialize / render 接口')
  }
  return candidate as MermaidApi
}

/**
 * 加载 mermaid 分块。
 * @returns mermaid 接口；加载失败时清掉缓存，下一次点击可重试。
 */
export function loadMermaidApi(): Promise<MermaidApi> {
  if (mermaidPromise !== undefined) return mermaidPromise
  const loading = (async () => {
    if (typeof require !== 'function' || typeof require.async !== 'function') {
      throw new Error('当前环境没有可用的模块加载器，无法加载 mermaid')
    }
    const loaded = await require.async('./client.mermaid.js')
    const exported = loaded !== null && typeof loaded === 'object' && 'default' in loaded
      ? (loaded as { readonly default?: unknown }).default
      : loaded
    return asMermaidApi(exported)
  })()
  mermaidPromise = loading
  void loading.catch(() => {
    if (mermaidPromise === loading) mermaidPromise = undefined
  })
  return loading
}

/** 缓存里的一份 SVG 及它渲染时使用的 mermaid id。 */
interface CachedDiagram {
  readonly svg: string
  readonly id: string
}

/**
 * 造一个渲染函数；测试可注入假的 mermaid 加载器。
 * @param load - 返回 mermaid 接口的加载函数。
 * @returns `(code, dark) => Promise<svg>`。
 */
export function createMermaidRenderer(load: MermaidLoader): (code: string, dark: boolean) => Promise<string> {
  const cache = new Map<string, CachedDiagram>()
  let queue: Promise<void> = Promise.resolve()
  let sequence = 0

  const nextId = (): string => `dsm-mermaid-${++sequence}`

  // 同一份源码 + 主题可能同时出现在两个位置；复用缓存时换一个根 id，避免页面上出现重复 id。
  const renameId = (diagram: CachedDiagram): string => {
    const id = nextId()
    return diagram.id === id ? diagram.svg : diagram.svg.split(diagram.id).join(id)
  }

  const remember = (key: string, diagram: CachedDiagram): void => {
    cache.set(key, diagram)
    if (cache.size <= CACHE_LIMIT) return
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }

  return (code: string, dark: boolean): Promise<string> => {
    const key = `${dark ? 'dark' : 'light'}\u0000${code}`
    const cached = cache.get(key)
    if (cached !== undefined) return Promise.resolve(renameId(cached))
    const run = queue.then(async () => {
      const again = cache.get(key)
      if (again !== undefined) return renameId(again)
      const api = await load()
      api.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        theme: dark ? 'dark' : 'default',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      })
      const id = nextId()
      const result = await api.render(id, code)
      remember(key, { svg: result.svg, id })
      return result.svg
    })
    queue = run.then(() => undefined, () => undefined)
    return run
  }
}

/** 默认渲染函数：懒加载真实 mermaid。 */
export const renderMermaidDiagram = createMermaidRenderer(loadMermaidApi)
