/**
 * Mermaid 图表预览的样式。
 *
 * 沿用 DSH 的 `--dsw-*` 主题变量，聊天里的按钮在围栏上方一条细工具栏里，右侧栏
 * 文档里的按钮追加进代码块自己的工具栏；图表区域复用代码块底色与圆角。
 *
 * @module dsh-session-map/mermaid/css
 */

/** 图表预览相关样式；类名统一 `dsm-mermaid` 前缀。 */
export const MERMAID_CSS = `
.dsm-mermaid__anchor {
  display: none;
}

.dsm-mermaid {
  min-width: 0;
}

.dsm-mermaid__bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin: 0 0 6px;
}

.dsm-mermaid__toggle {
  box-sizing: border-box;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 2px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: 12px/18px var(--dsw-font-family, system-ui, sans-serif);
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.1s, color 0.1s;
}

.dsm-mermaid__toggle--doc {
  margin-left: 4px;
  min-height: 22px;
  padding: 1px 8px;
  font: inherit;
  font-size: 11px;
  line-height: 18px;
}

.dsm-mermaid__toggle[aria-pressed='true'] {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsm-mermaid__toggle:disabled {
  opacity: 0.5;
  cursor: default;
}

.dsm-mermaid__toggle:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}

.dsm-mermaid__zoom-controls {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: 4px;
}

.dsm-mermaid__zoom-controls[hidden] {
  display: none;
}

.dsm-mermaid__zoom-button {
  box-sizing: border-box;
  min-width: 24px;
  min-height: 24px;
  padding: 2px 6px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: 12px/18px var(--dsw-font-family, system-ui, sans-serif);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.1s, color 0.1s;
}

.dsm-mermaid__zoom-button:disabled {
  opacity: 0.4;
  cursor: default;
}

.dsm-mermaid__zoom-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}

.dsm-mermaid__zoom-value {
  min-width: 48px;
}

.dsm-mermaid__zoom-controls--doc {
  margin-left: 2px;
}

.dsm-mermaid__zoom-controls--doc .dsm-mermaid__zoom-button {
  min-height: 22px;
  padding: 1px 6px;
  font: inherit;
  font-size: 11px;
  line-height: 18px;
}

.dsm-mermaid__zoom-controls--doc .dsm-mermaid__zoom-value {
  min-width: 44px;
}

@media (hover: hover) {
  .dsm-mermaid__toggle:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }

  .dsm-mermaid__zoom-button:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsm-mermaid__zoom {
  margin: 0 auto;
  zoom: var(--dsm-mermaid-zoom, 1);
}

.dsm-mermaid__diagram {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 16px;
  overflow: auto;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}

.dsm-mermaid__diagram[hidden] {
  display: none;
}

.dsm-mermaid__diagram--doc {
  border-radius: 0 0 var(--dsw-radius-lg, 12px) var(--dsw-radius-lg, 12px);
  background: transparent;
}

.dsm-mermaid__diagram svg {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}

.dsm-mermaid__status,
.dsm-mermaid__error {
  display: block;
  font: var(--dsw-font-markdown-code-block-small, 12px/18px var(--ds-font-family-code, monospace));
}

.dsm-mermaid__status {
  color: var(--dsw-alias-label-tertiary);
}

.dsm-mermaid__error {
  color: var(--dsw-alias-state-error-primary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (hover: none), (pointer: coarse) {
  .dsm-mermaid__toggle {
    min-height: 32px;
    padding: 4px 12px;
  }

  .dsm-mermaid__toggle--doc {
    min-height: 28px;
    padding: 2px 10px;
  }

  .dsm-mermaid__zoom-button {
    min-height: 32px;
    padding: 4px 8px;
  }

  .dsm-mermaid__zoom-controls--doc .dsm-mermaid__zoom-button {
    min-height: 28px;
    padding: 2px 8px;
  }
}
`
