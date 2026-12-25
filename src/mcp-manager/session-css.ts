/**
 * Component-local stylesheet for the composer MCP chip and its popover.
 *
 * Every colour is a Harness theme token, so light and dark themes both work.
 * The popover is portalled to the document body (the docked composer clips
 * fixed overlays), so its `position: fixed` geometry is set inline from the
 * chip's own rect; only the looks live here.
 *
 * @module dsh-session-map/mcp-manager/session-css
 */

/**
 * Component-local stylesheet.
 *
 * Visual rules match the rest of the plugin: 1px outer card outline, 0.5px
 * internal dividers, brand colour only for selection and focus.
 */
export const MCP_SESSION_CSS = `
.dsm-mcp__chip { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; line-height: 1; white-space: nowrap; cursor: pointer; }
.dsm-mcp__chip:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dsm-mcp__chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__chip[data-open="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
.dsm-mcp__chip[data-empty="true"] { opacity: 0.75; }
.dsm-mcp__glyph { flex: none; width: 12px; height: 12px; }
.dsm-mcp__label { font-weight: 600; }
.dsm-mcp__count { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.dsm-mcp__chip[data-open="true"] .dsm-mcp__count { color: var(--dsw-alias-label-primary); }
.dsm-mcp__caret { flex: none; width: 10px; height: 10px; opacity: 0.7; }

.dsm-mcp__scrim { position: fixed; inset: 0; z-index: 199; background: rgb(0 0 0 / 35%); }
.dsm-mcp__pop { position: fixed; z-index: 200; display: flex; flex-direction: column; width: 352px; max-height: min(70vh, 560px); border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 13px; line-height: 1.55; box-shadow: 0 12px 32px rgb(0 0 0 / 18%); overflow: hidden; }
.dsm-mcp__pop:focus { outline: none; }
.dsm-mcp__pop[data-sheet="true"] { left: 0 !important; right: 0; bottom: 0 !important; width: 100%; max-height: 78vh; border-radius: 20px 20px 0 0; box-shadow: 0 -10px 30px rgb(0 0 0 / 18%); }
.dsm-mcp__pop[data-sheet="true"]::before { content: ''; display: block; width: 38px; height: 4px; margin: 8px auto 0; border-radius: 999px; background: var(--dsw-alias-border-l4); }
.dsm-mcp__pop[data-sheet="true"] .dsm-mcp__foot { padding-bottom: calc(8px + env(safe-area-inset-bottom)); }
.dsm-mcp__pop--float { max-height: min(76vh, 600px); }
.dsm-mcp__pop--float .dsm-mcp__head { cursor: grab; touch-action: none; user-select: none; }
.dsm-mcp__pop--float .dsm-mcp__head:active { cursor: grabbing; }
.dsm-mcp__pop * { box-sizing: border-box; }

.dsm-mcp__head { display: flex; flex-direction: column; gap: 5px; flex: none; padding: 14px 16px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__titleRow { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsm-mcp__titleCluster { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsm-mcp__title { margin: 0; font-size: 13.5px; font-weight: 600; }
.dsm-mcp__grip { flex: none; width: 14px; height: 14px; color: var(--dsw-alias-label-tertiary); }
.dsm-mcp__headActions { display: flex; align-items: center; gap: 2px; }
.dsm-mcp__iconButton { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.dsm-mcp__iconButton:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dsm-mcp__iconButton:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__total { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.dsm-mcp__summary { display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dsm-mcp__summaryDot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.dsm-mcp__summaryDot[data-off="true"] { background: var(--dsw-alias-border-l4); }

.dsm-mcp__list { display: flex; flex-direction: column; gap: 1px; flex: 1 1 auto; min-height: 0; padding: 6px; overflow: auto; }
.dsm-mcp__row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.dsm-mcp__row:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.dsm-mcp__row:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.dsm-mcp__row:disabled { cursor: default; }
.dsm-mcp__row[data-off="true"] .dsm-mcp__name { color: var(--dsw-alias-label-secondary); }
.dsm-mcp__dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-border-l4); }
.dsm-mcp__dot[data-state="online"] { background: var(--dsw-alias-state-success-primary); }
.dsm-mcp__dot[data-state="idle"] { background: #d97706; }
.dsm-mcp__dot[data-state="auth"] { background: #d97706; }
.dsm-mcp__dot[data-state="down"] { background: var(--dsw-alias-state-error-primary); }
.dsm-mcp__text { display: flex; flex-direction: column; gap: 1px; flex: 1 1 0%; min-width: 0; }
.dsm-mcp__name { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__meta { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__switch { position: relative; flex: none; width: 34px; height: 20px; border-radius: 999px; background: var(--dsw-alias-border-l4); transition: background 120ms ease; }
.dsm-mcp__switch::after { content: ''; position: absolute; left: 2px; top: 2px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; box-shadow: 0 1px 2px rgb(0 0 0 / 25%); transition: left 120ms ease; }
.dsm-mcp__switch[data-on="true"] { background: var(--dsw-alias-brand-primary); }
.dsm-mcp__switch[data-on="true"]::after { left: 16px; }
.dsm-mcp__row[data-off="true"] .dsm-mcp__switch { opacity: 0.45; }

.dsm-mcp__hint { flex: none; padding: 6px 16px 12px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.6; }
.dsm-mcp__notice { flex: none; margin: 0 12px 8px; padding: 7px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.55; }
.dsm-mcp__notice--info { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsm-mcp__foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: none; padding: 8px 14px; border-top: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.dsm-mcp__footActions { display: flex; align-items: center; gap: 4px; }
.dsm-mcp__linkButton { padding: 4px 6px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; cursor: pointer; }
.dsm-mcp__linkButton:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dsm-mcp__linkButton:disabled { opacity: 0.45; cursor: default; }
.dsm-mcp__linkButton:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__footHint { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }

.dsm-mcp__state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 22px; text-align: center; }
.dsm-mcp__stateTitle { font-size: 13px; font-weight: 600; }
.dsm-mcp__stateBody { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; }
.dsm-mcp__primary { display: inline-flex; align-items: center; justify-content: center; height: 28px; padding: 0 12px; border: 0; border-radius: 8px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer; }
.dsm-mcp__primary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsm-mcp__skeleton { display: flex; flex-direction: column; gap: 10px; padding: 12px 10px; }
.dsm-mcp__skeletonRow { display: flex; align-items: center; gap: 10px; }
.dsm-mcp__skeletonDot { width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-bg-skeleton, rgb(0 0 0 / 4%)); }
.dsm-mcp__skeletonBar { flex: 1 1 auto; height: 11px; border-radius: 999px; background: var(--dsw-alias-bg-skeleton, rgb(0 0 0 / 4%)); }
.dsm-mcp__skeletonBar--short { flex: none; width: 56px; }

.dsm-mcp__managerScrim { position: fixed; inset: 0; z-index: 299; background: rgb(0 0 0 / 45%); }
.dsm-mcp__manager { position: fixed; inset: 0; z-index: 300; margin: auto; display: flex; flex-direction: column; width: min(920px, calc(100vw - 32px)); height: min(680px, calc(100vh - 48px)); border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 24px 60px rgb(0 0 0 / 28%); overflow: hidden; }
.dsm-mcp__manager:focus { outline: none; }
.dsm-mcp__managerHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex: none; padding: 10px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__managerTitle { font-size: 13px; font-weight: 600; }
.dsm-mcp__managerBody { display: flex; flex: 1 1 auto; min-height: 0; overflow: auto; }
.dsm-mcp__managerBody > * { flex: 1 1 auto; min-width: 0; min-height: 0; }
.dsm-mcp__manageButton { display: inline-flex; align-items: center; gap: 2px; }

/* 会话面板里的「本会话的 MCP」一节：面板最窄 280px，沿用弹层的结构但收紧排版。 */
.dsm-mcp__psec { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 2px 0 0; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.45; }
.dsm-mcp__psec * { box-sizing: border-box; }
.dsm-mcp__psec > .dsm-mcp__summary { padding: 0 6px; font-size: 11.5px; }
.dsm-mcp__psec .dsm-mcp__list { flex: none; min-height: 0; gap: 0; padding: 0; overflow: visible; }
.dsm-mcp__psec .dsm-mcp__row { gap: 8px; padding: 3px 6px; border-radius: 6px; }
.dsm-mcp__psec .dsm-mcp__dot { width: 6px; height: 6px; }
.dsm-mcp__psec .dsm-mcp__name { font-size: 12px; line-height: 1.35; }
.dsm-mcp__psec .dsm-mcp__meta { font-size: 11px; line-height: 1.4; }
.dsm-mcp__psec .dsm-mcp__switch { width: 28px; height: 16px; }
.dsm-mcp__psec .dsm-mcp__switch::after { left: 2px; top: 2px; width: 12px; height: 12px; }
.dsm-mcp__psec .dsm-mcp__switch[data-on="true"]::after { left: 14px; }
.dsm-mcp__psec > .dsm-mcp__notice { margin: 0 6px; padding: 5px 8px; font-size: 11px; line-height: 1.5; }
.dsm-mcp__psec > .dsm-mcp__hint { padding: 0 6px; font-size: 11px; line-height: 1.55; }
.dsm-mcp__psec .dsm-mcp__state { gap: 6px; padding: 10px 6px; }
.dsm-mcp__psec .dsm-mcp__stateTitle { font-size: 12px; }
.dsm-mcp__psec .dsm-mcp__stateBody { font-size: 11px; }
.dsm-mcp__psec .dsm-mcp__skeleton { gap: 8px; padding: 4px 6px; }
.dsm-mcp__psecFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 6px 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__ptotal { color: var(--dsw-alias-label-tertiary); font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; }

.dsm-mcp__allows { box-sizing: border-box; display: flex; flex-direction: column; width: calc(100% - 32px); max-width: var(--dsh-composer-card-max-width, 912px); margin: 0 auto; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg, 12px); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dsm-mcp__allows * { box-sizing: border-box; }
.dsm-mcp__allowsHead { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px 14px; background: var(--dsw-alias-bg-layer-2); border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__allowsDot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-business-primary); }
.dsm-mcp__allowsTitle { flex: none; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.dsm-mcp__allowsHint { min-width: 0; overflow: hidden; font-size: 11px; color: var(--dsw-alias-label-secondary); text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__allowsSpacer { flex: 1 1 0%; }
.dsm-mcp__allowsCount { flex: none; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dsm-mcp__allowsRows { display: flex; flex-direction: column; }
.dsm-mcp__allowsRow { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px 14px; }
.dsm-mcp__allowsRow + .dsm-mcp__allowsRow { border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__allowsServer { flex: none; max-width: 45%; overflow: hidden; font-size: 12px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__allowsSep { flex: none; width: 3px; height: 3px; border-radius: 50%; background: var(--dsw-alias-border-l4); }
.dsm-mcp__allowsTool { min-width: 0; overflow: hidden; font-family: var(--ds-font-family-code); font-size: 12px; color: var(--dsw-alias-label-primary); text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__allowsRevoke { flex: none; height: 26px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.dsm-mcp__allowsRevoke:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dsm-mcp__allowsRevoke:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__allowsRevoke:disabled { opacity: 0.55; cursor: default; }
.dsm-mcp__allowsError { padding: 7px 14px; border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.5; }

@media (max-width: 720px) {
  .dsm-mcp__manager { inset: 0; margin: 0; width: 100%; height: 100%; border-radius: 0; }
}

@media (max-width: 600px) {
  .dsm-mcp__allowsHint { display: none; }
}

@media (hover: none), (pointer: coarse) {
  .dsm-mcp__chip { height: 30px; padding: 0 10px; }
  .dsm-mcp__row { min-height: 48px; padding: 9px 10px; }
  .dsm-mcp__linkButton { min-height: 36px; padding: 6px 8px; }
  .dsm-mcp__iconButton { width: 32px; height: 32px; }
  .dsm-mcp__psec .dsm-mcp__row { min-height: 40px; padding: 6px 6px; }
  .dsm-mcp__psec .dsm-mcp__linkButton { min-height: 32px; padding: 4px 6px; }
  .dsm-mcp__allowsRow { min-height: 44px; }
  .dsm-mcp__allowsRevoke { height: 32px; padding: 0 12px; }
}
`
