/**
 * 模型卡片视图测试：模型顺序、各模型自己的推理选项、选中状态与键盘入口。
 *
 * @module dsh-session-map/model-cards/model.test
 */
import { describe, expect, it } from 'vitest'
import {
  buildModelCardsView,
  currentLocaleOf,
  effortChoicesFor,
  modelOperationFailure,
  orderModelProviders,
  PROVIDER_DEFAULT_LABEL,
  providerDisplayName,
  resolveBadgeTextOf,
} from './model'
import type {
  ModelCatalogModelLike,
  ModelDirectorySnapshotLike,
  ModelProviderGroupLike,
} from './types'

const THIRD_PARTY: ModelProviderGroupLike = {
  id: 'opencode-go',
  name: 'opencode-go',
  models: [{
    id: 'deepseek-v4.1-flash',
    name: 'DeepSeek V4.1 Flash',
    reasoning: {
      defaultEffort: 'high',
      efforts: [
        { id: 'low', name: 'Low' },
        { id: 'medium', name: 'Medium' },
        { id: 'high', name: 'High' },
      ],
    },
    badge: { text: '1214', tone: 'brand' },
  }],
}

const ACCOUNT: ModelProviderGroupLike = {
  id: 'deepseek-account',
  name: 'DeepSeek Account',
  models: [
    {
      id: 'deepseek-flash',
      name: 'DeepSeek Flash',
      reasoning: {
        defaultEffort: 'low',
        efforts: [
          { id: 'off', name: 'Off' },
          { id: 'low', name: 'Low' },
          { id: 'high', name: 'High' },
        ],
      },
    },
    {
      id: 'deepseek-fast',
      name: 'DeepSeek Fast',
    },
  ],
}

const OFFICIAL: ModelProviderGroupLike = {
  id: 'deepseek-official',
  name: 'DeepSeek API',
  models: [{
    id: 'deepseek-reasoner',
    name: 'DeepSeek Reasoner',
    reasoning: {
      defaultEffort: 'off',
      efforts: [
        { id: 'off', name: 'Off' },
        { id: 'high', name: 'High' },
      ],
    },
  }],
}

const MIXED: ModelProviderGroupLike = {
  id: 'magpie',
  name: 'Magpie · Responses',
  models: [{
    id: 'gpt',
    name: 'GPT · Responses',
    reasoning: {
      efforts: [
        { id: 'low', name: 'Low' },
        { id: 'medium', name: 'Medium' },
        { id: 'high', name: 'High' },
        { id: 'xhigh', name: 'Extra high' },
        { id: 'max', name: 'Max' },
      ],
    },
  }],
}

/** 一份可被单个用例覆盖字段的目录快照。 */
function snapshot(
  overrides: Partial<ModelDirectorySnapshotLike> = {},
): ModelDirectorySnapshotLike {
  return {
    current: null,
    groups: [THIRD_PARTY, ACCOUNT, OFFICIAL, MIXED],
    failures: [],
    status: 'ready',
    pending: null,
    error: null,
    ...overrides,
  }
}

describe('模型卡片视图', () => {
  it('DeepSeek 账号与官方通道排在第三方之前，第三方保持原顺序', () => {
    const ordered = orderModelProviders([THIRD_PARTY, MIXED, OFFICIAL, ACCOUNT])
    expect(ordered.map(group => group.id)).toEqual([
      'deepseek-account',
      'deepseek-official',
      'opencode-go',
      'magpie',
    ])
    expect(providerDisplayName(ACCOUNT)).toBe('DeepSeek 账号')
    expect(providerDisplayName({ id: 'custom', name: '' })).toBe('custom')
  })

  it('每个模型只拿到自己声明的推理等级，DeepSeek 默认隐藏 off', () => {
    const account = ACCOUNT.models[0] as ModelCatalogModelLike
    expect(effortChoicesFor('deepseek-account', account).map(choice => choice.label)).toEqual([
      'Low',
      'High',
    ])
    const official = OFFICIAL.models[0] as ModelCatalogModelLike
    expect(effortChoicesFor('deepseek-official', official).map(choice => choice.label)).toEqual([
      'Off',
      'High',
    ])
    const magpie = MIXED.models[0] as ModelCatalogModelLike
    expect(effortChoicesFor('magpie', magpie).map(choice => choice.label)).toEqual([
      PROVIDER_DEFAULT_LABEL,
      'Low',
      'Medium',
      'High',
      'Extra high',
      'Max',
    ])
    expect(effortChoicesFor('custom', ACCOUNT.models[1] as ModelCatalogModelLike)).toEqual([])
  })

  it('选中当前模型的生效等级，其他模型不显示选中等级', () => {
    const view = buildModelCardsView(snapshot({
      current: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
    }))
    const selected = view.cards.find(card => card.selected)
    expect(selected?.modelId).toBe('deepseek-v4.1-flash')
    expect(selected?.levels.find(level => level.selected)?.label).toBe('High')
    expect(view.cards.filter(card => card.selected)).toHaveLength(1)
    expect(view.cards.flatMap(card => card.levels).filter(level => level.selected)).toHaveLength(1)
    expect(view.selectedOptionKey).toBe(selected?.levels.find(level => level.selected)?.key)
    expect(view.tabbableKey).toBe(view.selectedOptionKey)
  })

  it('没有默认等级的模型把 Default 作为可选等级；当前未指定时选中 Default', () => {
    const view = buildModelCardsView(snapshot({
      current: { provider: 'magpie', model: 'gpt' },
    }))
    const card = view.cards.find(item => item.providerId === 'magpie')
    expect(card?.levels[0]?.label).toBe(PROVIDER_DEFAULT_LABEL)
    expect(card?.levels[0]?.effort).toBeUndefined()
    expect(card?.levels.find(level => level.selected)?.label).toBe(PROVIDER_DEFAULT_LABEL)
  })

  it('没有推理元数据的模型只保留一个整卡选项，选中态落在卡片上', () => {
    const view = buildModelCardsView(snapshot({
      current: { provider: 'deepseek-account', model: 'deepseek-fast' },
    }))
    const card = view.cards.find(item => item.modelId === 'deepseek-fast')
    expect(card?.levels).toEqual([])
    expect(card?.selected).toBe(true)
    expect(view.selectedOptionKey).toBe(card?.key)
    expect(view.showProviders).toBe(true)
  })

  it('多提供商时展示提供商名称，只有一个提供商时省略', () => {
    expect(buildModelCardsView(snapshot()).showProviders).toBe(true)
    expect(buildModelCardsView(snapshot({ groups: [THIRD_PARTY] })).showProviders).toBe(false)
    const cards = buildModelCardsView(snapshot()).cards
    expect(cards.find(card => card.providerId === 'deepseek-account')?.providerName).toBe('DeepSeek 账号')
    expect(cards.find(card => card.providerId === 'magpie')?.providerName).toBe('Magpie · Responses')
  })

  it('保存中的选择让整个网格暂时不可激活', () => {
    const busy = buildModelCardsView(snapshot({
      current: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
      status: 'selecting',
      pending: { provider: 'magpie', model: 'gpt', reasoningEffort: 'max' },
    }))
    expect(busy.busy).toBe(true)
    expect(buildModelCardsView(snapshot()).busy).toBe(false)
  })

  it('当前组合已不存在时仍展示全部卡片，并从第一个选项进入键盘导航', () => {
    const view = buildModelCardsView(snapshot({
      current: { provider: 'gone', model: 'gone' },
      status: 'ready',
    }))
    expect(view.cards.some(card => card.selected)).toBe(false)
    expect(view.selectedOptionKey).toBeUndefined()
    expect(view.tabbableKey).toBe(view.cards[0]?.levels[0]?.key)
  })

  it('资料标记按当前语言解析，缺失时回退', () => {
    expect(resolveBadgeTextOf('1214', 'zh-CN')).toBe('1214')
    expect(resolveBadgeTextOf({ 'zh-CN': '预览', en: 'Preview' }, 'zh-CN')).toBe('预览')
    expect(resolveBadgeTextOf({ en: 'Preview' }, 'zh-CN')).toBe('Preview')
    expect(resolveBadgeTextOf({ fr: 'Aperçu' }, 'zh-CN')).toBe('Aperçu')
    expect(resolveBadgeTextOf({}, 'zh-CN')).toBe('')
    expect(currentLocaleOf({ getLocale: () => ({ locale: 'en-US' }) })).toBe('en-US')
    expect(currentLocaleOf({ getSnapshot: () => ({ id: 'zh-CN' }) })).toBe('zh-CN')
    expect(currentLocaleOf({ getLocale: () => ({ active: 'ja' }) })).toBe('ja')
    expect(currentLocaleOf(undefined)).toBe('zh')
    const view = buildModelCardsView(snapshot({
      current: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
    }), () => '已翻译')
    expect(view.cards.find(card => card.modelId === 'deepseek-v4.1-flash')?.badgeText).toBe('已翻译')
  })

  it('会话被占用时给出产品一致的说明，其余失败保留原始详情', () => {
    expect(modelOperationFailure({ code: 'session/writer-held', message: 'busy' }))
      .toContain('当前会话已被占用')
    expect(modelOperationFailure({ code: 'E_FAIL', message: '保存失败' }))
      .toBe('模型操作失败：E_FAIL: 保存失败')
    expect(modelOperationFailure(undefined)).toBe('模型操作失败：未知错误')
  })
})
