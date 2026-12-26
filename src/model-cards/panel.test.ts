/**
 * 卡片标记测试：等级按钮只出现在对应模型卡片里，选中与禁用状态可读。
 *
 * @module dsh-session-map/model-cards/panel.test
 */
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildModelCardsView, NO_REASONING_LABEL } from './model'
import { ModelCardItem } from './panel'
import type { ModelCardView, ModelDirectorySnapshotLike } from './types'

const STATE: ModelDirectorySnapshotLike = {
  current: { provider: 'opencode-go', model: 'flash' },
  groups: [
    {
      id: 'opencode-go',
      name: 'opencode-go',
      models: [
        {
          id: 'flash',
          name: 'DeepSeek V4.1 Flash',
          badge: { text: '1214' },
          reasoning: {
            defaultEffort: 'high',
            efforts: [
              { id: 'low', name: 'Low' },
              { id: 'high', name: 'High' },
            ],
          },
        },
        { id: 'plain', name: 'A Model Without Reasoning' },
      ],
    },
    {
      id: 'magpie',
      name: 'Magpie · Responses',
      models: [{
        id: 'gpt',
        name: 'GPT · Responses',
        reasoning: { efforts: [{ id: 'max', name: 'Max' }] },
      }],
    },
  ],
  failures: [],
  status: 'ready',
  pending: null,
  error: null,
}

/** 渲染一张独立卡片。 */
function renderCard(
  card: ModelCardView,
  overrides: Partial<React.ComponentProps<typeof ModelCardItem>> = {},
): string {
  const view = buildModelCardsView(STATE)
  return renderToStaticMarkup(React.createElement(ModelCardItem, {
    card,
    showProvider: view.showProviders,
    tabbableKey: view.tabbableKey,
    disabled: false,
    onChooseModel: () => undefined,
    onChooseLevel: () => undefined,
    ...overrides,
  }))
}

describe('模型卡片标记', () => {
  it('模型卡片只渲染这个模型支持的等级，当前等级选中', () => {
    const view = buildModelCardsView(STATE)
    const card = view.cards.find(item => item.modelId === 'flash') as ModelCardView
    const markup = renderCard(card)
    expect(markup).toContain('DeepSeek V4.1 Flash')
    expect(markup).toContain('1214')
    expect(markup).toContain('opencode-go')
    expect(markup).toContain('推理等级')
    expect(markup).toContain('aria-label="opencode-go · DeepSeek V4.1 Flash 1214，推理等级 Low"')
    expect(markup).toContain('aria-label="opencode-go · DeepSeek V4.1 Flash 1214，推理等级 High"')
    expect(markup.match(/aria-pressed=/g)).toHaveLength(2)
    expect(markup).not.toContain('role="menuitemradio"')
    expect(markup).toContain('data-effort-id="high"')
    expect(markup).toContain('aria-pressed="true"')
    expect(markup).not.toContain('data-option-key="[&quot;opencode-go&quot;,&quot;flash&quot;]"')
    expect(markup).toMatch(/tabindex="0"[^>]*data-effort-id="high"|data-effort-id="high"[^>]*tabindex="0"/)
  })

  it('没有等级的模型把整张卡片作为唯一选项', () => {
    const view = buildModelCardsView(STATE)
    const card = view.cards.find(item => item.modelId === 'plain') as ModelCardView
    const markup = renderCard(card)
    expect(markup).toContain('<button')
    expect(markup).toContain('data-dsm-model-card')
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).toContain(`aria-label="opencode-go · A Model Without Reasoning，${NO_REASONING_LABEL}"`)
    expect(markup).toContain(`>${NO_REASONING_LABEL}</span>`)
    expect(markup.match(/aria-pressed=/g)).toHaveLength(1)
  })

  it('选中当前模型但未指定等级时选中该模型的第一个选项', () => {
    const state: ModelDirectorySnapshotLike = {
      ...STATE,
      current: { provider: 'magpie', model: 'gpt' },
    }
    const view = buildModelCardsView(state)
    const card = view.cards.find(item => item.modelId === 'gpt') as ModelCardView
    const markup = renderCard(card, { tabbableKey: view.tabbableKey })
    expect(card.levels[0]?.label).toBe('Default')
    expect(card.levels[0]?.selected).toBe(true)
    expect(markup).toContain('data-effort-id="default"')
    expect(markup).toContain('aria-pressed="true"')
    expect(markup).toContain('Default')
  })

  it('保存中保留全部选项在无障碍树中，并以 aria-disabled 表示不可激活', () => {
    const view = buildModelCardsView(STATE)
    const card = view.cards.find(item => item.modelId === 'flash') as ModelCardView
    const markup = renderCard(card, { disabled: true })
    expect(markup.match(/aria-disabled="true"/g)).toHaveLength(2)
    expect(markup).not.toContain('disabled=""')
    expect(markup).toContain('aria-pressed="false"')
  })

  it('只有一个提供商时不重复显示提供商名称', () => {
    const state: ModelDirectorySnapshotLike = {
      ...STATE,
      groups: [STATE.groups[0] as ModelDirectorySnapshotLike['groups'][number]],
    }
    const view = buildModelCardsView(state)
    const card = view.cards.find(item => item.modelId === 'flash') as ModelCardView
    const markup = renderCard(card, { showProvider: view.showProviders })
    expect(markup).not.toContain('dsm-models__provider')
    expect(markup).toContain('DeepSeek V4.1 Flash')
  })
})
