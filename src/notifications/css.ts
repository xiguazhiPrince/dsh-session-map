/**
 * Settings → 通知 页的局部样式。颜色全部取自 DSH 主题 token 或 `color-mix`，
 * 明暗主题切换时无需另配色板。前缀 `ntf-`。
 *
 * @module dsh-session-map/notifications/css
 */

/** 通知设置页样式表。 */
export const NOTIFICATIONS_CSS = `
.ntf-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.ntf-page * { box-sizing: border-box; }
.ntf-inner { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.ntf-head { display: flex; flex-direction: column; gap: 4px; }
.ntf-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.ntf-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.ntf-card { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.ntf-row { display: flex; align-items: flex-start; gap: 16px; }
.ntf-copy { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
.ntf-label { font-size: 13px; font-weight: 600; cursor: pointer; }
.ntf-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ntf-toggle { position: relative; flex: none; width: 36px; height: 20px; margin: 1px 0 0; appearance: none; -webkit-appearance: none; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l2); cursor: pointer; transition: background 0.15s ease; }
.ntf-toggle::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgb(0 0 0 / 20%); transition: transform 0.15s ease; }
.ntf-toggle:checked { background: var(--dsw-alias-brand-primary); }
.ntf-toggle:checked::after { transform: translateX(16px); }
.ntf-toggle:disabled { opacity: 0.5; cursor: default; }
.ntf-toggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.ntf-statusRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 12px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.ntf-status { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ntf-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-border-l2); }
.ntf-status[data-permission=granted] .ntf-dot { background: var(--dsw-alias-state-success-primary); }
.ntf-status[data-permission=denied] { color: var(--dsw-alias-state-error-primary); }
.ntf-status[data-permission=denied] .ntf-dot { background: var(--dsw-alias-state-error-primary); }
.ntf-status[data-permission=default] .ntf-dot { background: var(--dsw-alias-brand-primary); }
.ntf-busy { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.ntf-btn { flex: none; height: 30px; margin-left: auto; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.ntf-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.ntf-btn:disabled { opacity: 0.45; cursor: default; }
.ntf-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ntf-error { margin: 0; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.ntf-foot { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
`
