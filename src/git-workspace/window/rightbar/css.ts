/**
 * Layout stylesheet of the Git right-column page.
 *
 * It is concatenated after the shared `CSS` string (which owns the `--dgw-*`
 * semantic colours and the `.dgw-*` component classes), so this file only adds
 * the page's own boxes. Every value rides a Harness theme token.
 *
 * @module dsh-session-map/git-workspace/window/rightbar/css
 */
export const RIGHTBAR_CSS = `
.dgw-rb { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
.dgw-rb__top {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  flex: 0 0 auto;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
}
.dgw-rb__chip {
  flex: 0 0 auto;
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.dgw-rb__chip--worktree {
  background: transparent;
  border: 1px solid var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
}
.dgw-rb__repo {
  min-width: 0;
  max-width: 180px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dgw-rb__main { display: flex; flex: 1 1 auto; min-height: 0; }
.dgw-rb__commitCol {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  min-width: 280px;
  min-height: 0;
  border-right: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-rb__commitCol > .dgw-commit { flex: 1 1 auto; min-height: 0; }
.dgw-rb__vsplit {
  flex: 0 0 6px;
  width: 6px;
  cursor: col-resize;
  border-left: 1px solid var(--dsw-alias-border-l1);
  border-right: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__vsplit:hover { background: var(--dsw-alias-brand-primary); opacity: .35; }
.dgw-rb__diff { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; }
.dgw-rb__diffHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  flex: 0 0 auto;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
}
.dgw-rb__diffTitle { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 45%; }
.dgw-rb__diffDir {
  min-width: 0;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dgw-rb__diffScroll { flex: 1 1 auto; min-height: 0; overflow: auto; background: var(--dsw-alias-bg-base); }
.dgw-rb__splitter {
  flex: 0 0 6px;
  height: 6px;
  cursor: row-resize;
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__splitter:hover { background: var(--dsw-alias-brand-primary); opacity: .35; }
.dgw-rb__log { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 120px; background: var(--dsw-alias-bg-base); }
.dgw-rb__logHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  flex: 0 0 auto;
  padding: 0 8px 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-rb__logBody { position: relative; flex: 1 1 auto; display: flex; min-height: 0; }
/* The log's branch tree and detail column own their adjustable width; the
   commit list in the middle takes the rest. */
.dgw-rb__logTree { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.dgw-rb__logTree > .dgw-tree { width: 100%; flex: 1 1 auto; min-width: 0; }
.dgw-rb__logDetails { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.dgw-rb__logDetails > .dgw-rb__details { width: 100%; flex: 1 1 auto; min-width: 0; min-height: 0; border-left: 0; }
.dgw-rb__details {
  flex: 0 0 250px;
  width: 250px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-left: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__detailsHead {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  flex: 0 0 auto;
}
/* Files above, message below, with a draggable split between them. */
.dgw-rb__detailsBody { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dgw-rb__detailsFiles { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 8px 10px; }
.dgw-rb__detailsSplit {
  flex: 0 0 6px;
  height: 6px;
  cursor: row-resize;
  background: var(--dsw-alias-bg-layer-1);
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__detailsSplit:hover { background: color-mix(in srgb, #4f9cf9 30%, transparent); }
.dgw-rb__detailsMessage {
  flex: 0 0 auto;
  min-height: 0;
  overflow: auto;
  padding: 8px 10px;
  box-sizing: border-box;
}
/* One-line hint pinned under both panes. */
.dgw-rb__detailsDiff {
  flex: 0 0 auto;
  padding: 6px 12px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dgw-rb__detailsHint { overflow: hidden; text-overflow: ellipsis; }
.dgw-rb__drawer {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-rb__drawer .dgw-rb__details { flex: 1 1 auto; width: auto; border-left: none; }
.dgw-rb__drawerHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  flex: 0 0 auto;
  padding: 0 8px 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 10px;
  min-height: 22px;
  flex: 0 0 auto;
  padding: 3px 10px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.dgw-rb__status > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* 窄档：提交面板搬进抽屉，抽屉里的提交面板占满剩余高度。 */
.dgw-rb__main { position: relative; }
.dgw-rb__commitDrawerBody { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dgw-rb__commitDrawerBody > .dgw-commit { flex: 1 1 auto; min-height: 0; }
.dgw-rb__empty {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  text-align: center;
}
.dgw-rb__emptyBox { display: flex; flex-direction: column; align-items: center; gap: 6px; max-width: 320px; }
.dgw-iconBtn--active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }

/* Labelled header actions: glyph + short word, with the long explanation in the
   native tooltip. Narrow right-column panes keep only the glyphs. */
.dgw-rb__tool {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 6px;
  flex: 0 0 auto;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.dgw-rb__tool:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-rb__tool:disabled { opacity: .45; cursor: default; }
.dgw-rb__tool--active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-rb__toolText { font-size: 11px; }
.dgw-rb__top--compact .dgw-rb__toolText { display: none; }
.dgw-rb__top--compact .dgw-rb__tool { padding: 0 5px; }
.dgw-rb__top--compact { gap: 4px; }

/* Text-only actions where the label beats a glyph: opening and closing the
   commit-detail drawer. */
.dgw-rb__textBtn {
  flex: 0 0 auto;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.dgw-rb__textBtn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-rb__textBtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dgw-rb__textBtn--active { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }

/* The commit form is designed for the wide main panel. Inside the narrow
   right-column pane its row must wrap into stable lines instead of shrinking
   every label/button until the characters stack vertically. */
.dgw-rb .dgw-commitForm { padding: 8px; gap: 6px; }
.dgw-rb .dgw-commitForm .dgw-formRow { flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.dgw-rb .dgw-commitForm .dgw-label,
.dgw-rb .dgw-commitForm .dgw-btn,
.dgw-rb .dgw-commitForm .dgw-meta { flex: 0 0 auto; white-space: nowrap; }
.dgw-rb .dgw-commitForm .dgw-btn { padding: 0 8px; }
.dgw-rb .dgw-commitForm .dgw-spacer { flex: 1 1 100%; height: 0; }
.dgw-rb .dgw-commitForm .dgw-meta { margin-left: auto; }
.dgw-rb .dgw-commitForm .dgw-textarea { min-height: 52px; max-height: 120px; }

/* 触屏：顶部动作与抽屉按钮抬到 32px，仓库名与状态条换行，整页不再藏着任何只在悬停时出现的按钮。 */
@media (hover: none), (pointer: coarse) {
  .dgw-rb__tool { height: 32px; padding: 0 8px; }
  .dgw-rb__textBtn { height: 32px; padding: 0 10px; }
  .dgw-rb__chip { font-size: 11.5px; }
  .dgw-rb__drawerHead { min-height: 40px; }
  .dgw-rb .dgw-rowMenu { opacity: 1; width: 28px; height: 28px; }
  .dgw-rb .dgw-row { height: 36px; }
  .dgw-rb .dgw-changeRow { height: 32px; }
  .dgw-rb .dgw-splitter,
  .dgw-rb__vsplit,
  .dgw-rb__splitter,
  .dgw-rb__detailsSplit { display: none; }
  .dgw-rb .dgw-searchInput,
  .dgw-rb .dgw-input,
  .dgw-rb .dgw-select,
  .dgw-rb .dgw-textarea { font-size: 16px; }
  .dgw-rb .dgw-btn, .dgw-rb .dgw-leadBtn, .dgw-rb .dgw-retry { min-height: 34px; }
  .dgw-rb .dgw-loadMore { min-height: 40px; }
  .dgw-rb .dgw-modal .dgw-btn { min-height: 36px; }
}
`
