/**
 * Tests for the roster controller and Host call wrappers.
 *
 * @module dsh-session-map/agent-presets/store.test
 */
import { describe, expect, it } from 'vitest'
import type { PresetRow } from './model'
import {
  AgentPresetBarController,
  composedPreset,
  selectPreset,
  type AgentPresetsRemote,
  type RemoteResult,
} from './store'

const rows: PresetRow[] = [
  { id: 'standard', isDefault: true },
  { id: 'chat' },
  { id: 'ptc' },
  { id: 'minimal' },
  { id: 'cordis' },
  { id: 'broken', broken: 'bad config' },
  { id: 'review', name: 'Review', description: 'Reviews a change.' },
]

function remote(overrides: Partial<AgentPresetsRemote> = {}): AgentPresetsRemote {
  return {
    list: async () => ({ ok: true, value: { presets: rows } }),
    composed: async () => ({ ok: true, value: null }),
    select: async (_sessionId, presetId) => ({ ok: true, value: presetId }),
    ...overrides,
  }
}

describe('AgentPresetBarController', () => {
  it('loads the roster, removes broken rows and remembers the default', async () => {
    const controller = new AgentPresetBarController(remote())
    let notifications = 0
    controller.store.subscribe(() => { notifications += 1 })
    await controller.refresh()
    const state = controller.store.getSnapshot()
    expect(state.status).toBe('ready')
    expect(state.error).toBeNull()
    expect(state.options.map(option => option.id)).toEqual(['standard', 'chat', 'ptc', 'minimal', 'cordis', 'review'])
    expect(state.defaultId).toBe('standard')
    expect(notifications).toBeGreaterThan(0)
  })

  it('refilters the loaded roster when coding tools turn off and back on', async () => {
    const controller = new AgentPresetBarController(remote())
    await controller.refresh()
    controller.setDeveloperTools(false)
    expect(controller.store.getSnapshot().options.map(option => option.id))
      .toEqual(['standard', 'chat', 'cordis', 'review'])
    controller.setDeveloperTools(true)
    expect(controller.store.getSnapshot().options.map(option => option.id))
      .toEqual(['standard', 'chat', 'ptc', 'minimal', 'cordis', 'review'])
  })

  it('keeps the default on an offered preset when the marked default is hidden', async () => {
    const controller = new AgentPresetBarController(remote({
      list: async () => ({ ok: true, value: { presets: [
        { id: 'standard' },
        { id: 'ptc', isDefault: true },
      ] } }),
    }))
    await controller.refresh()
    controller.setDeveloperTools(false)
    expect(controller.store.getSnapshot().defaultId).toBe('standard')
  })

  it('treats an unavailable gateway as an empty roster', async () => {
    const controller = new AgentPresetBarController(remote({
      list: async () => ({ ok: false, error: { code: 'gateway/invocation-unavailable', message: 'off' } }),
    }))
    await controller.refresh()
    expect(controller.store.getSnapshot()).toEqual({
      status: 'unavailable', error: null, options: [], defaultId: '',
    })
  })

  it('reports list failures while keeping previously loaded options', async () => {
    let fail = false
    const controller = new AgentPresetBarController(remote({
      list: async () => fail
        ? { ok: false, error: { code: 'host/error', message: '读取失败' } }
        : { ok: true, value: { presets: rows } },
    }))
    await controller.refresh()
    fail = true
    await controller.refresh()
    const state = controller.store.getSnapshot()
    expect(state.status).toBe('ready')
    expect(state.error).toBe('读取失败')
    expect(state.options).toHaveLength(6)
  })

  it('reports a thrown list failure as an error when no options exist', async () => {
    const controller = new AgentPresetBarController(remote({
      list: async () => { throw new Error('网络断了') },
    }))
    await controller.refresh()
    expect(controller.store.getSnapshot().status).toBe('error')
    expect(controller.store.getSnapshot().error).toBe('网络断了')
  })

  it('only lets the newest overlapping refresh publish', async () => {
    let resolveFirst: ((value: RemoteResult<{ presets: readonly PresetRow[] }>) => void) | undefined
    const first = new Promise<RemoteResult<{ presets: readonly PresetRow[] }>>((resolve) => { resolveFirst = resolve })
    let calls = 0
    const controller = new AgentPresetBarController(remote({
      list: async () => {
        calls += 1
        return calls === 1 ? await first : { ok: true, value: { presets: [{ id: 'chat', isDefault: true }] } }
      },
    }))
    const older = controller.refresh()
    await controller.refresh()
    resolveFirst?.({ ok: true, value: { presets: [{ id: 'standard', isDefault: true }] } })
    await older
    expect(controller.store.getSnapshot().options.map(option => option.id)).toEqual(['chat'])
    expect(controller.store.getSnapshot().defaultId).toBe('chat')
  })

  it('ensure skips an already loaded or empty roster and loads from idle/error', async () => {
    let calls = 0
    const controller = new AgentPresetBarController(remote({
      list: async () => {
        calls += 1
        if (calls === 1) throw new Error('offline')
        return { ok: true, value: { presets: rows } }
      },
    }))
    await controller.ensure()
    expect(calls).toBe(1)
    await controller.ensure()
    expect(calls).toBe(2)
    await controller.ensure()
    expect(calls).toBe(2)
  })

  it('loads nothing into the state when the roster is empty', async () => {
    const controller = new AgentPresetBarController(remote({
      list: async () => ({ ok: true, value: { presets: [] } }),
    }))
    await controller.refresh()
    expect(controller.store.getSnapshot()).toEqual({
      status: 'unavailable', error: null, options: [], defaultId: '',
    })
  })
})

describe('Host wrappers', () => {
  it('returns the composed preset when the Host answers one', async () => {
    expect(await composedPreset(remote({ composed: async () => ({ ok: true, value: 'chat' }) }), 's1')).toBe('chat')
    expect(await composedPreset(remote({ composed: async () => ({ ok: true, value: null }) }), 's1')).toBeUndefined()
    expect(await composedPreset(remote({ composed: async () => ({ ok: false, error: { message: 'no' } }) }), 's1'))
      .toBeUndefined()
    expect(await composedPreset(remote({ composed: async () => { throw new Error('boom') } }), 's1')).toBeUndefined()
  })

  it('reports the committed preset id or the refusal reason', async () => {
    expect(await selectPreset(remote({ select: async () => ({ ok: true, value: 'cordis' }) }), 's1', 'standard'))
      .toEqual({ ok: true, id: 'cordis' })
    expect(await selectPreset(remote({
      select: async () => ({ ok: false, error: { message: 'generic', details: { reason: '会话已固定' } } }),
    }), 's1', 'chat')).toEqual({ ok: false, reason: '会话已固定' })
    expect(await selectPreset(remote({
      select: async () => { throw new Error('断线') },
    }), 's1', 'chat')).toEqual({ ok: false, reason: '断线' })
  })
})
