/**
 * 会话 MCP 各入口共用的小图标，全部是 `currentColor` 的内联 SVG。
 *
 * @module dsh-session-map/mcp-manager/session-glyphs
 */
import * as React from 'react'

/** 各 MCP 入口共用的包图标。 */
export function packageGlyph(className: string): React.ReactElement {
  return React.createElement(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    React.createElement('path', { d: 'M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z' }),
    React.createElement('path', { d: 'M12 22V12' }),
    React.createElement('polyline', { points: '3.29 7 12 12 20.71 7' }),
    React.createElement('path', { d: 'm7.5 4.27 9 5.15' }),
  )
}

/** 小箭头。 */
export function caretGlyph(className: string, direction: 'down' | 'right'): React.ReactElement {
  return React.createElement(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2.4,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    React.createElement('path', { d: direction === 'down' ? 'm6 9 6 6 6-6' : 'm9 6 6 6-6 6' }),
  )
}

/** 刷新图标。 */
export function refreshGlyph(className: string): React.ReactElement {
  return React.createElement(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    React.createElement('path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }),
    React.createElement('path', { d: 'M3 3v5h5' }),
  )
}

/** 关闭图标。 */
export function closeGlyph(className: string): React.ReactElement {
  return React.createElement(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    React.createElement('path', { d: 'M18 6 6 18' }),
    React.createElement('path', { d: 'm6 6 12 12' }),
  )
}
