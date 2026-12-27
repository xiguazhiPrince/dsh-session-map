/**
 * Settings →「子智能体分叉」页的局部样式。颜色使用 DSH 主题 token，
 * 明暗主题切换无需另配色板。前缀 `fdm-`。
 *
 * @module dsh-session-map/fork-default-model/css
 */

/** 设置页样式表。 */
export const FORK_DEFAULT_MODEL_CSS = `
.fdm-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.fdm-page * { box-sizing: border-box; }
.fdm-inner { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.fdm-head { display: flex; flex-direction: column; gap: 4px; }
.fdm-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.fdm-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.fdm-card { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.fdm-field { display: flex; flex-direction: column; gap: 6px; }
.fdm-label { font-size: 13px; font-weight: 600; }
.fdm-select { width: 100%; min-height: 34px; padding: 5px 30px 5px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.fdm-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.fdm-select:disabled { opacity: 0.6; cursor: progress; }
.fdm-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.fdm-statusRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 10px; border-top: 0.5px solid var(--dsw-alias-border-l1); min-height: 30px; }
.fdm-status { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.fdm-status[data-kind="saved"] { color: var(--dsw-alias-state-success-primary); }
.fdm-status[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
.fdm-btn { flex: none; height: 30px; margin-left: auto; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.fdm-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.fdm-btn:disabled { opacity: 0.45; cursor: default; }
.fdm-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.fdm-error { margin: 0; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; white-space: pre-wrap; }
.fdm-foot { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
`
