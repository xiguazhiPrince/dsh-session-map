/**
 * Git branch reading tests: normal repositories, linked worktrees, submodule
 * checkouts, detached HEADs, folders without a repository, and the failure the
 * badge must not mistake for "no repository".
 *
 * @module dsh-session-map/session-map/branch.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  branchBadgeElement,
  branchBadgeView,
  createGitBranchBadge,
  parseGitdir,
  parseHead,
  readGitBranch,
  resolveGitPath,
  resolveSessionPath,
  type RemoteFailure,
  type WorkspaceFilesRemote,
  type WorkspaceFileText,
  type WorkspaceLocation,
} from './branch'

/** One successful page of text. */
function file(absolutePath: string, text: string): WorkspaceFileText {
  return { absolutePath, text, version: '1', lines: 1, offset: 1, eof: true }
}

/** The failure a path that is not there in the asked form produces. */
const NOT_FOUND: RemoteFailure = { code: 'workspace-file/not-found', message: 'not found' }

/** A fake Host file Remote over a fixed path table; an absent path is not-found. */
function filesWith(
  table: Readonly<Record<string, WorkspaceFileText | RemoteFailure>>,
): WorkspaceFilesRemote {
  return {
    async read(_sessionId, location) {
      const entry = table[location.path]
      if (entry === undefined) return { ok: false, error: NOT_FOUND }
      if ('text' in entry) return { ok: true, value: entry }
      return { ok: false, error: entry }
    },
    changes() {
      throw new Error('the reader tests never watch')
    },
  }
}

/** Read one branch with a live signal. */
async function read(
  table: Readonly<Record<string, WorkspaceFileText | RemoteFailure>>,
  directory = '/repo',
) {
  return readGitBranch(filesWith(table), 'session', directory, undefined, new AbortController().signal)
}

describe('parseHead', () => {
  it('reads a branch ref with either line ending', () => {
    expect(parseHead('ref: refs/heads/master\n')).toEqual({ branch: 'master', detached: false })
    expect(parseHead('ref: refs/heads/feature/a\r\n')).toEqual({ branch: 'feature/a', detached: false })
  })

  it('shortens a detached commit and keeps other refs whole', () => {
    expect(parseHead('0123456789abcdef0123456789abcdef01234567\n'))
      .toEqual({ branch: '0123456', detached: true })
    expect(parseHead('ref: refs/tags/v1.0.0\n'))
      .toEqual({ branch: 'refs/tags/v1.0.0', detached: true })
  })

  it('rejects text that is not a HEAD', () => {
    expect(parseHead('')).toBeUndefined()
    expect(parseHead('not a ref\n')).toBeUndefined()
    expect(parseHead('ref: refs/heads/\n')).toBeUndefined()
  })
})

describe('parseGitdir', () => {
  it('reads the gitdir line, including a BOM', () => {
    expect(parseGitdir('\uFEFFgitdir: /repo/.git/worktrees/wt\n'))
      .toBe('/repo/.git/worktrees/wt')
    expect(parseGitdir('gitdir:   ../.git/modules/sub  \n'))
      .toBe('../.git/modules/sub')
  })

  it('rejects a plain .git directory content', () => {
    expect(parseGitdir('ref: refs/heads/master\n')).toBeUndefined()
    expect(parseGitdir('')).toBeUndefined()
  })
})

describe('resolveGitPath', () => {
  it('keeps an absolute target and collapses its segments', () => {
    expect(resolveGitPath('/repo/.git', '/repo/.git/worktrees/wt'))
      .toBe('/repo/.git/worktrees/wt')
    expect(resolveGitPath('/repo/.git', 'C:\\repo\\.git\\worktrees\\wt'))
      .toBe('C:/repo/.git/worktrees/wt')
  })

  it('resolves a relative target from the directory holding .git', () => {
    expect(resolveGitPath('/repo/sub/.git', '../.git/modules/sub'))
      .toBe('/repo/.git/modules/sub')
  })
})

describe('readGitBranch', () => {
  it('reads a normal repository branch and watches its HEAD', async () => {
    const state = await read({
      '/repo/.git/HEAD': file('/repo/.git/HEAD', 'ref: refs/heads/master\n'),
    })
    expect(state).toEqual({
      status: 'branch',
      branch: 'master',
      detached: false,
      headPath: '/repo/.git/HEAD',
      isWorktree: false,
    })
  })

  it('follows a linked worktree .git file to its own HEAD', async () => {
    const state = await read({
      '/repo/.git': file('/repo/.git', 'gitdir: /repo/.git/worktrees/wt\n'),
      '/repo/.git/worktrees/wt/HEAD': file(
        '/repo/.git/worktrees/wt/HEAD',
        'ref: refs/heads/worktree-branch\n',
      ),
      '/repo/.git/worktrees/wt/commondir': file(
        '/repo/.git/worktrees/wt/commondir',
        '../..\n',
      ),
    })
    expect(state).toEqual({
      status: 'branch',
      branch: 'worktree-branch',
      detached: false,
      headPath: '/repo/.git/worktrees/wt/HEAD',
      isWorktree: true,
    })
  })

  it('resolves a submodule checkout written with a relative gitdir', async () => {
    const state = await read({
      '/repo/sub/.git': file('/repo/sub/.git', 'gitdir: ../.git/modules/sub\n'),
      '/repo/.git/modules/sub/HEAD': file(
        '/repo/.git/modules/sub/HEAD',
        'ref: refs/heads/sub\n',
      ),
    }, '/repo/sub')
    expect(state.status).toBe('branch')
    if (state.status === 'branch') expect(state.branch).toBe('sub')
    if (state.status === 'branch') expect(state.isWorktree).toBe(false)
  })

  it('reports a folder without a repository and watches for .git creation', async () => {
    expect(await read({})).toEqual({ status: 'none', watchPath: '/repo/.git' })
  })

  it('reports a detached HEAD by its short commit', async () => {
    const state = await read({
      '/repo/.git/HEAD': file('/repo/.git/HEAD', '0123456789abcdef0123456789abcdef01234567\n'),
    })
    expect(state).toEqual({
      status: 'branch',
      branch: '0123456',
      detached: true,
      headPath: '/repo/.git/HEAD',
      isWorktree: false,
    })
  })

  it('keeps a real read failure distinct from an absent repository', async () => {
    const state = await read({
      '/repo/.git/HEAD': { code: 'gateway/internal', message: 'permission denied' },
    })
    expect(state).toEqual({ status: 'error', message: 'permission denied' })
  })

  it('carries absolute paths and the execution host to the Remote', async () => {
    const calls: WorkspaceLocation[] = []
    const files: WorkspaceFilesRemote = {
      async read(_sessionId, location) {
        calls.push(location)
        return { ok: false, error: { code: 'workspace-file/not-found' } }
      },
      changes() {
        throw new Error('the read never reached the watch')
      },
    }
    const state = await readGitBranch(
      files,
      'session',
      'C:\\repo',
      'host-1',
      new AbortController().signal,
    )
    expect(calls.map(call => call.path)).toEqual(['C:\\repo\\.git/HEAD', 'C:\\repo\\.git'])
    expect(calls.every(call => call.hostId === 'host-1')).toBe(true)
    expect(state).toEqual({ status: 'none', watchPath: 'C:\\repo\\.git' })
  })
})

describe('resolveSessionPath', () => {
  it('joins a relative path to the Session directory in its separator style', () => {
    expect(resolveSessionPath('/repo', '.git/HEAD')).toBe('/repo/.git/HEAD')
    expect(resolveSessionPath('/repo/', '.git')).toBe('/repo/.git')
    expect(resolveSessionPath('C:\\repo', '.git')).toBe('C:\\repo\\.git')
  })

  it('keeps an already absolute path and cannot join without a directory', () => {
    expect(resolveSessionPath('/repo', '/other/.git')).toBe('/other/.git')
    expect(resolveSessionPath(undefined, '.git')).toBe('.git')
  })
})

describe('branchBadgeView', () => {
  it('renders the branch, the detached hash, and the tooltip', () => {
    expect(branchBadgeView({
      status: 'branch', branch: 'feature/x', detached: false, headPath: '/repo/.git/HEAD', isWorktree: false,
    })).toEqual({
      text: 'feature/x',
      title: '当前 Git 分支：feature/x',
      className: 'dsm-git',
      worktree: false,
    })
    expect(branchBadgeView({
      status: 'branch', branch: '0123456', detached: true, headPath: '/repo/.git/HEAD', isWorktree: false,
    }).title).toBe('分离 HEAD：0123456')
  })

  it('marks a linked worktree in the title and view', () => {
    expect(branchBadgeView({
      status: 'branch',
      branch: 'feature/x',
      detached: false,
      headPath: '/repo/.git/worktrees/wt/HEAD',
      isWorktree: true,
    })).toEqual({
      text: 'feature/x',
      title: '当前 Git 分支（工作树）：feature/x',
      className: 'dsm-git',
      worktree: true,
    })
  })

  it('names the absent repository and the failed read without pretending either is a branch', () => {
    expect(branchBadgeView({ status: 'none', watchPath: '.git' }).text).toBe('无 Git 仓库')
    expect(branchBadgeView({ status: 'loading' }).text).toBe('Git …')
    expect(branchBadgeView({ status: 'error', message: 'denied' })).toMatchObject({
      text: 'Git 读取失败',
      className: 'dsm-git dsm-git--error',
    })
  })
})

describe('GitBranchBadge', () => {
  it('renders the worktree tag next to the branch name', () => {
    const html = renderToStaticMarkup(branchBadgeElement(branchBadgeView({
      status: 'branch',
      branch: 'feature/x',
      detached: false,
      headPath: '/repo/.git/worktrees/wt/HEAD',
      isWorktree: true,
    })))
    expect(html).toContain('feature/x')
    expect(html).toContain('class="dsm-git__tag"')
    expect(html).toContain('工作树')
    expect(html).toContain('title="当前 Git 分支（工作树）：feature/x"')
  })

  it('renders the loading badge into the composer row', () => {
    const Badge = createGitBranchBadge({ workspaceFiles: filesWith({}) })
    const html = renderToStaticMarkup(React.createElement(Badge, { sessionId: 'session' }))
    expect(html).toContain('class="dsm-git dsm-git--muted"')
    expect(html).toContain('Git …')
    expect(html).toContain('aria-label="正在读取当前 Git 分支"')
  })
})
