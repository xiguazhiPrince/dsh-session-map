/**
 * Tests for the pure agent-preset card rules.
 *
 * @module dsh-session-map/agent-presets/model.test
 */
import { describe, expect, it } from 'vitest'
import {
  defaultPresetId,
  failureReason,
  isBuiltInPreset,
  noDescriptionText,
  presetDisplayText,
  requiresCodingTools,
  selectablePresets,
  type PresetRow,
  type PresetTranslate,
} from './model'

const roster: PresetRow[] = [
  { id: 'standard', isDefault: true },
  { id: 'chat' },
  { id: 'ptc' },
  { id: 'minimal' },
  { id: 'cordis' },
  { id: 'broken', broken: 'bad config' },
  { id: 'review', name: 'Review', description: 'Reviews a change.' },
]

const dictionary: Record<string, string> = {
  presetStandardName: '标准模式',
  presetStandardDescription: '标准说明',
  presetChatName: '聊天模式',
  presetChatDescription: '聊天说明',
  presetPtcName: 'PTC 模式',
  presetPtcDescription: 'PTC 说明',
  presetMinimalName: '极简模式',
  presetMinimalDescription: '极简说明',
  presetCordisName: '创造模式',
  presetCordisDescription: '创造说明',
  noDescription: '暂无描述',
}
const translate: PresetTranslate = key => dictionary[key] ?? key

describe('preset classification', () => {
  it('treats unnamed shipped ids as built-in and named overrides as custom', () => {
    expect(isBuiltInPreset({ id: 'standard' })).toBe(true)
    expect(isBuiltInPreset({ id: 'standard', name: 'My standard' })).toBe(false)
    expect(isBuiltInPreset({ id: 'review' })).toBe(false)
  })

  it('gates only the shipped PTC and Minimal presets on coding tools', () => {
    expect(requiresCodingTools({ id: 'ptc' })).toBe(true)
    expect(requiresCodingTools({ id: 'minimal' })).toBe(true)
    expect(requiresCodingTools({ id: 'standard' })).toBe(false)
    expect(requiresCodingTools({ id: 'ptc', name: 'Custom PTC' })).toBe(false)
    expect(requiresCodingTools({ id: 'review' })).toBe(false)
  })
})

describe('selectablePresets', () => {
  it('drops broken presets and keeps declaration order and metadata', () => {
    const options = selectablePresets(roster, true)
    expect(options.map(option => option.id)).toEqual(['standard', 'chat', 'ptc', 'minimal', 'cordis', 'review'])
    expect(options.find(option => option.id === 'review')).toEqual({
      id: 'review',
      name: 'Review',
      description: 'Reviews a change.',
    })
  })

  it('hides PTC and Minimal when coding tools are off', () => {
    const options = selectablePresets(roster, false)
    expect(options.map(option => option.id)).toEqual(['standard', 'chat', 'cordis', 'review'])
  })
})

describe('defaultPresetId', () => {
  it('returns the marked default while it is offered', () => {
    const options = selectablePresets(roster, true)
    expect(defaultPresetId(roster, options)).toBe('standard')
  })

  it('falls back to the first offered preset when the default was filtered out', () => {
    const rows: PresetRow[] = [
      { id: 'standard' },
      { id: 'ptc', isDefault: true },
    ]
    const options = selectablePresets(rows, false)
    expect(options.map(option => option.id)).toEqual(['standard'])
    expect(defaultPresetId(rows, options)).toBe('standard')
  })

  it('returns an empty id when nothing is selectable', () => {
    expect(defaultPresetId([], [])).toBe('')
    expect(defaultPresetId(roster, [])).toBe('')
  })
})

describe('presetDisplayText', () => {
  it('resolves built-in copy through the shared dictionary', () => {
    expect(presetDisplayText({ id: 'standard' }, translate)).toEqual({
      name: '标准模式',
      description: '标准说明',
    })
  })

  it('falls back to the preset metadata or id when the dictionary is missing', () => {
    const missing: PresetTranslate = key => key
    expect(presetDisplayText({ id: 'standard' }, missing)).toEqual({ name: 'standard' })
    expect(presetDisplayText({ id: 'review', name: 'Review', description: 'Reads code.' }, missing)).toEqual({
      name: 'Review',
      description: 'Reads code.',
    })
    expect(noDescriptionText(missing)).toBe('暂无描述。')
    expect(noDescriptionText(translate)).toBe('暂无描述')
  })

  it('keeps custom presets untranslated even with a full dictionary', () => {
    expect(presetDisplayText({ id: 'review', name: 'Review', description: 'Reads code.' }, translate)).toEqual({
      name: 'Review',
      description: 'Reads code.',
    })
  })
})

describe('failureReason', () => {
  it('prefers details.reason then the error message then the fallback', () => {
    expect(failureReason({ message: 'generic', details: { reason: 'busy' } }, 'fallback')).toBe('busy')
    expect(failureReason({ message: 'generic', details: {} }, 'fallback')).toBe('generic')
    expect(failureReason({ details: { reason: '' } }, 'fallback')).toBe('fallback')
    expect(failureReason(null, 'fallback')).toBe('fallback')
    expect(failureReason(new Error('boom'), 'fallback')).toBe('boom')
  })
})
