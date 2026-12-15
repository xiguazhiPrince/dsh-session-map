/**
 * Per-Session MCP visibility store: parsing, mirror, atomic writes, listeners.
 *
 * @module dsh-session-map/mcp-manager/session-visibility.test
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  defaultHidesSession,
  hiddenServersOf,
  normalizeHiddenServers,
  onSessionVisibilityChanged,
  parseSessionVisibility,
  readSessionVisibility,
  reloadSessionVisibility,
  removeServerFromAllSessions,
  resetSessionVisibilityForTests,
  sessionDefaultEnabled,
  sessionHasOverride,
  sessionVisibilityPath,
  setDefaultEnabled,
  setSessionHidden,
  writeSessionVisibility,
} from './session-visibility'

beforeEach(() => {
  resetSessionVisibilityForTests()
})

describe('normalizeHiddenServers', () => {
  it('trims, deduplicates and sorts valid server names', () => {
    expect(normalizeHiddenServers([' grafana ', 'dbx', 'grafana', 'dbx'])).toEqual(['dbx', 'grafana'])
  })

  it('drops names the tool namespace could not carry', () => {
    expect(normalizeHiddenServers([
      '',
      'has space',
      'has.dot',
      'x'.repeat(33),
      42,
      null,
      'ok-name_1',
    ])).toEqual(['ok-name_1'])
  })

  it('returns an empty list for a non-array value', () => {
    expect(normalizeHiddenServers('grafana')).toEqual([])
    expect(normalizeHiddenServers(undefined)).toEqual([])
  })
})

describe('parseSessionVisibility', () => {
  it('keeps well-formed and explicit-empty entries, drops malformed ones', () => {
    const parsed = parseSessionVisibility(JSON.stringify({
      version: 9,
      defaultEnabled: true,
      sessions: {
        sessionA: ['grafana', 'dbx'],
        sessionB: [],
        sessionC: 'nope',
        sessionD: ['bad name'],
      },
    }))
    expect(parsed.version).toBe(2)
    expect(parsed.defaultEnabled).toBe(true)
    expect(parsed.sessions).toEqual({ sessionA: ['dbx', 'grafana'], sessionB: [] })
  })

  it('degrades malformed input to nothing hidden', () => {
    const empty = { version: 2, defaultEnabled: false, sessions: {} }
    expect(parseSessionVisibility('{ not json')).toEqual(empty)
    expect(parseSessionVisibility('[]')).toEqual(empty)
    expect(parseSessionVisibility(JSON.stringify({ sessions: 42 }))).toEqual(empty)
  })
})

describe('the mirror', () => {
  it('keeps an explicit empty entry so the Session stops following the default', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await setSessionHidden(dir, 'sessionA', ['grafana'])
      expect([...hiddenServersOf('sessionA')]).toEqual(['grafana'])

      await setSessionHidden(dir, 'sessionA', [])
      expect(hiddenServersOf('sessionA').size).toBe(0)
      expect(sessionHasOverride('sessionA')).toBe(true)
      expect((await readSessionVisibility(dir)).sessions).toEqual({ sessionA: [] })

      const raw = JSON.parse(await readFile(sessionVisibilityPath(dir), 'utf8')) as { sessions: unknown }
      expect(raw.sessions).toEqual({ sessionA: [] })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('answers undefined Session ids with an empty set', () => {
    expect(hiddenServersOf(undefined).size).toBe(0)
    expect(hiddenServersOf('never-configured').size).toBe(0)
  })

  it('notifies listeners after every publish', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      const seen: string[][] = []
      const off = onSessionVisibilityChanged(() => {
        seen.push([...hiddenServersOf('sessionNotify')])
      })
      await setSessionHidden(dir, 'sessionNotify', ['b', 'a'])
      off()
      await setSessionHidden(dir, 'sessionNotify', [])
      expect(seen).toEqual([['a', 'b']])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('serialises two concurrent writes instead of losing one', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await Promise.all([
        setSessionHidden(dir, 'sessionFirst', ['grafana']),
        setSessionHidden(dir, 'sessionSecond', ['dbx']),
      ])
      const file = await readSessionVisibility(dir)
      expect(file.sessions).toEqual({
        sessionFirst: ['grafana'],
        sessionSecond: ['dbx'],
      })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('reloadSessionVisibility', () => {
  it('picks up an edit made outside the UI', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await writeSessionVisibility(dir, { version: 1, sessions: { sessionFile: ['grafana'] }, defaultEnabled: true })
      await reloadSessionVisibility(dir)
      expect([...hiddenServersOf('sessionFile')]).toEqual(['grafana'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('treats a missing file as nothing hidden', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await writeFile(join(dir, 'unrelated.json'), '{}')
      await reloadSessionVisibility(dir)
      expect(hiddenServersOf('any').size).toBe(0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
describe('removeServerFromAllSessions', () => {
  it('drops one name from every Session and keeps the rest', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await setSessionHidden(dir, 'sessionOne', ['dbx', 'grafana'])
      await setSessionHidden(dir, 'sessionTwo', ['grafana'])
      await removeServerFromAllSessions(dir, 'grafana')
      // sessionTwo still has an entry — now empty — so removing the last
      // hidden server does not silently hand it back to the profile default.
      expect((await readSessionVisibility(dir)).sessions).toEqual({ sessionOne: ['dbx'], sessionTwo: [] })
      expect(hiddenServersOf('sessionTwo').size).toBe(0)
      expect(sessionHasOverride('sessionTwo')).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('writes nothing when no Session names the server', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await setSessionHidden(dir, 'sessionKeep', ['dbx'])
      const before = await readFile(sessionVisibilityPath(dir), 'utf8')
      await removeServerFromAllSessions(dir, 'not-listed')
      expect(await readFile(sessionVisibilityPath(dir), 'utf8')).toBe(before)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('unreadable documents', () => {
  it('are an error, not "nothing hidden"', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      // A directory where the file should be: readFile fails with EISDIR, which
      // must not be mistaken for a missing file.
      await mkdir(sessionVisibilityPath(dir), { recursive: true })
      await expect(readSessionVisibility(dir)).rejects.toThrow('读取会话 MCP 可见性失败')
      await expect(setSessionHidden(dir, 'sessionX', ['grafana'])).rejects.toThrow()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('the profile default', () => {
  it('applies only to Sessions without an entry of their own', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await setDefaultEnabled(dir, false)
      expect(sessionDefaultEnabled()).toBe(false)
      expect(defaultHidesSession('sessionNew')).toBe(true)
      expect(defaultHidesSession(undefined)).toBe(false)

      // An explicit empty entry means "show everything here" and leaves the
      // default in charge of every other Session.
      await setSessionHidden(dir, 'sessionNew', [])
      expect(defaultHidesSession('sessionNew')).toBe(false)
      expect(defaultHidesSession('sessionOther')).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('flips the default without touching a Session entry', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await setSessionHidden(dir, 'sessionA', ['grafana'])
      await setDefaultEnabled(dir, true)
      expect(sessionDefaultEnabled()).toBe(true)
      expect(defaultHidesSession('sessionB')).toBe(false)
      expect([...hiddenServersOf('sessionA')]).toEqual(['grafana'])

      const file = await readSessionVisibility(dir)
      expect(file.defaultEnabled).toBe(true)
      expect(file.sessions).toEqual({ sessionA: ['grafana'] })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('reads a version-1 file as the new default, off', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-mcp-vis-'))
    try {
      await writeSessionVisibility(dir, { version: 1, sessions: { sessionA: ['grafana'] }, defaultEnabled: true })
      // Write a literal v1 document: no default field at all.
      await writeFile(
        sessionVisibilityPath(dir),
        JSON.stringify({ version: 1, sessions: { sessionA: ['grafana'] } }),
        'utf8',
      )
      await reloadSessionVisibility(dir)
      expect(sessionDefaultEnabled()).toBe(false)
      expect(defaultHidesSession('sessionA')).toBe(false)
      expect(defaultHidesSession('sessionB')).toBe(true)
      expect((await readSessionVisibility(dir)).defaultEnabled).toBe(false)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
