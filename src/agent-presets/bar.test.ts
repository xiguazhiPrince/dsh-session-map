/**
 * Render tests for the flat preset cards.
 *
 * @module dsh-session-map/agent-presets/bar.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  PresetBarView,
  createAgentPresetBar,
  type PresetBarRuntime,
  type SessionListLike,
} from './bar'
import type { PresetTranslate } from './model'
import type { PresetBarState, PresetSelectResult } from './store'

const dictionary: Record<string, string> = {
  presetStandardName: '标准模式',
  presetStandardDescription: '处理代码、文件和资料。',
  presetChatName: '聊天模式',
  presetChatDescription: '联网搜索与阅读链接。',
  presetCordisName: '创造模式',
  presetCordisDescription: '用对话定制 DSH。',
  noDescription: '暂无描述。',
}
const translate: PresetTranslate = key => dictionary[key] ?? key

const options = [
  { id: 'standard' },
  { id: 'chat' },
  { id: 'cordis' },
] as const

describe('PresetBarView', () => {
  it('renders nothing without options', () => {
    const markup = renderToStaticMarkup(React.createElement(PresetBarView, {
      options: [],
      currentId: '',
      translate,
      onSelect: () => {},
    }))
    expect(markup).toBe('')
  })

  it('renders one card per option with names, descriptions and the selected marker', () => {
    const markup = renderToStaticMarkup(React.createElement(PresetBarView, {
      options,
      currentId: 'chat',
      translate,
      onSelect: () => {},
    }))
    expect(markup).toContain('aria-label="选择会话模式"')
    expect(markup).toContain('role="group"')
    expect(markup).toContain('标准模式')
    expect(markup).toContain('处理代码、文件和资料。')
    expect(markup).toContain('聊天模式')
    expect(markup).toContain('联网搜索与阅读链接。')
    expect(markup).toContain('创造模式')
    expect(markup.match(/class="dsm-presets__card"/g)).toHaveLength(3)
    expect(markup).toContain('data-preset-id="chat" data-selected="true" aria-pressed="true"')
    expect(markup).toContain('data-preset-id="standard" aria-pressed="false"')
    expect(markup).toContain('dsm-presets__check')
  })

  it('shows a spinner and busy state for the pending card and dims the row', () => {
    const markup = renderToStaticMarkup(React.createElement(PresetBarView, {
      options,
      currentId: 'standard',
      pendingId: 'chat',
      translate,
      onSelect: () => {},
    }))
    expect(markup).toContain('data-busy="true"')
    expect(markup).toContain('data-preset-id="chat" data-pending="true" aria-pressed="false" aria-busy="true"')
    expect(markup).toContain('dsm-presets__spinner')
    expect(markup).toContain('dsm-presets__check')
    expect(markup).not.toContain('dsm-presets__error')
  })

  it('renders an error alert below the row', () => {
    const markup = renderToStaticMarkup(React.createElement(PresetBarView, {
      options,
      currentId: 'standard',
      error: '无法切换到「聊天模式」：会话已固定',
      translate,
      onSelect: () => {},
    }))
    expect(markup).toContain('role="alert"')
    expect(markup).toContain('无法切换到「聊天模式」：会话已固定')
  })

  it('falls back to the id and a Chinese empty description when the dictionary is missing', () => {
    const missing: PresetTranslate = key => key
    const markup = renderToStaticMarkup(React.createElement(PresetBarView, {
      options: [{ id: 'standard' }],
      currentId: '',
      translate: missing,
      onSelect: () => {},
    }))
    expect(markup).toContain('>standard<')
    expect(markup).toContain('暂无描述。')
  })
})

const readyState: PresetBarState = {
  status: 'ready',
  error: null,
  options: [
    { id: 'standard' },
    { id: 'chat' },
    { id: 'cordis' },
  ],
  defaultId: 'standard',
}

const sessionList: SessionListLike = {
  byId: {
    s1: { blank: true, projectionValues: { agentPreset: 'chat' } },
    started: { blank: false, projectionValues: { agentPreset: 'chat' } },
  },
}

describe('createAgentPresetBar', () => {
  it('renders the cards on a blank hero session with the projected preset selected', () => {
    const state = readyState
    const runtime: PresetBarRuntime = {
      store: { getSnapshot: () => state, subscribe: () => () => {} },
      ensureRoster: async () => {},
      loadComposed: async () => undefined,
      selectPreset: async (): Promise<PresetSelectResult> => ({ ok: true, id: 'chat' }),
    }
    const Bar = createAgentPresetBar(runtime)
    const markup = renderToStaticMarkup(React.createElement(Bar, {
      sessionId: 's1',
      t: translate,
      useSessions: selector => selector(sessionList),
    }))
    expect(markup).toContain('标准模式')
    expect(markup).toContain('data-preset-id="chat" data-selected="true"')
    expect(markup.match(/dsm-presets__card/g)).toHaveLength(3)
  })

  it('renders nothing for a started conversation or when no options are loaded', () => {
    const state = readyState
    const runtime: PresetBarRuntime = {
      store: { getSnapshot: () => state, subscribe: () => () => {} },
      ensureRoster: async () => {},
      loadComposed: async () => undefined,
      selectPreset: async (): Promise<PresetSelectResult> => ({ ok: true, id: 'chat' }),
    }
    const Bar = createAgentPresetBar(runtime)
    const started = renderToStaticMarkup(React.createElement(Bar, {
      sessionId: 'started',
      t: translate,
      useSessions: selector => selector(sessionList),
    }))
    expect(started).toBe('')

    const loadingRuntime: PresetBarRuntime = {
      ...runtime,
      store: {
        getSnapshot: () => ({ status: 'loading', error: null, options: [], defaultId: '' }),
        subscribe: () => () => {},
      },
    }
    const LoadingBar = createAgentPresetBar(loadingRuntime)
    const loading = renderToStaticMarkup(React.createElement(LoadingBar, {
      sessionId: 's1',
      t: translate,
      useSessions: selector => selector(sessionList),
    }))
    expect(loading).toBe('')
  })

  it('renders the fallback id when the slot carries no translator', () => {
    const state = readyState
    const runtime: PresetBarRuntime = {
      store: { getSnapshot: () => state, subscribe: () => () => {} },
      ensureRoster: async () => {},
      loadComposed: async () => undefined,
      selectPreset: async () => ({ ok: true, id: 'chat' }),
    }
    const Bar = createAgentPresetBar(runtime)
    const markup = renderToStaticMarkup(React.createElement(Bar, {
      sessionId: 's1',
      useSessions: selector => selector(sessionList),
    }))
    expect(markup).toContain('>standard<')
    expect(markup).toContain('暂无描述。')
  })
})
