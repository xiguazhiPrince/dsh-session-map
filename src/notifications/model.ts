/**
 * 会话完成通知的纯逻辑：从 DSH 自带的会话状态表里识别「主会话从运行中
 * 变为结束」，生成通知文案，并定义偏好存储用的键与解析规则。
 *
 * 完成事件不直接读 `turn/end`，而是订阅产品的 `uiSession.sessionStatus`：
 * - `running`：主会话是否正在执行；
 * - `completionUnread`：Host 记录的未读完成；正在前台看着该会话时，状态表
 *   本身会把它隐藏，所以这里不用再重复判断页面焦点；
 * - `completionFailed`：这次未读完成是否以错误结束。
 *
 * 这样通知天然沿用产品「正在看着就不提醒」的语义，也不写会话日志。
 * 初始基线、手动标未读和子代理都不会触发通知。
 *
 * @module dsh-session-map/notifications/model
 */

/** 浏览器偏好存储键；值只有 `'true'` / `'false'`，默认关闭。 */
export const NOTIFICATIONS_ENABLED_KEY = 'dsh.session-map.notifications'

/** 运行结束后等待未读记录更新的时间；超时后迟到的未读不再提示。 */
export const PENDING_UNREAD_MS = 2000

/** 通知标题里会话名的最大长度（含省略号）。 */
export const NOTIFICATION_TITLE_MAX = 60

/** 产品会话状态表里本功能读取的三项。 */
export interface SessionStatusLike {
  /** 最近已知的运行状态；尚未建立时省略。 */
  readonly running: boolean | undefined
  /** Host 记录的未读完成；正在前台查看的会话不会置为 true。 */
  readonly completionUnread: boolean
  /** 这次未读完成是否以执行错误结束。 */
  readonly completionFailed: boolean
}

/** 某一次状态表快照：Session id → 状态。 */
export type SessionStatusSnapshot = ReadonlyMap<string, SessionStatusLike>

/** 会话列表行里本功能读取的字段。 */
export interface SessionRowLike {
  /** 人类可读的标题：持久化标题、项目名或会话 id 的回退。 */
  readonly displayTitle?: string | undefined
  /** 持久化日志标题，尚未生成时省略。 */
  readonly title?: string | undefined
  /** `subagent` 表示子代理会话，不单独通知。 */
  readonly origin?: string | undefined
}

/** 一次主会话完成。 */
export interface CompletionEvent {
  /** 完成的会话。 */
  readonly sessionId: string
  /** 通知里显示的会话标题（已截断）。 */
  readonly title: string
  /** 这次完成是否带执行错误。 */
  readonly failed: boolean
}

/** 状态表观察器的依赖。 */
export interface CompletionWatcherOptions {
  /** 收到一次需要提醒的完成。 */
  readonly onComplete: (event: CompletionEvent) => void
  /** 读取当前会话列表行，用来取标题与排除子代理。 */
  readonly rows: () => Readonly<Record<string, SessionRowLike | undefined>>
  /**
   * 安排一次延迟清理；返回取消函数。
   * 测试可替换成手动推进的定时器，默认使用 `setTimeout`。
   */
  readonly setTimer?: (callback: () => void, ms: number) => () => void
  /** 覆盖等待未读记录的时长，默认 {@link PENDING_UNREAD_MS}。 */
  readonly pendingMs?: number
}

/** 状态表观察器：喂入快照并产生完成事件。 */
export interface CompletionWatcher {
  /** 处理一次新的状态表快照。 */
  update(snapshot: SessionStatusSnapshot): void
  /** 丢弃所有未决状态与定时器；之后不再产生事件。 */
  dispose(): void
}

/**
 * 解析存储中的开关值。
 * @param stored - `localStorage.getItem` 的返回值。
 * @returns 只有明确写过 `'true'` 才算开启，其余一律关闭。
 */
export function enabledFromStored(stored: string | null): boolean {
  return stored === 'true'
}

/**
 * 会话标题：优先 `displayTitle`，再退回 `title`，都没有时用「会话」。
 * 过长时截断并追加省略号，避免系统通知被撑得难以阅读。
 * @param row - 会话列表行。
 * @returns 通知里使用的标题。
 */
export function sessionTitle(row: SessionRowLike | undefined): string {
  const raw = row?.displayTitle?.trim() || row?.title?.trim() || ''
  const title = raw === '' ? '会话' : raw
  if (title.length <= NOTIFICATION_TITLE_MAX) return title
  return `${title.slice(0, NOTIFICATION_TITLE_MAX - 1)}…`
}

/**
 * 一次完成的系统通知文案。
 * @param event - 完成事件。
 * @returns 通知标题与正文。
 */
export function notificationCopy(event: Pick<CompletionEvent, 'title' | 'failed'>): Readonly<{
  readonly title: string
  readonly body: string
}> {
  return event.failed
    ? { title: `执行出错 · ${event.title}`, body: '会话执行出错，点击查看。' }
    : { title: `任务完成 · ${event.title}`, body: '会话执行完成，点击查看。' }
}

/**
 * 创建完成观察器。
 *
 * 触发条件：同一个会话先被观察到 `running=true`，随后变为非运行；并且
 * 状态表给出 `completionUnread=true`。未读可能在运行结束之后才随读取记录
 * 到达，所以运行结束时未读仍为 false 会先等一小段窗口，窗口内收到未读就
 * 提醒，超时则丢弃——正在前台查看的会话会被状态表保持为已读，不会在稍后
 * 切走时补弹。
 *
 * `completionUnread` 先于 `running=false` 到达时，等运行结束那一步统一触发。
 * 初始快照里已有的运行状态只作为基线，不会触发通知。
 *
 * @param options - 回调、会话行来源与定时器。
 * @returns 观察器。
 */
export function createCompletionWatcher(options: CompletionWatcherOptions): CompletionWatcher {
  const pending = new Map<string, () => void>()
  const previousRunning = new Map<string, boolean | undefined>()
  const pendingMs = options.pendingMs ?? PENDING_UNREAD_MS
  const setTimer = options.setTimer ?? ((callback: () => void, ms: number) => {
    const timer = setTimeout(callback, ms)
    return () => { clearTimeout(timer) }
  })
  let disposed = false

  const clearPending = (sessionId: string): void => {
    const cancel = pending.get(sessionId)
    if (cancel === undefined) return
    pending.delete(sessionId)
    cancel()
  }

  const fire = (sessionId: string, status: SessionStatusLike): void => {
    clearPending(sessionId)
    const row = options.rows()[sessionId]
    if (row?.origin === 'subagent') return
    options.onComplete({
      sessionId,
      title: sessionTitle(row),
      failed: status.completionFailed,
    })
  }

  const waitForUnread = (sessionId: string): void => {
    if (pending.has(sessionId)) return
    let cancel: (() => void) | undefined
    const timer = setTimer(() => {
      if (cancel !== undefined && pending.get(sessionId) === cancel) pending.delete(sessionId)
    }, pendingMs)
    cancel = timer
    pending.set(sessionId, timer)
  }

  const update = (snapshot: SessionStatusSnapshot): void => {
    if (disposed) return
    for (const sessionId of [...previousRunning.keys()]) {
      if (snapshot.has(sessionId)) continue
      previousRunning.delete(sessionId)
      clearPending(sessionId)
    }
    for (const [sessionId, status] of snapshot) {
      const row = options.rows()[sessionId]
      const subagent = row?.origin === 'subagent'
      const wasRunning = previousRunning.get(sessionId) === true
      const running = status.running === true
      if (subagent) {
        clearPending(sessionId)
      } else if (wasRunning && !running) {
        if (status.completionUnread) fire(sessionId, status)
        else waitForUnread(sessionId)
      } else if (running) {
        // 新一轮执行开始，上一轮遗留的等待窗口作废。
        clearPending(sessionId)
      } else if (pending.has(sessionId) && status.completionUnread) {
        fire(sessionId, status)
      }
      previousRunning.set(sessionId, status.running)
    }
  }

  const dispose = (): void => {
    if (disposed) return
    disposed = true
    for (const cancel of pending.values()) cancel()
    pending.clear()
    previousRunning.clear()
  }

  return { update, dispose }
}
