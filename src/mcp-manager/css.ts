/**
 * Component-local stylesheet for the MCP manager tab.
 *
 * Every color is a Harness theme token, so light and dark themes both work.
 *
 * @module dsh-session-map/mcp-manager/css
 */

/**
 * Component-local stylesheet; every color is a Harness theme token.
 *
 * Visual rules match session-map / agent-instructions: 0.5px hairlines for
 * internal dividers, 1px card outlines, brand color only for selection.
 */
export const MCP_MANAGER_CSS = `
.mcp-page { box-sizing: border-box; height: 100%; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.mcp-page * { box-sizing: border-box; }
.mcp-shell { display: flex; flex-direction: column; gap: 12px; height: 100%; min-height: 0; padding: 0 0 16px; }
.mcp-header { display: flex; flex-direction: column; gap: 12px; padding: 18px 24px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.mcp-head { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mcp-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.4; }
.mcp-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.mcp-toolbar, .mcp-toolbarRow, .mcp-detailActions, .mcp-emptyActions, .mcp-statusActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mcp-toolbarRow { gap: 10px; }
.mcp-btn { flex: none; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.mcp-btn:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.mcp-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mcp-btn:disabled { cursor: default; opacity: 0.5; }
/*
 * Filled primary: brand fill + bg-base text (brand is light on dark themes).
 * Re-assert background/color on hover — the generic .mcp-btn:hover otherwise
 * paints bg-layer-2 and leaves bg-base text, which vanishes on dark themes.
 */
.mcp-btn--primary,
.mcp-btn--primary:hover:not(:disabled),
.mcp-btn--primary:focus-visible {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.mcp-btn--primary:hover:not(:disabled) { filter: brightness(1.08); }
.mcp-btn--danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l2)); }
.mcp-btn--auth { border: none; background: #b45309; color: #fff; }
.mcp-btn--auth:hover:not(:disabled) { filter: brightness(1.05); }
.mcp-btn--authLink { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; border-color: #b45309; color: #b45309; }
.mcp-btn--authLink:hover { background: color-mix(in srgb, #b45309 10%, transparent); }
.mcp-updated { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.mcp-search { flex: 1 1 180px; min-width: 140px; height: 34px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
.mcp-search:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mcp-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mcp-chip { height: 28px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.mcp-chip[data-active="true"] { border-color: transparent; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mcp-split { display: flex; flex: 1 1 auto; min-height: 0; overflow: hidden; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-master { display: flex; flex-direction: column; gap: 10px; width: min(420px, 42%); flex-shrink: 0; padding: 14px; overflow: auto; border-right: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
/*
 * List controls live above the rows they act on: create/import/export, then
 * search + refresh, then the filter chips. Slightly tighter than the shared
 * .mcp-btn size so three actions plus a timestamp fit a 420px column.
 */
.mcp-masterTools { display: flex; flex-direction: column; gap: 9px; padding: 0 0 11px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-masterTools .mcp-toolbar { gap: 7px; }
.mcp-masterTools .mcp-toolbarRow { gap: 7px; flex-wrap: nowrap; }
.mcp-masterTools .mcp-btn { height: 30px; padding: 0 10px; }
.mcp-masterTools .mcp-btn--primary { padding: 0 11px; }
.mcp-masterTools .mcp-search { height: 32px; padding: 0 11px; }
.mcp-masterTools .mcp-chips { gap: 6px; }
.mcp-masterTools .mcp-chip { height: 26px; padding: 0 9px; font-size: 11.5px; }
.mcp-masterTools .mcp-updated { margin: 0 0 0 auto; }
.mcp-defaultRow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 0 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-defaultText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mcp-defaultLabel { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.mcp-defaultHint { font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-secondary); }
/*
 * The page fills the window from its own top edge (measured in ListPage), so
 * this pane is the one scroll region of the right column: the head, the field
 * cards and the tool list travel together, and the tool list is never a window
 * of its own height. The extra bottom padding keeps the last row off the pane's
 * edge once it is scrolled to the end.
 */
.mcp-detailPane { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; overflow: auto; padding: 18px 22px 26px; background: var(--dsw-alias-bg-layer-1); }
.mcp-row { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 12px 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.mcp-row:hover { border-color: var(--dsw-alias-label-secondary); }
.mcp-row[data-active="true"] { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary); }
.mcp-row:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mcp-row--off { opacity: 0.72; }
.mcp-rowTop { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.mcp-rowId { display: flex; align-items: center; gap: 8px; min-width: 0; }
.mcp-rowName { font-size: 14px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mcp-rowMeta { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.mcp-dot { width: 8px; height: 8px; border-radius: 999px; flex: none; background: var(--dsw-alias-label-secondary); }
.mcp-dot--lg { width: 10px; height: 10px; }
.mcp-dot[data-state="online"] { background: var(--dsw-alias-state-success-primary); }
.mcp-dot[data-state="auth"] { background: var(--dsw-alias-state-warn-primary); }
.mcp-dot[data-state="idle"] { background: var(--dsw-alias-label-secondary); }
.mcp-dot[data-state="down"] { background: var(--dsw-alias-state-error-primary); }
.mcp-dot[data-state="off"] { background: var(--dsw-alias-border-l2); }
.mcp-badge { flex: none; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 650; }
.mcp-badge--stdio { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-brand-primary); }
.mcp-badge--http { background: color-mix(in srgb, #c2410c 14%, transparent); color: #c2410c; }
.mcp-switch { width: 36px; height: 20px; border: none; border-radius: 999px; padding: 2px; background: var(--dsw-alias-border-l2); cursor: pointer; position: relative; flex: none; }
.mcp-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 999px; background: #fff; transition: transform 120ms ease; box-shadow: 0 1px 2px rgba(0,0,0,.25); }
.mcp-switch[data-on="true"] { background: var(--dsw-alias-state-success-primary); }
.mcp-switch[data-on="true"]::after { transform: translateX(16px); }
.mcp-switch:disabled { opacity: 0.5; cursor: default; }
/*
 * The detail column is one tall block: nothing inside it shrinks to fit the
 * pane, so the pane scrolls and the tool list keeps its full height. A flex
 * child with a zero min-height ancestor would be squeezed into a window again,
 * which is why this chain carries flex-shrink: 0 at every level.
 */
.mcp-detail { display: flex; flex-direction: column; flex: 0 0 auto; gap: 14px; }
.mcp-detailEmpty, .mcp-noMatch, .mcp-loading { color: var(--dsw-alias-label-secondary); font-size: 12.5px; padding: 20px 4px; }
.mcp-detailHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.mcp-detailTitle { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.mcp-detailNameRow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mcp-detailName { margin: 0; font-size: 18px; font-weight: 700; }
.mcp-detailSub { color: var(--dsw-alias-label-secondary); font-size: 12.5px; overflow-wrap: anywhere; }
.mcp-statusPill { padding: 3px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.mcp-statusPill[data-state="online"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.mcp-statusPill[data-state="auth"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); color: var(--dsw-alias-state-warn-primary); }
.mcp-statusPill[data-state="down"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.mcp-authBanner { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 14px; border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); }
.mcp-authText { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mcp-authTitle { font-weight: 700; color: var(--dsw-alias-state-warn-primary); }
.mcp-authBody { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.mcp-authHint { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.mcp-authActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.mcp-fields, .mcp-toolList { display: flex; flex-direction: column; flex: 0 0 auto; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; overflow: hidden; background: var(--dsw-alias-bg-layer-1); }
.mcp-field { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 11px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-field--soft { background: var(--dsw-alias-bg-layer-2); }
.mcp-field--last, .mcp-tool:last-child { border-bottom: 0; }
.mcp-fieldLabel { flex: none; font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-secondary); }
.mcp-fieldValue { text-align: right; font-size: 13px; overflow-wrap: anywhere; }
.mcp-tools { display: flex; flex-direction: column; flex-shrink: 0; gap: 8px; }
.mcp-toolsHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.mcp-toolsTitle { font-size: 13.5px; font-weight: 700; }
.mcp-toolsHint { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.mcp-toolSearch { width: 100%; height: 34px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
.mcp-toolSearch:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mcp-toolsNoMatch { padding: 18px 14px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 12px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; text-align: center; background: var(--dsw-alias-bg-layer-2); }
.mcp-tool { display: flex; flex-direction: column; gap: 4px; padding: 11px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-tool--soft { background: var(--dsw-alias-bg-layer-2); }
.mcp-tool:last-child { border-bottom: none; }
.mcp-toolName { font-size: 13px; font-weight: 600; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
/* The name and its permission control share one line, so a long tool name
 * wraps under the control instead of pushing it away. */
.mcp-toolTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.mcp-toolTop .mcp-toolName { min-width: 0; overflow-wrap: anywhere; }
/* Three answers, one control. Deliberately not a switch: "ask" is a different
 * kind of answer (it runs, but only after a human agrees), not a degree of on. */
.mcp-perm { display: flex; align-items: center; gap: 2px; flex: none; padding: 2px; background: var(--dsw-alias-bg-base); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; }
.mcp-permSeg { padding: 0 9px; height: 24px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; white-space: nowrap; cursor: pointer; }
.mcp-permSeg:disabled { cursor: default; opacity: 0.5; }
.mcp-permSeg:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mcp-permSeg[data-active="true"] { font-weight: 600; }
.mcp-permSeg[data-active="true"][data-permission="allow"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.mcp-permSeg[data-active="true"][data-permission="ask"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 18%, transparent); color: var(--dsw-alias-state-warn-primary); }
.mcp-permSeg[data-active="true"][data-permission="deny"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.mcp-toolsBulk { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mcp-bulk { padding: 0 10px; height: 26px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 11.5px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.mcp-bulk:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); }
.mcp-bulk:disabled { opacity: 0.5; cursor: default; }
.mcp-bulk--allow { color: var(--dsw-alias-state-success-primary); }
.mcp-bulk--ask { color: var(--dsw-alias-state-warn-primary); }
.mcp-bulk--deny { color: var(--dsw-alias-state-error-primary); }
.mcp-default { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 11px 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); }
.mcp-exprNote { padding: 9px 12px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }
.mcp-defaultText { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.mcp-defaultTitle { font-size: 13px; font-weight: 600; }
.mcp-defaultBody { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mcp-defaultPill { flex: none; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.mcp-defaultPill[data-fallback="deny"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.mcp-defaultPill[data-fallback="ask"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 18%, transparent); color: var(--dsw-alias-state-warn-primary); }
.mcp-defaultPill[data-fallback="allow"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.mcp-toolDesc { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; }
.mcp-toolParams { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.mcp-toolParamsSummary { min-width: 0; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; overflow-wrap: anywhere; }
.mcp-toolParamsToggle { flex: none; padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 11.5px; cursor: pointer; white-space: nowrap; }
.mcp-toolParamsToggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.mcp-toolSchema { margin: 2px 0 0; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; overflow: auto; max-height: 220px; white-space: pre; }
.mcp-toolsEmpty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 28px 16px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); text-align: center; }
.mcp-toolsEmptyTitle { font-weight: 700; }
.mcp-toolsEmptyBody { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.mcp-empty { flex: 1; display: flex; align-items: center; justify-content: center; padding: 32px 20px; }
.mcp-emptyCard { display: flex; flex-direction: column; align-items: center; gap: 12px; width: min(520px, 100%); padding: 32px 24px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); text-align: center; }
.mcp-emptyIcon { display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-brand-primary); font-weight: 700; }
.mcp-emptyTitle { font-size: 16px; font-weight: 700; }
.mcp-emptyBody { color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }
.mcp-status { display: flex; flex-direction: column; gap: 4px; margin: 0 24px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.mcp-statusTitle { font-weight: 500; }
.mcp-status--warn { border-color: var(--dsw-alias-state-warn-primary); }
.mcp-status--warn .mcp-statusTitle { color: var(--dsw-alias-state-warn-primary); }
.mcp-status--error { border-color: var(--dsw-alias-state-error-primary); }
.mcp-status--error .mcp-statusTitle { color: var(--dsw-alias-state-error-primary); }
.mcp-statusPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.mcp-page--form, .mcp-page--diag { padding: 20px 24px 28px; display: flex; flex-direction: column; gap: 14px; min-height: 100%; }
.mcp-formHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.mcp-formBody { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; }
.mcp-formCard { display: flex; flex-direction: column; gap: 14px; flex: 1 1 420px; max-width: 720px; padding: 18px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.mcp-formSide { display: flex; flex-direction: column; gap: 12px; width: min(320px, 100%); flex: 0 1 320px; }
.mcp-label { display: flex; flex-direction: column; gap: 7px; font-size: 12px; font-weight: 700; color: var(--dsw-alias-label-secondary); }
.mcp-hint { font-weight: 400; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.mcp-input, .mcp-textarea { width: 100%; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 500; }
.mcp-input { height: 38px; padding: 0 12px; }
.mcp-textarea { min-height: 88px; padding: 10px 12px; resize: vertical; line-height: 1.5; }
.mcp-textarea--import { min-height: 320px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.mcp-input:focus-visible, .mcp-textarea:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mcp-seg { display: flex; gap: 8px; }
.mcp-segBtn { height: 34px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; }
.mcp-segBtn[data-active="true"],
.mcp-segBtn[data-active="true"]:hover {
  border-color: transparent;
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
  font-weight: 700;
}
.mcp-advanced { display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); }
.mcp-advancedTitle { font-size: 13px; font-weight: 700; color: var(--dsw-alias-label-primary); }
.mcp-advancedRow { display: flex; gap: 12px; flex-wrap: wrap; }
.mcp-advancedRow > * { flex: 1 1 140px; }
.mcp-reconnectRow { display: flex; align-items: center; justify-content: space-between; height: 38px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 500; }
.mcp-check { display: inline-flex; align-items: center; gap: 8px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.mcp-previewCard, .mcp-noteCard { display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.mcp-previewTitle, .mcp-noteTitle { font-size: 13px; font-weight: 700; }
.mcp-noteBody { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.mcp-previewCode { margin: 0; padding: 12px; border-radius: 8px; background: #0f172a; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.55; white-space: pre-wrap; overflow: auto; }
.mcp-crumb { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mcp-back { min-height: 26px; padding: 3px 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 13px; cursor: pointer; }
.mcp-back:hover { text-decoration: underline; text-underline-offset: 2px; }
.mcp-back:hover { text-decoration: underline; text-underline-offset: 2px; }
.mcp-crumbSep { color: var(--dsw-alias-label-secondary); }
.mcp-diagBody { display: flex; gap: 14px; align-items: stretch; min-height: 0; flex: 1; flex-wrap: wrap; }
.mcp-diagMain { flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; }
.mcp-diagSide { width: min(300px, 100%); flex: 0 1 300px; display: flex; flex-direction: column; gap: 12px; }
.mcp-log { display: flex; flex-direction: column; flex: 1; min-height: 360px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; overflow: hidden; background: #0f172a; }
.mcp-logHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; border-bottom: 1px solid #1e293b; background: #111827; color: #94a3b8; font-size: 12px; font-weight: 650; }
.mcp-logBody, .mcp-exportBody { flex: 1; margin: 0; padding: 12px 14px; overflow: auto; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.mcp-exportBody { min-height: 360px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.mcp-unmanaged { display: flex; flex-direction: column; gap: 10px; margin: 12px 24px 0; padding: 14px; border: 1px dashed color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, var(--dsw-alias-border-l2)); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent); }
.mcp-unHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.mcp-unTitle { font-weight: 700; color: var(--dsw-alias-state-warn-primary); font-size: 13px; }
.mcp-unBody { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }
.mcp-unCount { flex: none; height: 24px; line-height: 24px; padding: 0 10px; border-radius: 999px; font-size: 11px; font-weight: 650; color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); }
.mcp-unRow { display: flex; flex-direction: column; gap: 3px; padding: 9px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.mcp-unRowTop { display: flex; align-items: center; gap: 8px; }
.mcp-unName { font-size: 13px; font-weight: 650; }
.mcp-unId { flex: 1 1 auto; min-width: 0; text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mcp-unConflict { color: var(--dsw-alias-state-warn-primary); font-size: 11px; line-height: 1.45; }
.mcp-unActions { display: flex; justify-content: flex-end; }
.mcp-adpt { display: flex; flex-direction: column; gap: 12px; margin: 12px 24px 0; padding: 16px 14px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, var(--dsw-alias-border-l2)); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.mcp-adptCrumb { font-size: 11px; font-weight: 650; color: var(--dsw-alias-state-warn-primary); }
.mcp-adptTitle { font-size: 15px; font-weight: 700; }
.mcp-adptBody { font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.mcp-adptEntry { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); }
.mcp-adptEntryTop { display: flex; align-items: center; gap: 8px; }
.mcp-adptEntryName { font-size: 13px; font-weight: 650; }
.mcp-adptEntryId { flex: 1 1 auto; min-width: 0; text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mcp-adptEndpoint { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); line-height: 1.5; overflow-wrap: anywhere; }
.mcp-adptPath { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.mcp-adptPathFile { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.mcp-adptActions { display: flex; justify-content: flex-end; gap: 8px; }
.mcp-stripOk { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); font-size: 12.5px; line-height: 1.45; }
/* 窄档：一屏一栏。列表让位给详情，详情顶部有返回；页面跟着会话列滚动，不再自己占满一屏。 */
.mcp-page--push { height: auto; }
.mcp-page--push .mcp-shell { height: auto; }
.mcp-split--push { flex-direction: column; overflow: visible; }
.mcp-split--push .mcp-master {
  width: 100%;
  max-height: none;
  overflow: visible;
  border-right: 0;
  border-bottom: 0;
  background: var(--dsw-alias-bg-layer-1);
}
.mcp-split--push .mcp-detailPane { flex: 0 0 auto; overflow: visible; padding: 12px 16px calc(20px + env(safe-area-inset-bottom)); }
.mcp-detailCrumb { display: flex; align-items: center; gap: 8px; padding-bottom: 4px; }
.mcp-page--push .mcp-header { padding: 14px 16px 12px; }
.mcp-page--push .mcp-status { margin: 0 16px; }
.mcp-page--push .mcp-unmanaged { margin: 12px 16px 0; }

/* 触屏：按钮与分段控件抬到 32px 以上，输入框用 16px 字号（低于它 iOS 聚焦时会放大整页），工具名与权限控件换行显示。 */
@media (hover: none), (pointer: coarse) {
  .mcp-btn { height: 36px; }
  .mcp-chip, .mcp-masterTools .mcp-chip { height: 32px; padding: 0 11px; }
  .mcp-row { padding: 14px; }
  .mcp-search, .mcp-masterTools .mcp-search { height: 36px; font-size: 16px; }
  .mcp-input, .mcp-textarea, .mcp-toolSearch { font-size: 16px; }
  .mcp-input { height: 36px; }
  .mcp-permSeg { height: 32px; padding: 0 10px; }
  .mcp-bulk { height: 32px; }
  .mcp-toolTop { flex-wrap: wrap; }
  .mcp-field { flex-direction: column; align-items: flex-start; gap: 2px; }
  .mcp-fieldValue { text-align: left; }
  .mcp-back, .mcp-linkBtn { min-height: 32px; }
  .mcp-toolParamsToggle { min-height: 28px; }
}
`
