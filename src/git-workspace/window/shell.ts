/**
 * The Git tool window shell: workspace picker, tabs, polling, selection and the
 * three panes. It is a `main` panel component, so it receives the framework's
 * `useWorkspaces` / `useSessions` hooks as props and has no session of its own.
 *
 * The shell is a factory over a {@link GitWindowApi} so the SSR smoke test can
 * render it with fixtures instead of the network.
 *
 * @module dsh-session-map/git-workspace/window/shell
 */
import * as React from 'react'
import type { CommandReceipt, CommitDetail, DiffView, FileChange, GitJobView, HeadState, RepoSnapshot, BranchRef, PushPreview } from '../git-types'
import type { GitAction } from '../git-actions'
import { parseUnifiedDiff } from '../git-parse'
import { computeGraph } from './lanes'
import { BranchTree, DetailPane, LogList, formatWhen, mergeCommitFiles } from './log'
import { BranchDialog, type BranchPrompt } from './branch'
import { ForcePushDialog, ResetDialog, TagDeleteDialog, TagDialog, type ResetMode } from './history'
import { UpdateDialog, readUpdateMode, writeUpdateMode, type UpdateMode } from './update-dialog'
import { PushDialog } from './push-dialog'
import { CommitPane } from './commit'
import { ConsolePane } from './console'
import { CSS } from './css'
import { GitPanelIcon, FetchIcon, PushIcon, RefreshIcon } from './icons'
import { gitHeaderMode, logPaneMode, type LogPaneMode } from './log-layout'
import { useElementWidth } from '../../ui/measure'
import {
  GitApiError,
  isAbortError,
  type DiffResult,
  type GitWindowApi,
  type LogRequest,
} from './runtime'
import { ErrorBanner, NoRepo } from './feedback'
import { WorktreeBadge } from './worktree-badge'

/** Browser-local key remembering the panel is open across reloads. */
export const PANEL_OPEN_KEY = 'dsh.git-window.panelOpen'
/** Browser-local key remembering the last workspace. */
export const WORKSPACE_KEY = 'dsh.git-window.workspaceId'
/** Browser-local key remembering the active tab. */
export const TAB_KEY = 'dsh.git-window.tab'

/** The Workspace row fields this panel reads. */
export interface WorkspaceItemLike {
  readonly workspaceId: string
  readonly title: string
  readonly path: string
  readonly sessionIds: readonly string[]
}

/** The Workspace snapshot shape the framework hook exposes. */
export interface WorkspaceSnapshotLike {
  readonly items: readonly WorkspaceItemLike[]
}

/** The Session snapshot fields this panel reads. */
export interface SessionsSnapshotLike {
  readonly current?: string | undefined
}

/** Props the slot injects into a main-panel component. */
export interface GitPanelProps {
  readonly useWorkspaces: <T>(selector: (state: WorkspaceSnapshotLike) => T) => T
  readonly useSessions: <T>(selector: (state: SessionsSnapshotLike) => T) => T
  /**
   * 面板宽度的指定值，只给测试与排版审计用；宿主不会传它，正常运行时按真实测量。
   */
  readonly width?: number
}

/** Read one browser-local string. */
function readStored(key: string): string | null {
  if (typeof localStorage === 'undefined') return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Write one browser-local string; denial is not an error. */
function writeStored(key: string, value: string): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be denied (private mode, blocked site data); the panel still works.
  }
}

/** Normalize one unknown failure into the API error shape. */
function toApiError(error: unknown): GitApiError {
  if (error instanceof GitApiError) return error
  return new GitApiError('internal', error instanceof Error ? error.message : String(error))
}
/** Stable selector for the Workspace rows. */
function selectItems(state: WorkspaceSnapshotLike): readonly WorkspaceItemLike[] {
  return state.items
}

/** Stable selector for the current Session id. */
function selectCurrent(state: SessionsSnapshotLike): string | undefined {
  return state.current
}

/** Every command receipt the console keeps. */
const MAX_CONSOLE_ROWS = 300

/** Browser-local key for the log tab's column widths. */
export const LOG_COLUMNS_KEY = 'dsh.git-window.logColumns'
/** Width bounds for the branch tree and the commit-detail column. */
const TREE_WIDTH_MIN = 180
const TREE_WIDTH_MAX = 420
const DETAIL_WIDTH_MIN = 260
const DETAIL_WIDTH_MAX = 640

/** The two adjustable log columns. */
interface LogColumns {
  readonly tree: number
  readonly detail: number
}

/** Clamp one column width into its allowed range. */
function clampWidth(value: number, min: number, max: number): number {
  return Math.min(Math.max(min, Math.round(value)), max)
}

/** Read the saved column widths, falling back to the historical defaults. */
function readLogColumns(): LogColumns {
  const fallback: LogColumns = { tree: 260, detail: 380 }
  const raw = readStored(LOG_COLUMNS_KEY)
  if (raw === null) return fallback
  try {
    const parsed = JSON.parse(raw) as { readonly tree?: unknown; readonly detail?: unknown }
    return {
      tree: typeof parsed.tree === 'number' ? clampWidth(parsed.tree, TREE_WIDTH_MIN, TREE_WIDTH_MAX) : fallback.tree,
      detail: typeof parsed.detail === 'number' ? clampWidth(parsed.detail, DETAIL_WIDTH_MIN, DETAIL_WIDTH_MAX) : fallback.detail,
    }
  } catch {
    return fallback
  }
}

/** Poll interval while the tab is visible and focused. */
const POLL_VISIBLE_MS = 3_000
/** Poll interval after the panel has been hidden for a while. */
const POLL_HIDDEN_MS = 10_000

/** One log page held by the shell. */
interface LogState {
  readonly commits: readonly import('../git-types').CommitRow[]
  readonly hasMore: boolean
}

/** Build the panel component over one runtime. */
export function createGitPanel(runtime: GitWindowApi): (props: GitPanelProps) => React.ReactElement {
  return function GitPanel(props: GitPanelProps): React.ReactElement {
    const useWorkspaces = props.useWorkspaces
    const useSessions = props.useSessions
    const items = typeof useWorkspaces === 'function' ? useWorkspaces(selectItems) : []
    const current = typeof useSessions === 'function' ? useSessions(selectCurrent) : undefined

    const [choice, setChoice] = React.useState<string | null>(() => readStored(WORKSPACE_KEY))
    const [tab, setTab] = React.useState<'commit' | 'log' | 'console'>(() => {
      const stored = readStored(TAB_KEY)
      return stored === 'console' || stored === 'commit' ? stored : 'log'
    })
    const [refreshKey, setRefreshKey] = React.useState(0)
    const [snapshot, setSnapshot] = React.useState<RepoSnapshot | null>(null)
    const [snapshotError, setSnapshotError] = React.useState<GitApiError | null>(null)
    const [snapshotLoading, setSnapshotLoading] = React.useState(false)
    const [branchFilter, setBranchFilter] = React.useState<string | null>(null)
    const [queryInput, setQueryInput] = React.useState('')
    const [query, setQuery] = React.useState('')
    const [log, setLog] = React.useState<LogState>({ commits: [], hasMore: false })
    const [logLoading, setLogLoading] = React.useState(false)
    const [logLoadingMore, setLogLoadingMore] = React.useState(false)
    const [logError, setLogError] = React.useState<GitApiError | null>(null)
    const [selectedHash, setSelectedHash] = React.useState<string | null>(null)
    const [selectedOids, setSelectedOids] = React.useState<readonly string[]>([])
    const [mergedFiles, setMergedFiles] = React.useState<readonly FileChange[] | null>(null)
    const [multiDetails, setMultiDetails] = React.useState<ReadonlyMap<string, CommitDetail> | null>(null)
    const [diffRange, setDiffRange] = React.useState<{ readonly from: string; readonly to: string; readonly file: string } | null>(null)
    const pendingFileRef = React.useRef<string | null>(null)
    const [detail, setDetail] = React.useState<CommitDetail | null>(null)
    const [detailLoading, setDetailLoading] = React.useState(false)
    const [detailError, setDetailError] = React.useState<GitApiError | null>(null)
    const [selectedFile, setSelectedFile] = React.useState<string | null>(null)
    const [diff, setDiff] = React.useState<DiffView | null>(null)
    const [diffLoading, setDiffLoading] = React.useState(false)
    const [diffError, setDiffError] = React.useState<GitApiError | null>(null)
    const [commands, setCommands] = React.useState<readonly CommandReceipt[]>([])
    const [actionError, setActionError] = React.useState<GitApiError | null>(null)
    const [branchPrompt, setBranchPrompt] = React.useState<BranchPrompt | null>(null)
    const [branchValue, setBranchValue] = React.useState('')
    const [branchForce, setBranchForce] = React.useState(false)
    const [branchBusy, setBranchBusy] = React.useState(false)
    const [branchError, setBranchError] = React.useState<GitApiError | null>(null)
    const [job, setJob] = React.useState<GitJobView | null>(null)
    const [jobBusy, setJobBusy] = React.useState(false)
    const [resetTarget, setResetTarget] = React.useState<string | null>(null)
    const [resetMode, setResetMode] = React.useState<ResetMode>('mixed')
    const [resetBusy, setResetBusy] = React.useState(false)
    const [resetError, setResetError] = React.useState<GitApiError | null>(null)
    const [tagTarget, setTagTarget] = React.useState<string | null>(null)
    const [tagName, setTagName] = React.useState('')
    const [tagBusy, setTagBusy] = React.useState(false)
    const [tagError, setTagError] = React.useState<GitApiError | null>(null)
    const [tagDeleteTarget, setTagDeleteTarget] = React.useState<string | null>(null)
    const [tagDeleteBusy, setTagDeleteBusy] = React.useState(false)
    const [tagDeleteError, setTagDeleteError] = React.useState<GitApiError | null>(null)
    const [forcePushTarget, setForcePushTarget] = React.useState<string | null>(null)
    const [forcePushBusy, setForcePushBusy] = React.useState(false)
    const [forcePushError, setForcePushError] = React.useState<GitApiError | null>(null)
    const [updateDialog, setUpdateDialog] = React.useState<{ readonly mode: UpdateMode } | null>(null)
    const [pushOpen, setPushOpen] = React.useState(false)
    const [pushPreview, setPushPreview] = React.useState<PushPreview | null>(null)
    const [pushPreviewLoading, setPushPreviewLoading] = React.useState(false)
    const [pushPreviewError, setPushPreviewError] = React.useState<string | null>(null)
    const [pushForce, setPushForce] = React.useState(false)
    const [logColumns, setLogColumns] = React.useState<LogColumns>(() => readLogColumns())
    const logColumnsRef = React.useRef(logColumns)
    logColumnsRef.current = logColumns
    // 面板宽度决定日志页的栏数与头部密度，不跟视口走。
    const measured = useElementWidth(props.width)
    const paneMode: LogPaneMode = logPaneMode(measured.width)
    const compactHeader = gitHeaderMode(measured.width) === 'compact'
    // 窄档里分支树与提交详情各自占满面板，同一时刻只开一个。
    const [overlay, setOverlay] = React.useState<'tree' | 'detail' | null>(null)
    const columnDrag = React.useRef<{ readonly kind: 'tree' | 'detail'; readonly startX: number; readonly base: number } | null>(null)

    React.useEffect(() => {
      const move = (event: PointerEvent): void => {
        const drag = columnDrag.current
        if (drag === null) return
        const delta = event.clientX - drag.startX
        setLogColumns(previous => drag.kind === 'tree'
          ? { ...previous, tree: clampWidth(drag.base + delta, TREE_WIDTH_MIN, TREE_WIDTH_MAX) }
          : { ...previous, detail: clampWidth(drag.base - delta, DETAIL_WIDTH_MIN, DETAIL_WIDTH_MAX) })
      }
      const up = (): void => {
        if (columnDrag.current === null) return
        columnDrag.current = null
        document.body.style.userSelect = ''
        writeStored(LOG_COLUMNS_KEY, JSON.stringify(logColumnsRef.current))
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      return () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        document.body.style.userSelect = ''
      }
    }, [])

    const startColumnDrag = (kind: 'tree' | 'detail', event: React.PointerEvent): void => {
      event.preventDefault()
      document.body.style.userSelect = 'none'
      columnDrag.current = {
        kind,
        startX: event.clientX,
        base: kind === 'tree' ? logColumns.tree : logColumns.detail,
      }
    }

    const remembered = readStored(WORKSPACE_KEY)
    const candidate = items.find(item => item.workspaceId === choice)
      ?? items.find(item => item.workspaceId === remembered)
      ?? items.find(item => current !== undefined && item.sessionIds.includes(current))
      ?? items[0]
    const workspaceId = candidate?.workspaceId ?? null
    const upstreamRef = snapshot?.head.upstream?.ref ?? null
    const upstreamOid = upstreamRef === null
      ? null
      : snapshot?.branches.find(branch => branch.type === 'remote' && (branch.ref === upstreamRef || branch.name === upstreamRef || upstreamRef.endsWith('/' + branch.name)))?.oid ?? null

    // Several selected commits: merge their file lists for the detail column.
    React.useEffect(() => {
      if (workspaceId === null || selectedOids.length <= 1) {
        setMergedFiles(null)
        setMultiDetails(null)
        return undefined
      }
      let cancelled = false
      void Promise.all(selectedOids.map(async (oid) => {
        try {
          return { oid, detail: (await runtime.commit(workspaceId, oid)).commit }
        } catch {
          return { oid, detail: null }
        }
      })).then((entries) => {
        if (cancelled) return
        const map = new Map<string, CommitDetail>()
        for (const entry of entries) {
          if (entry.detail !== null) map.set(entry.oid, entry.detail)
        }
        setMultiDetails(map)
        setMergedFiles(mergeCommitFiles([...map.values()].map(detail => detail.files)))
      })
      return () => { cancelled = true }
    }, [selectedOids, workspaceId])

    // Changing the selection returns the diff to the normal single-commit flow.
    React.useEffect(() => {
      setDiffRange(null)
    }, [selectedOids])

    /** Pick the selected commit that contains a merged-view file, then load its diff. */
    const selectMergedFile = (path: string): void => {
      const candidates = log.commits.filter(row => selectedOids.includes(row.oid)
        && multiDetails?.get(row.oid)?.files.some(file => file.path === path) === true)
      if (candidates.length === 0) return
      const latest = candidates[0] as typeof candidates[number]
      const earliest = candidates[candidates.length - 1] as typeof candidates[number]
      const earliestParents = multiDetails?.get(earliest.oid)?.parents ?? []
      const firstParent = earliestParents[0] ?? '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
      setSelectedFile(path)
      setDiffRange({ from: firstParent, to: latest.oid, file: path })
    }

    const appendCommands = React.useCallback((incoming: readonly CommandReceipt[]): void => {
      if (incoming.length === 0) return
      setCommands(previous => [...previous, ...incoming].slice(-MAX_CONSOLE_ROWS))
    }, [])

    // Net diff for a file changed across several selected commits.
    React.useEffect(() => {
      if (workspaceId === null || diffRange === null) return undefined
      let stopped = false
      const controller = new AbortController()
      setDiffLoading(true)
      runtime.diff({
        workspaceId,
        hash: diffRange.to,
        from: diffRange.from,
        file: diffRange.file,
        context: 3,
      }, controller.signal).then((result: DiffResult) => {
        if (stopped) return
        setDiff(parseUnifiedDiff(result.patch, diffRange.file, result.truncated))
        setDiffError(null)
        appendCommands(result.commands)
      }).catch((error: unknown) => {
        if (stopped || isAbortError(error)) return
        setDiffError(toApiError(error))
      }).finally(() => {
        if (!stopped) setDiffLoading(false)
      })
      return () => {
        stopped = true
        controller.abort()
      }
    }, [workspaceId, diffRange, appendCommands])

    const retry = React.useCallback((): void => {
      setSnapshotError(null)
      setLogError(null)
      setDetailError(null)
      setDiffError(null)
      setActionError(null)
      setBranchError(null)
      setRefreshKey(key => key + 1)
    }, [])

    /** Check out one local branch and refresh both history views. */
    const checkoutBranch = async (ref: string): Promise<void> => {
      if (workspaceId === null || branchBusy) return
      setBranchBusy(true)
      setActionError(null)
      try {
        await runtime.action({ kind: 'checkout', workspaceId, ref })
        setBranchFilter(null)
        setSelectedHash(null)
        setRefreshKey(key => key + 1)
      } catch (error) {
        setActionError(toApiError(error))
      } finally {
        setBranchBusy(false)
      }
    }

    const openBranchDialog = (prompt: BranchPrompt, initial: string): void => {
      setBranchPrompt(prompt)
      setBranchValue(initial)
      setBranchForce(false)
      setBranchError(null)
    }

    /** Run the dialog's create/rename/delete round-trip. */
    const submitBranchDialog = async (): Promise<void> => {
      if (workspaceId === null || branchPrompt === null || branchBusy) return
      const name = branchValue.trim()
      if (branchPrompt.kind !== 'delete' && name === '') return
      setBranchBusy(true)
      setBranchError(null)
      try {
        if (branchPrompt.kind === 'create') {
          await runtime.action({
            kind: 'createBranch',
            workspaceId,
            name,
            ...(branchPrompt.start === undefined ? {} : { start: branchPrompt.start }),
          })
        } else if (branchPrompt.kind === 'rename') {
          await runtime.action({
            kind: 'renameBranch',
            workspaceId,
            from: branchPrompt.branch ?? '',
            to: name,
          })
        } else {
          const action = {
            kind: 'deleteBranch',
            workspaceId,
            name: branchPrompt.branch ?? '',
            force: branchForce,
          } as const
          const confirmation = await runtime.confirm(action)
          await runtime.action(action, confirmation.token)
        }
        setBranchPrompt(null)
        setBranchFilter(null)
        setSelectedHash(null)
        setRefreshKey(key => key + 1)
      } catch (error) {
        setBranchError(toApiError(error))
      } finally {
        setBranchBusy(false)
      }
    }

    /** Chinese label for one job kind. */
    const jobLabel = (kind: string): string => {
      switch (kind) {
        case 'fetch': return '下载远端状态'
        case 'update': return '更新当前分支'
        case 'push': return '推送'
        default: return kind
      }
    }

    /** Follow one job through SSE, falling back to polling when the stream fails. */
    const watchJob = (id: string): void => {
      let stopped = false
      let source: EventSource | undefined
      const finish = (view: GitJobView): void => {
        if (stopped) return
        setJob(view)
        if (view.status === 'running') return
        stopped = true
        source?.close()
        setJobBusy(false)
        if (view.status === 'failed' && view.error !== undefined) {
          setActionError(new GitApiError(view.error.code, view.error.message, view.error.detail))
        }
        setRefreshKey(key => key + 1)
      }
      const poll = async (): Promise<void> => {
        if (stopped) return
        try {
          const view = await runtime.job(id)
          finish(view)
          if (!stopped) setTimeout(() => { void poll() }, 700)
        } catch (error) {
          if (stopped) return
          setActionError(toApiError(error))
          setJobBusy(false)
        }
      }
      if (typeof EventSource === 'undefined') {
        void poll()
        return
      }
      source = new EventSource(`/plugin-git-workspace/events?job=${encodeURIComponent(id)}`)
      source.onmessage = (event: MessageEvent) => {
        try {
          finish(JSON.parse(String(event.data)) as GitJobView)
        } catch {
          // Ignore a malformed frame; polling is the fallback.
        }
      }
      source.onerror = () => {
        source?.close()
        source = undefined
        void poll()
      }
    }

    /** Start one long action and follow its job. */
    const runJob = async (action: GitAction, confirmToken?: string): Promise<void> => {
      if (workspaceId === null || jobBusy) return
      setJobBusy(true)
      setActionError(null)
      try {
        const result = await runtime.action(action, confirmToken)
        if (result.job === undefined) {
          setJobBusy(false)
          setRefreshKey(key => key + 1)
          return
        }
        watchJob(result.job.id)
      } catch (error) {
        setActionError(toApiError(error))
        setJobBusy(false)
      }
    }

    /** Push the current branch, defining its upstream on first use. */
    const pushCurrent = (): void => {
      if (workspaceId === null || snapshot === null) return
      const branch = snapshot.head.branch
      if (branch === null) {
        setActionError(new GitApiError('detached-head', 'HEAD is detached'))
        return
      }
      const remote = snapshot.remotes[0]?.name
      const needsUpstream = snapshot.head.upstream === null
      if (needsUpstream && remote === undefined) {
        setActionError(new GitApiError('no-upstream', 'no remote is configured'))
        return
      }
      void runJob({
        kind: 'push',
        workspaceId,
        ...(needsUpstream && remote !== undefined ? { remote, branch, setUpstream: true } : {}),
      })
    }

    /** Force-push the current branch after the server issues an L3 token. */
    const pushForceCurrent = async (): Promise<void> => {
      if (workspaceId === null || snapshot === null) return
      const branch = snapshot.head.branch
      if (branch === null) {
        setActionError(new GitApiError('detached-head', 'HEAD is detached'))
        return
      }
      const remote = snapshot.remotes[0]?.name
      const action = {
        kind: 'push',
        workspaceId,
        branch,
        forceWithLease: true,
        ...(remote === undefined ? {} : { remote }),
      } as const
      try {
        const confirmation = await runtime.confirm(action)
        await runJob(action, confirmation.token)
      } catch (error) {
        setActionError(toApiError(error))
      }
    }

    /** Load the push preview, then show the dialog. */
    const openPushPreview = async (): Promise<void> => {
      if (workspaceId === null) return
      setPushOpen(true)
      setPushPreviewLoading(true)
      setPushPreview(null)
      setPushPreviewError(null)
      setPushForce(false)
      try {
        const result = await runtime.pushPreview(workspaceId)
        setPushPreview(result.preview)
      } catch (error) {
        setPushPreviewError(toApiError(error).message)
      } finally {
        setPushPreviewLoading(false)
      }
    }

    /** Run one write action that needs no dialog and refresh the views. */
    const runSimple = async (action: GitAction): Promise<void> => {
      if (workspaceId === null) return
      setActionError(null)
      try {
        await runtime.action(action)
        setSelectedHash(null)
        setRefreshKey(key => key + 1)
      } catch (error) {
        setActionError(toApiError(error))
      }
    }

    /** Abort the merge/rebase/cherry-pick/revert currently in progress. */
    const abortOperation = (): void => {
      if (workspaceId === null || snapshot === null) return
      const operation = snapshot.head.operation
      if (operation === 'none' || operation === 'bisect') return
      const mapped = operation === 'rebase-apply' ? 'rebase' : operation
      void runSimple({ kind: 'abortOperation', workspaceId, operation: mapped })
    }

    /** Continue the merge/rebase/cherry-pick/revert after conflicts were resolved. */
    const continueOperation = (): void => {
      if (workspaceId === null || snapshot === null) return
      const operation = snapshot.head.operation
      if (operation === 'none' || operation === 'bisect') return
      const mapped = operation === 'rebase-apply' ? 'rebase' : operation
      void runSimple({ kind: 'continueOperation', workspaceId, operation: mapped })
    }

    /** Confirm and run a reset to the selected commit. */
    const confirmReset = async (): Promise<void> => {
      if (workspaceId === null || resetTarget === null || resetBusy) return
      setResetBusy(true)
      setResetError(null)
      try {
        const action = { kind: 'reset', workspaceId, hash: resetTarget, mode: resetMode } as const
        const confirmation = await runtime.confirm(action)
        await runtime.action(action, confirmation.token)
        setResetTarget(null)
        setSelectedHash(null)
        setRefreshKey(key => key + 1)
      } catch (error) {
        setResetError(toApiError(error))
      } finally {
        setResetBusy(false)
      }
    }

    /** Create a lightweight tag on the selected commit. */
    const confirmTag = async (): Promise<void> => {
      if (workspaceId === null || tagTarget === null || tagBusy) return
      const name = tagName.trim()
      if (name === '') return
      setTagBusy(true)
      setTagError(null)
      try {
        await runtime.action({ kind: 'tagCreate', workspaceId, name, hash: tagTarget })
        setTagTarget(null)
        setTagName('')
        setRefreshKey(key => key + 1)
      } catch (error) {
        setTagError(toApiError(error))
      } finally {
        setTagBusy(false)
      }
    }

    /** Delete a tag after the server-issued confirmation. */
    const confirmTagDelete = async (): Promise<void> => {
      if (workspaceId === null || tagDeleteTarget === null || tagDeleteBusy) return
      setTagDeleteBusy(true)
      setTagDeleteError(null)
      try {
        const action = { kind: 'tagDelete', workspaceId, name: tagDeleteTarget } as const
        const confirmation = await runtime.confirm(action)
        await runtime.action(action, confirmation.token)
        setTagDeleteTarget(null)
        setRefreshKey(key => key + 1)
      } catch (error) {
        setTagDeleteError(toApiError(error))
      } finally {
        setTagDeleteBusy(false)
      }
    }

    /** Confirm and run a forced push (--force-with-lease). */
    const confirmForcePush = async (): Promise<void> => {
      if (workspaceId === null || forcePushTarget === null || forcePushBusy) return
      setForcePushBusy(true)
      setForcePushError(null)
      try {
        const remote = snapshot?.remotes[0]?.name
        const action = {
          kind: 'push',
          workspaceId,
          branch: forcePushTarget,
          forceWithLease: true,
          ...(remote === undefined ? {} : { remote }),
        } as const
        const confirmation = await runtime.confirm(action)
        setForcePushTarget(null)
        await runJob(action, confirmation.token)
      } catch (error) {
        setForcePushError(toApiError(error))
      } finally {
        setForcePushBusy(false)
      }
    }

    /** Show the merge/rebase choice, preselected with the last used mode. */
    const openUpdate = (): void => {
      if (workspaceId === null) return
      setUpdateDialog({ mode: readUpdateMode() })
    }

    const confirmUpdate = (): void => {
      if (updateDialog === null || workspaceId === null) return
      const mode = updateDialog.mode
      writeUpdateMode(mode)
      setUpdateDialog(null)
      void runJob({ kind: 'update', workspaceId, mode })
    }

    // Remember that the panel was open so the next page load can restore it;
    // clearing on unmount is what "closed" means for the sidebar.
    React.useEffect(() => {
      writeStored(PANEL_OPEN_KEY, 'true')
      return () => { writeStored(PANEL_OPEN_KEY, 'false') }
    }, [])

    React.useEffect(() => {
      writeStored(TAB_KEY, tab)
    }, [tab])

    // Snapshot polling. The request carries its own AbortController so a
    // workspace switch or unmount cannot land an old answer on the new view.
    React.useEffect(() => {
      if (workspaceId === null) {
        setSnapshot(null)
        setSnapshotLoading(false)
        return undefined
      }
      let stopped = false
      const controller = new AbortController()
      let timer: ReturnType<typeof setTimeout> | undefined
      setSnapshotLoading(true)
      const tick = async (): Promise<void> => {
        try {
          const result = await runtime.snapshot(workspaceId, controller.signal)
          if (stopped) return
          setSnapshot(result.snapshot)
          setSnapshotError(null)
          appendCommands(result.commands)
        } catch (error) {
          if (stopped || isAbortError(error)) return
          setSnapshotError(toApiError(error))
        } finally {
          if (stopped) return
          setSnapshotLoading(false)
          timer = setTimeout(tick, document.visibilityState === 'hidden' ? POLL_HIDDEN_MS : POLL_VISIBLE_MS)
        }
      }
      void tick()
      const onVisibility = (): void => {
        if (document.visibilityState !== 'visible') return
        if (timer !== undefined) clearTimeout(timer)
        void tick()
      }
      document.addEventListener('visibilitychange', onVisibility)
      return () => {
        stopped = true
        controller.abort()
        if (timer !== undefined) clearTimeout(timer)
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }, [workspaceId, refreshKey, appendCommands])

    // Debounce the search box so typing does not spawn one git process per key.
    React.useEffect(() => {
      const timer = setTimeout(() => setQuery(queryInput.trim()), 300)
      return () => clearTimeout(timer)
    }, [queryInput])

    // Log page. A filter change invalidates the selection because the selected
    // commit may no longer be in the list.
    React.useEffect(() => {
      if (workspaceId === null) {
        setLog({ commits: [], hasMore: false })
        return undefined
      }
      let stopped = false
      const controller = new AbortController()
      setLogLoading(true)
      setSelectedHash(null)
      setDetail(null)
      setSelectedFile(null)
      setDiff(null)
      const request: LogRequest = {
        workspaceId,
        limit: 50,
        ...(branchFilter === null ? {} : { ref: branchFilter }),
        ...(query === '' ? {} : { query }),
      }
      runtime.log(request, controller.signal).then((page) => {
        if (stopped) return
        setLog({ commits: page.commits, hasMore: page.hasMore })
        setLogError(null)
        appendCommands(page.commands)
      }).catch((error: unknown) => {
        if (stopped || isAbortError(error)) return
        setLogError(toApiError(error))
      }).finally(() => {
        if (!stopped) setLogLoading(false)
      })
      return () => {
        stopped = true
        controller.abort()
      }
    }, [workspaceId, branchFilter, query, refreshKey, appendCommands])

    // Commit detail.
    React.useEffect(() => {
      setSelectedFile(null)
      setDiff(null)
      if (workspaceId === null || selectedHash === null) {
        setDetail(null)
        return undefined
      }
      let stopped = false
      const controller = new AbortController()
      setDetailLoading(true)
      runtime.commit(workspaceId, selectedHash, controller.signal).then((result) => {
        if (stopped) return
        setDetail(result.commit)
        setDetailError(null)
        appendCommands(result.commands)
        const pending = pendingFileRef.current
        pendingFileRef.current = null
        const restored = pending !== null && result.commit.files.some(file => file.path === pending)
        const first = result.commit.files[0]
        if (restored) setSelectedFile(pending)
        else if (first !== undefined) setSelectedFile(first.path)
      }).catch((error: unknown) => {
        if (stopped || isAbortError(error)) return
        setDetailError(toApiError(error))
      }).finally(() => {
        if (!stopped) setDetailLoading(false)
      })
      return () => {
        stopped = true
        controller.abort()
      }
    }, [workspaceId, selectedHash, appendCommands])

    // File diff, loaded only for the selected file.
    React.useEffect(() => {
      if (diffRange !== null) return undefined
      if (workspaceId === null || selectedHash === null || selectedFile === null) {
        setDiff(null)
        return undefined
      }
      let stopped = false
      const controller = new AbortController()
      setDiffLoading(true)
      runtime.diff({ workspaceId, hash: selectedHash, file: selectedFile, context: 3 }, controller.signal).then((result: DiffResult) => {
        if (stopped) return
        setDiff(parseUnifiedDiff(result.patch, selectedFile, result.truncated))
        setDiffError(null)
        appendCommands(result.commands)
      }).catch((error: unknown) => {
        if (stopped || isAbortError(error)) return
        setDiffError(toApiError(error))
      }).finally(() => {
        if (!stopped) setDiffLoading(false)
      })
      return () => {
        stopped = true
        controller.abort()
      }
    }, [workspaceId, selectedHash, selectedFile, appendCommands, diffRange])

    const loadMore = (): void => {
      if (workspaceId === null || logLoadingMore) return
      const controller = new AbortController()
      setLogLoadingMore(true)
      runtime.log({
        workspaceId,
        limit: 50,
        skip: log.commits.length,
        ...(branchFilter === null ? {} : { ref: branchFilter }),
        ...(query === '' ? {} : { query }),
      }, controller.signal).then((page) => {
        setLog(previous => ({ commits: [...previous.commits, ...page.commits], hasMore: page.hasMore }))
        appendCommands(page.commands)
      }).catch((error: unknown) => {
        if (!isAbortError(error)) setLogError(toApiError(error))
      }).finally(() => {
        setLogLoadingMore(false)
      })
    }

    const selectWorkspace = (next: string): void => {
      setChoice(next)
      writeStored(WORKSPACE_KEY, next)
      setSnapshot(null)
      setBranchFilter(null)
      setSelectedHash(null)
      setDetail(null)
      setDiff(null)
    }

    const selectBranch = (ref: string | null): void => {
      setBranchFilter(ref)
    }

    const graph = React.useMemo(() => computeGraph(log.commits), [log.commits])
    const failures = [snapshotError, logError, detailError, diffError, actionError].filter((error): error is GitApiError => error !== null)
    const banner = failures[0] ?? null
    const head: HeadState | null = snapshot?.head ?? null
    const branches: readonly BranchRef[] = snapshot?.branches ?? []
    const isNoRepo = snapshotError?.code === 'not-a-repository'
    const worktreeRoot = snapshot?.repo.isWorktree === true ? snapshot.repo.root : undefined
    const status = snapshot === null
      ? null
      : [
        head?.branch ?? (head?.detached === true ? 'HEAD 已分离' : 'HEAD'),
        head?.upstream === null || head?.upstream === undefined
          ? null
          : `↑${head.upstream.ahead} ↓${head.upstream.behind}`,
        snapshot.counts.staged + snapshot.counts.unstaged + snapshot.counts.untracked + snapshot.counts.conflicted > 0
          ? `本地更改 ${snapshot.counts.staged + snapshot.counts.unstaged + snapshot.counts.untracked + snapshot.counts.conflicted}`
          : '工作树干净',
      ].filter((part): part is string => part !== null).join('  ·  ')

    // 分支树与提交详情在宽窄两档里是同一份元素：宽档并排，窄档搬进抽屉。
    const branchTree = React.createElement(BranchTree, {
      head: head ?? { oid: null, branch: null, detached: false, unborn: false, upstream: null, operation: 'none' },
      branches,
      selectedRef: branchFilter,
      // 窄档里分支树是抽屉：选完一个分支就还回列表。
      onSelect: (ref: string | null) => {
        selectBranch(ref)
        setOverlay(null)
      },
      onCheckout: (ref: string) => { void checkoutBranch(ref) },
      onCreateBranch: (start?: string) => openBranchDialog({ kind: 'create', ...(start === undefined ? {} : { start }) }, ''),
      onRenameBranch: (name: string) => openBranchDialog({ kind: 'rename', branch: name }, name),
      onDeleteBranch: (name: string) => openBranchDialog({ kind: 'delete', branch: name }, ''),
      onMergeBranch: (ref: string) => { if (workspaceId !== null) void runSimple({ kind: 'merge', workspaceId, ref }) },
      onRebaseBranch: (ref: string) => { if (workspaceId !== null) void runSimple({ kind: 'rebase', workspaceId, onto: ref }) },
      onDeleteTag: (name: string) => {
        setTagDeleteTarget(name)
        setTagDeleteError(null)
      },
      onForcePush: (name: string) => {
        setForcePushTarget(name)
        setForcePushError(null)
      },
    })
    const commitDetailPane = React.createElement(DetailPane, {
      detail,
      loading: detailLoading,
      selectedFile,
      diff,
      diffLoading,
      onSelectFile: selectedOids.length > 1 ? selectMergedFile : setSelectedFile,
      ...(mergedFiles === null ? {} : { mergedFiles, selectedCount: selectedOids.length }),
    })
    const openLogDrawer = (kind: 'tree' | 'detail', title: string): React.ReactElement =>
      React.createElement(
        'div',
        { className: 'dgw-drawer' },
        React.createElement(
          'div',
          { className: 'dgw-drawerHead' },
          React.createElement('button', {
            className: 'dgw-backBtn',
            type: 'button',
            onClick: () => { setOverlay(null) },
          }, '← 返回'),
          React.createElement('span', { className: 'dgw-drawerTitle' }, title),
        ),
        React.createElement('div', { className: 'dgw-drawerBody' }, kind === 'tree' ? branchTree : commitDetailPane),
      )

    return React.createElement(
      'div',
      {
        className: 'dgw',
        ref: measured.ref,
        'data-compact': compactHeader ? 'true' : 'false',
        'data-panes': paneMode,
      },
      React.createElement('style', null, CSS),
      React.createElement(
        'div',
        { className: 'dgw-head' },
        React.createElement('span', { className: 'dgw-brand' },
          React.createElement(GitPanelIcon, { size: 16, active: true }),
          compactHeader ? null : React.createElement('span', null, 'Git'),
        ),
        items.length === 0
          ? null
          : React.createElement(
            'select',
            {
              className: 'dgw-select',
              value: workspaceId ?? '',
              onChange: (event: React.ChangeEvent<HTMLSelectElement>) => selectWorkspace(event.target.value),
              'aria-label': '选择工作区',
            },
            ...items.map(item => React.createElement('option', { key: item.workspaceId, value: item.workspaceId }, item.title || item.path)),
          ),
        worktreeRoot === undefined ? null : React.createElement(WorktreeBadge, { root: worktreeRoot }),
        React.createElement('span', { className: 'dgw-spacer' }),
        compactHeader || status === null ? null : React.createElement('span', { className: 'dgw-status' }, status),
        React.createElement('button', {
          className: 'dgw-iconBtn',
          type: 'button',
          title: '刷新',
          'aria-label': '刷新',
          onClick: retry,
          disabled: workspaceId === null || snapshotLoading,
        }, React.createElement(RefreshIcon, { size: 14 })),
        React.createElement('button', {
          className: 'dgw-iconBtn',
          type: 'button',
          title: '下载远端状态（fetch）：只更新远端跟踪分支，不修改工作区或本地分支',
          'aria-label': '下载远端状态',
          disabled: workspaceId === null || jobBusy,
          onClick: () => { if (workspaceId !== null) void runJob({ kind: 'fetch', workspaceId, all: true }) },
        }, React.createElement(FetchIcon, { size: 14 })),
        React.createElement('button', {
          className: 'dgw-iconBtn',
          type: 'button',
          title: '更新当前分支：先下载远端状态，再按弹窗选择合并或变基',
          'aria-label': '更新当前分支',
          disabled: workspaceId === null || jobBusy || snapshot === null,
          onClick: openUpdate,
        }, React.createElement(RefreshIcon, { size: 14 })),
        React.createElement('button', {
          className: 'dgw-iconBtn',
          type: 'button',
          title: '推送（push）',
          'aria-label': '推送',
          disabled: workspaceId === null || jobBusy || snapshot === null,
          onClick: () => { void openPushPreview() },
        }, React.createElement(PushIcon, { size: 14 })),
      ),
      React.createElement(
        'div',
        { className: 'dgw-tabs', role: 'tablist' },
        React.createElement('button', {
          className: tab === 'commit' ? 'dgw-tab dgw-tab--active' : 'dgw-tab',
          type: 'button',
          role: 'tab',
          'aria-selected': tab === 'commit',
          onClick: () => { setTab('commit'); setOverlay(null) },
        }, '提交'),
        React.createElement('button', {
          className: tab === 'log' ? 'dgw-tab dgw-tab--active' : 'dgw-tab',
          type: 'button',
          role: 'tab',
          'aria-selected': tab === 'log',
          onClick: () => { setTab('log'); setOverlay(null) },
        }, '日志'),
        React.createElement('button', {
          className: tab === 'console' ? 'dgw-tab dgw-tab--active' : 'dgw-tab',
          type: 'button',
          role: 'tab',
          'aria-selected': tab === 'console',
          onClick: () => { setTab('console'); setOverlay(null) },
        }, '控制台'),
      ),
      React.createElement(ErrorBanner, { error: banner, onRetry: retry }),
      workspaceId === null
        ? React.createElement('div', { className: 'dgw-empty' },
          React.createElement('div', { className: 'dgw-emptyBox' },
            React.createElement('div', null, '选择工作区以查看 Git 状态'),
          ),
        )
        : isNoRepo
          ? React.createElement(NoRepo, { onRetry: retry })
          : React.createElement(
            'div',
            { className: 'dgw-body' },
            tab === 'commit'
              ? snapshot === null
                ? React.createElement('div', { className: 'dgw-loading' }, '正在读取仓库状态…')
                : React.createElement(CommitPane, {
                  runtime,
                  workspaceId,
                  snapshot,
                  onChanged: () => setRefreshKey(key => key + 1),
                })
              : tab === 'console'
                ? React.createElement(ConsolePane, { commands })
                : React.createElement(
                  'div',
                  { className: 'dgw-logLayout' },
                paneMode === 'one'
                  ? null
                  : React.createElement(
                    'div',
                    { className: 'dgw-treeCol', style: { width: logColumns.tree, flexBasis: logColumns.tree } },
                    branchTree,
                  ),
                paneMode === 'three'
                  ? React.createElement('div', {
                    className: 'dgw-splitter',
                    role: 'separator',
                    'aria-orientation': 'vertical',
                    title: '拖动调整分支树宽度',
                    onPointerDown: (event: React.PointerEvent) => startColumnDrag('tree', event),
                  })
                  : null,
                React.createElement(LogList, {
                  commits: log.commits,
                  graph,
                  selectedOid: selectedHash,
                  onSelectionChange: setSelectedOids,
                  branchLabel: branchFilter,
                  query: queryInput,
                  loading: logLoading,
                  hasMore: log.hasMore,
                  leading: paneMode === 'one'
                    ? React.createElement('button', {
                      className: 'dgw-leadBtn',
                      type: 'button',
                      onClick: () => { setOverlay('tree') },
                    }, '分支')
                    : undefined,
                  onSelect: (oid: string) => {
                    setSelectedHash(oid)
                    if (paneMode !== 'three') setOverlay('detail')
                  },
                  onQueryChange: setQueryInput,
                  onClearBranch: () => setBranchFilter(null),
                  onLoadMore: loadMore,
                  onCherryPick: (oid: string) => { if (workspaceId !== null) void runSimple({ kind: 'cherryPick', workspaceId, hash: oid }) },
                  onRevert: (oid: string) => { if (workspaceId !== null) void runSimple({ kind: 'revert', workspaceId, hash: oid }) },
                  onReset: (oid: string) => {
                    setResetTarget(oid)
                    setResetMode('mixed')
                    setResetError(null)
                  },
                  onTagCreate: (oid: string) => {
                    setTagTarget(oid)
                    setTagName('')
                    setTagError(null)
                  },
                }),
                paneMode === 'three'
                  ? React.createElement('div', {
                    className: 'dgw-splitter',
                    role: 'separator',
                    'aria-orientation': 'vertical',
                    title: '拖动调整提交详情宽度',
                    onPointerDown: (event: React.PointerEvent) => startColumnDrag('detail', event),
                  })
                  : null,
                paneMode === 'three'
                  ? React.createElement(
                    'div',
                    { className: 'dgw-detailCol', style: { width: logColumns.detail, flexBasis: logColumns.detail } },
                    commitDetailPane,
                  )
                  : null,
                paneMode !== 'three' && overlay === 'detail'
                  ? openLogDrawer('detail', '提交详情')
                  : null,
                paneMode === 'one' && overlay === 'tree'
                  ? openLogDrawer('tree', '分支')
                  : null,
              ),
          ),
      snapshot === null
        ? null
        : React.createElement(
          'div',
          { className: snapshot.stale ? 'dgw-statusBar dgw-statusBar--warn' : 'dgw-statusBar' },
          React.createElement('span', null, snapshot.repo.root),
          snapshot.head.operation !== 'none'
            ? React.createElement(
              React.Fragment,
              null,
              React.createElement('span', null, `正在${snapshot.head.operation}…`),
              React.createElement('button', { className: 'dgw-retry', type: 'button', onClick: continueOperation }, '继续'),
              React.createElement('button', { className: 'dgw-retry', type: 'button', onClick: abortOperation }, '中止操作'),
            )
            : null,
          React.createElement('span', null, `分支 ${branches.filter(branch => branch.type === 'local').length} · 远程 ${branches.filter(branch => branch.type === 'remote').length}`),
          job === null
            ? null
            : React.createElement('span', { className: 'dgw-job' },
              `${jobLabel(job.kind)}${job.status === 'running' ? '：进行中' : job.status === 'done' ? '：完成' : job.status === 'cancelled' ? '：已取消' : '：失败'}`,
              job.status === 'running' && job.lines.length > 0 ? `  ${job.lines[job.lines.length - 1] ?? ''}` : '',
            ),
          job !== null && job.status === 'running'
            ? React.createElement('button', {
              className: 'dgw-retry',
              type: 'button',
              onClick: () => { void runtime.cancelJob(job.id).catch((error: unknown) => setActionError(toApiError(error))) },
            }, '取消')
            : null,
          React.createElement('span', null, snapshot.truncated ? '结果已截断' : `更新于 ${formatWhen(new Date(snapshot.takenAt).toISOString())}`),
        ),
      branchPrompt === null
        ? null
        : React.createElement(BranchDialog, {
          prompt: branchPrompt,
          value: branchValue,
          force: branchForce,
          busy: branchBusy,
          error: branchError,
          onValue: setBranchValue,
          onForce: setBranchForce,
          onCancel: () => { if (!branchBusy) setBranchPrompt(null) },
          onConfirm: () => { void submitBranchDialog() },
        }),
      resetTarget === null
        ? null
        : React.createElement(ResetDialog, {
          hash: resetTarget,
          mode: resetMode,
          busy: resetBusy,
          error: resetError,
          onMode: setResetMode,
          onCancel: () => { if (!resetBusy) setResetTarget(null) },
          onConfirm: () => { void confirmReset() },
        }),
      tagTarget === null
        ? null
        : React.createElement(TagDialog, {
          hash: tagTarget,
          value: tagName,
          busy: tagBusy,
          error: tagError,
          onValue: setTagName,
          onCancel: () => { if (!tagBusy) setTagTarget(null) },
          onConfirm: () => { void confirmTag() },
        }),
      tagDeleteTarget === null
        ? null
        : React.createElement(TagDeleteDialog, {
          name: tagDeleteTarget,
          busy: tagDeleteBusy,
          error: tagDeleteError,
          onCancel: () => { if (!tagDeleteBusy) setTagDeleteTarget(null) },
          onConfirm: () => { void confirmTagDelete() },
        }),
      forcePushTarget === null
        ? null
        : React.createElement(ForcePushDialog, {
          branch: forcePushTarget,
          busy: forcePushBusy,
          error: forcePushError,
          onCancel: () => { if (!forcePushBusy) setForcePushTarget(null) },
          onConfirm: () => { void confirmForcePush() },
        }),
      updateDialog === null
        ? null
        : React.createElement(UpdateDialog, {
          mode: updateDialog.mode,
          busy: jobBusy,
          canReset: upstreamOid !== null,
          onMode: (mode: UpdateMode) => setUpdateDialog({ mode }),
          onReset: () => {
            if (upstreamOid === null) return
            setUpdateDialog(null)
            setResetTarget(upstreamOid)
            setResetMode('hard')
            setResetError(null)
          },
          onCancel: () => setUpdateDialog(null),
          onConfirm: confirmUpdate,
        }),
      pushOpen
        ? React.createElement(PushDialog, {
          branch: snapshot?.head.branch ?? '',
          remote: snapshot?.remotes[0]?.name ?? null,
          upstream: snapshot?.head.upstream?.ref ?? null,
          preview: pushPreview,
          loading: pushPreviewLoading,
          error: pushPreviewError,
          busy: jobBusy,
          canForce: snapshot?.head.upstream !== null,
          force: pushForce,
          onForce: setPushForce,
          loadCommit: async (oid: string) => {
            if (workspaceId === null) throw new Error('no workspace')
            const result = await runtime.commit(workspaceId, oid)
            return result.commit
          },
          onPush: () => {
            setPushOpen(false)
            if (pushForce) void pushForceCurrent()
            else pushCurrent()
          },
          onCancel: () => { if (!jobBusy) setPushOpen(false) },
        })
        : null,
    )
  }
}
