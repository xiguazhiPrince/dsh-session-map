/**
 * 模型卡片的纯展示组件。
 *
 * 每张卡片把模型名称与它自己的推理等级放在一起。有等级的模型以每个等级
 * 作为可切换的选项；没有等级的模型以整张卡片作为唯一的模型选项。网格常驻
 * 在页面上，选项使用原生按钮与按下状态，不冒充临时菜单。
 *
 * @module dsh-session-map/model-cards/panel
 */
import * as React from 'react'
import { CheckIcon } from './icons'
import { NO_REASONING_LABEL } from './model'
import type { LevelView, ModelCardView } from './types'

const h = React.createElement

/** 计算一个模型在可访问名称里的完整称呼。 */
function modelLabelOf(card: ModelCardView, showProvider: boolean): string {
  const base = showProvider ? `${card.providerName} · ${card.modelName}` : card.modelName
  return card.badgeText === undefined || card.badgeText === '' ? base : `${base} ${card.badgeText}`
}

/** 卡片顶部：模型身份、提供商标记和固定的选中标记位置。 */
function ModelCardTop({
  card,
  showProvider,
}: {
  readonly card: ModelCardView
  readonly showProvider: boolean
}): React.ReactElement {
  return h('span', { className: 'dsm-models__cardTop' },
    h('span', { className: 'dsm-models__identity' },
      h('span', { className: 'dsm-models__meta' },
        showProvider
          ? h('span', { className: 'dsm-models__provider' }, card.providerName)
          : null,
        card.badgeText === undefined || card.badgeText === ''
          ? null
          : h('span', { className: 'dsm-models__badge' }, card.badgeText),
      ),
      h('span', { className: 'dsm-models__modelLine' },
        h('span', { className: 'dsm-models__modelName' }, card.modelName),
      ),
    ),
    h('span', { className: 'dsm-models__checkSlot', 'aria-hidden': true },
      card.selected
        ? h('span', { className: 'dsm-models__check' }, h(CheckIcon, { size: 10 }))
        : null,
    ),
  )
}

/** 一张模型卡片的属性。 */
export interface ModelCardItemProps {
  readonly card: ModelCardView
  readonly showProvider: boolean
  /** 卡片里唯一进入 Tab 顺序的选项键。 */
  readonly tabbableKey: string | undefined
  /** 禁用时各选项保留在焦点顺序里，只拒绝激活。 */
  readonly disabled: boolean
  readonly onChooseModel: (card: ModelCardView) => void
  readonly onChooseLevel: (card: ModelCardView, level: LevelView) => void
}

/**
 * 渲染一张模型卡片。
 * @param props - 卡片视图、当前 Tab 目标与选择回调。
 * @returns 模型卡片。
 */
export function ModelCardItem({
  card, showProvider, tabbableKey, disabled, onChooseModel, onChooseLevel,
}: ModelCardItemProps): React.ReactElement {
  const modelLabel = modelLabelOf(card, showProvider)
  const cardData = {
    'data-provider-id': card.providerId,
    'data-model-id': card.modelId,
    'data-selected': card.selected ? 'true' : undefined,
    'data-dsm-model-card': '',
  }
  if (card.levels.length === 0) {
    return h('button', {
      type: 'button',
      className: 'dsm-models__card dsm-models__card--button',
      'aria-pressed': card.selected,
      'aria-label': `${modelLabel}，${NO_REASONING_LABEL}`,
      'aria-disabled': disabled ? true : undefined,
      'data-option-key': card.key,
      'data-dsm-model-option': '',
      tabIndex: card.key === tabbableKey ? 0 : -1,
      title: modelLabel,
      onClick: () => { onChooseModel(card) },
      ...cardData,
    },
      h(ModelCardTop, { card, showProvider }),
      h('span', { className: 'dsm-models__noLevels' }, NO_REASONING_LABEL),
    )
  }

  return h('div', {
    className: 'dsm-models__card',
    role: 'group',
    'aria-label': modelLabel,
    ...cardData,
  },
    h(ModelCardTop, { card, showProvider }),
    h('span', { className: 'dsm-models__levels' },
      h('span', { className: 'dsm-models__levelsLabel', 'aria-hidden': true }, '推理等级'),
      h('span', { className: 'dsm-models__chips' },
        card.levels.map(level => h('button', {
          key: level.key,
          type: 'button',
          className: 'dsm-models__chip',
          'aria-pressed': level.selected,
          'aria-label': `${modelLabel}，推理等级 ${level.label}`,
          'aria-disabled': disabled ? true : undefined,
          'data-option-key': level.key,
          'data-effort-id': level.effort ?? 'default',
          'data-selected': level.selected ? 'true' : undefined,
          'data-dsm-model-option': '',
          tabIndex: level.key === tabbableKey ? 0 : -1,
          title: `${modelLabel} · ${level.label}`,
          onClick: () => { onChooseLevel(card, level) },
        }, level.label)),
      ),
    ),
  )
}
