/**
 * 「子智能体分叉」设置页测试：模型选项整理、缺失模型的保留、静态渲染、
 * 加载/保存错误标记和禁用的操作。
 *
 * @module dsh-session-map/fork-default-model/client.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  buildForkModelChoices,
  ForkDefaultModelPage,
  type ForkModelCatalogGroup,
  type ForkDefaultModelPageProps as ForkModelPageProps,
} from './client'

const GROUPS: readonly ForkModelCatalogGroup[] = [
  {
    id: 'opencode-go',
    name: 'opencode-go',
    models: [{ id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash' }],
  },
  { id: 'deepseek-official', name: 'DeepSeek API', models: [{ id: 'deepseek-flash' }] },
  { id: 'empty', name: '空列表', models: [] },
]

function render(overrides: Partial<ForkModelPageProps> = {}): string {
  return renderToStaticMarkup(React.createElement(ForkDefaultModelPage, {
    loading: false,
    saving: false,
    error: null,
    notice: null,
    groups: buildForkModelChoices(GROUPS, null),
    value: null,
    onSelect: () => {},
    onRetry: () => {},
    ...overrides,
  }))
}

describe('buildForkModelChoices', () => {
  it('按提供商分组，模型名缺失时退回 id，空分组被忽略', () => {
    expect(buildForkModelChoices(GROUPS, null)).toEqual([
      {
        id: 'opencode-go', label: 'opencode-go',
        choices: [{ provider: 'opencode-go', model: 'deepseek-v4.1-flash', label: 'DeepSeek V4.1 Flash' }],
      },
      {
        id: 'deepseek-official', label: 'DeepSeek API',
        choices: [{ provider: 'deepseek-official', model: 'deepseek-flash', label: 'deepseek-flash' }],
      },
    ])
  })

  it('已保存但不在目录中的模型保留在最前面，并继续可选择', () => {
    const saved = { provider: 'removed-provider', model: 'removed-model' }
    const groups = buildForkModelChoices(GROUPS, saved)
    expect(groups[0]).toEqual({
      id: '__saved__', label: '已保存但当前不可用',
      choices: [{ provider: 'removed-provider', model: 'removed-model', label: 'removed-provider / removed-model' }],
    })
    expect(groups).toHaveLength(3)
  })

  it('已保存模型在目录中时不重复添加缺失分组', () => {
    const groups = buildForkModelChoices(GROUPS, { provider: 'opencode-go', model: 'deepseek-v4.1-flash' })
    expect(groups.map(group => group.id)).toEqual(['opencode-go', 'deepseek-official'])
  })
})

describe('ForkDefaultModelPage', () => {
  it('始终提供跟随内置默认模型选项，并列出模型分组', () => {
    const markup = render()
    expect(markup).toContain('子智能体分叉')
    expect(markup).toContain('跟随内置「子智能体默认模型」')
    expect(markup).toContain('optgroup')
    expect(markup).toContain('DeepSeek V4.1 Flash')
    expect(markup).toContain('deepseek-flash')
    expect(markup).not.toContain('disabled=""')
  })

  it('加载中禁用保存区域并显示进度', () => {
    const markup = render({ loading: true, groups: [], value: null })
    expect(markup).toContain('正在读取模型列表…')
    expect(markup).toMatch(/<select[^>]*disabled=""/)
    expect(markup).toMatch(/<button[^>]*disabled=""/)
  })

  it('保存中禁用控件并显示保存进度', () => {
    const markup = render({ saving: true, value: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' } })
    expect(markup).toContain('正在保存…')
    expect(markup).toMatch(/<select[^>]*disabled=""/)
    expect(markup).toMatch(/<button[^>]*disabled=""/)
  })

  it('加载失败显示 alert 与重新读取按钮', () => {
    const markup = render({ error: '读取失败：连接中断', groups: [] })
    expect(markup).toContain('role="alert"')
    expect(markup).toContain('读取失败：连接中断')
    expect(markup).toContain('重新读取')
  })

  it('保存成功显示已保存提示', () => {
    const markup = render({ notice: '已保存' })
    expect(markup).toContain('已保存')
    expect(markup).toContain('aria-live="polite"')
  })
})
