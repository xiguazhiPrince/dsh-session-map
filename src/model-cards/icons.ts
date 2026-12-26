/**
 * 模型卡片使用的内联图标。
 *
 * 勾选标记跟随文字颜色，并对辅助技术隐藏；选中状态由按钮的
 * `aria-pressed` 属性承载。
 *
 * @module dsh-session-map/model-cards/icons
 */
import * as React from 'react'

/** 图标组件接收的外观参数。 */
export interface IconProps {
  readonly className?: string | undefined
  readonly size?: number | undefined
}

/**
 * 选中卡片右上角的勾选标记。
 * @param props - 尺寸与类名。
 * @returns 勾选图标。
 */
export function CheckIcon({ className, size = 11 }: IconProps): React.ReactElement {
  return React.createElement('svg', {
    className,
    width: size,
    height: size,
    viewBox: '0 0 12 12',
    fill: 'none',
    'aria-hidden': true,
    focusable: false,
  }, React.createElement('path', {
    d: 'M2.4 6.2 4.9 8.7 9.6 3.6',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }))
}
