/**
 * 常驻网格的显示范围与标记测试。
 *
 * @module dsh-session-map/model-cards/dock.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ModelCardsDock, type SessionBlankStateLike } from './dock'
import type {
  ModelDirectoryLike,
  ModelDirectorySnapshotLike,
} from './types'

const SNAPSHOT: ModelDirectorySnapshotLike = {
  current: { provider: 'opencode-go', model: 'flash', reasoningEffort: 'high' },
  groups: [{
    id: 'opencode-go',
    name: 'opencode-go',
    models: [{
      id: 'flash',
      name: 'DeepSeek V4.1 Flash',
      reasoning: {
        defaultEffort: 'high',
        efforts: [
          { id: 'low', name: 'Low' },
          { id: 'high', name: 'High' },
        ],
      },
    }],
  }],
  failures: [],
  status: 'ready',
  pending: null,
  error: null,
}

const DIRECTORY: ModelDirectoryLike = {
  store: {
    subscribe: () => () => undefined,
    getSnapshot: () => SNAPSHOT,
  },
  load: async () => SNAPSHOT,
  select: async () => ({ ok: true, value: undefined }),
}

/** 固定的会话列表选择器。 */
function sessionsOf(blank: boolean) {
  return <T,>(selector: (state: SessionBlankStateLike) => T): T =>
    selector({ byId: { 'session-1': { blank } } })
}

describe('常驻模型网格', () => {
  it('空白新会话无需任何点击就渲染全部模型卡片', () => {
    const markup = renderToStaticMarkup(React.createElement(ModelCardsDock, {
      sessionId: 'session-1',
      useSessions: sessionsOf(true),
      directory: DIRECTORY,
      resolveText: text => String(text),
    }))
    expect(markup).toContain('data-dsm-model-grid')
    expect(markup).toContain('role="group"')
    expect(markup).toContain('aria-label="模型与推理等级"')
    expect(markup).toContain('data-dsm-model-card')
    expect(markup).toContain('DeepSeek V4.1 Flash')
    expect(markup).toContain('aria-pressed="true"')
    expect(markup).toContain('tabindex="0"')
    expect(markup).not.toContain('role="menu"')
    expect(markup).not.toContain('menuitemradio')
    expect(markup).not.toContain('dsm-models__trigger')
  })

  it('已有对话不渲染网格，原有模型选择器不受影响', () => {
    const markup = renderToStaticMarkup(React.createElement(ModelCardsDock, {
      sessionId: 'session-1',
      useSessions: sessionsOf(false),
      directory: DIRECTORY,
      resolveText: text => String(text),
    }))
    expect(markup).toBe('')
  })
})
