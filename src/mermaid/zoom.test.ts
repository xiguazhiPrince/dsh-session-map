/**
 * 图表缩放共享逻辑的单元测试。
 *
 * @module dsh-session-map/mermaid/zoom.test
 */
import { describe, expect, it } from 'vitest'
import {
  clampMermaidZoom,
  MERMAID_MAX_ZOOM,
  MERMAID_MIN_ZOOM,
  MERMAID_ZOOM_STEP,
  mermaidZoomLabel,
} from './zoom'

describe('clampMermaidZoom', () => {
  it('clamps to the allowed range and rounds float noise', () => {
    expect(clampMermaidZoom(0.1)).toBe(MERMAID_MIN_ZOOM)
    expect(clampMermaidZoom(10)).toBe(MERMAID_MAX_ZOOM)
    expect(clampMermaidZoom(1 + MERMAID_ZOOM_STEP)).toBe(1.25)
    expect(clampMermaidZoom(0.1 + 0.2 + 1)).toBe(1.3)
    expect(clampMermaidZoom(Number.NaN)).toBe(1)
  })
})

describe('mermaidZoomLabel', () => {
  it('formats a zoom factor as a rounded percentage', () => {
    expect(mermaidZoomLabel(1)).toBe('100%')
    expect(mermaidZoomLabel(1.25)).toBe('125%')
    expect(mermaidZoomLabel(0.5)).toBe('50%')
  })
})
