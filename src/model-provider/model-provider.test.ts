/**
 * 供应商文本测试：它是模型按钮旁边的独立文本，显示「供应商 · 」；
 * 当前选择与目录组的显示名从共享模型目录读取，没有 Session/选择时不渲染。
 *
 * @module dsh-session-map/model-provider/model-provider.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  createModelProvider,
  providerNameOf,
  type ModelDirectorySnapshotLike,
  type ModelDirectoriesFace,
} from './index'

/** 一个只读快照 store，测试里不触发更新。 */
function storeOf(snapshot: ModelDirectorySnapshotLike) {
  return {
    subscribe: () => () => undefined,
    getSnapshot: () => snapshot,
  }
}

/** 固定返回一个快照的模型目录服务。 */
function directoriesOf(snapshot: ModelDirectorySnapshotLike): ModelDirectoriesFace {
  return {
    directoryFor: () => ({ store: storeOf(snapshot) }),
  }
}

describe('model provider text', () => {
  it('在模型按钮旁显示「供应商 · 」文本', () => {
    const Component = createModelProvider(directoriesOf({
      current: { provider: 'qwen-token-plan-cn', model: 'deepseek-v4.1-flash-1214' },
      groups: [{ id: 'qwen-token-plan-cn', name: '通义千问' }],
    }))
    const markup = renderToStaticMarkup(React.createElement(Component, { sessionId: 'session-1' }))
    expect(markup).toContain('dsm-model-provider')
    expect(markup).toContain('通义千问')
    expect(markup).toContain('·')
    expect(markup).not.toContain('DeepSeek V4.1 Flash')
    expect(markup).not.toContain('<button')
  })

  it('目录里还没有该供应商的组时回退到供应商 id', () => {
    expect(providerNameOf({
      current: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
      groups: [],
    })).toBe('opencode-go')
  })

  it('没有当前选择时不渲染任何东西', () => {
    const Component = createModelProvider(directoriesOf({ current: null, groups: [] }))
    expect(renderToStaticMarkup(React.createElement(Component, { sessionId: 'session-1' }))).toBe('')
  })

  it('没有 Session 时不渲染，也不访问目录服务', () => {
    let calls = 0
    const Component = createModelProvider({
      directoryFor: () => {
        calls += 1
        return { store: storeOf({ current: null, groups: [] }) }
      },
    })
    expect(renderToStaticMarkup(React.createElement(Component, {}))).toBe('')
    expect(calls).toBe(0)
  })
})
