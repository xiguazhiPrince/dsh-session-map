/**
 * 预设卡片横排的组件样式。
 *
 * 宽度跟输入框卡片对齐（扣除两侧留白后同样以 `--dsh-composer-card-max-width`
 * 封顶）。卡片用主题 token 配色：选中态使用品牌蓝描边、浅蓝底和勾选标记；
 * 五张卡片在宽屏上等分填满，窄屏上按最小宽度保留可读性并横向滚动。
 *
 * @module dsh-session-map/agent-presets/css
 */

/** 预设卡片横排的组件样式表。 */
export const PRESET_BAR_CSS = `
.dsm-presets {
  box-sizing: border-box;
  width: calc(100% - 32px);
  max-width: var(--dsh-composer-card-max-width, 912px);
  margin: 0 auto;
}
.dsm-presets * {
  box-sizing: border-box;
}
.dsm-presets__row {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin: -4px -4px -2px;
  padding: 4px 4px 6px;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-scrollbar-bg-l2, var(--dsw-alias-border-l2)) transparent;
}
.dsm-presets__row::-webkit-scrollbar {
  height: 6px;
}
.dsm-presets__row::-webkit-scrollbar-track {
  background: transparent;
}
.dsm-presets__row::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--dsw-alias-scrollbar-bg-l2, var(--dsw-alias-border-l2));
}
.dsm-presets__card {
  appearance: none;
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: 4px;
  min-width: 144px;
  margin: 0;
  padding: 10px 12px 11px;
  border: 1px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l3));
  border-radius: var(--dsw-radius-lg, 16px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  scroll-snap-align: start;
  transition: border-color .16s ease, background .16s ease, box-shadow .16s ease, opacity .16s ease;
}
.dsm-presets__card:hover {
  border-color: var(--dsw-alias-border-l4);
}
@media (hover: hover) {
  .dsm-presets__card:hover:not([data-selected="true"]) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsm-presets__card[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(
    in srgb,
    var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 7%,
    var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))
  );
  box-shadow: 0 0 0 3px color-mix(
    in srgb,
    var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 12%,
    transparent
  );
}
@media (hover: hover) {
  .dsm-presets__card[data-selected="true"]:hover {
    border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
    background: color-mix(
      in srgb,
      var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 10%,
      var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))
    );
  }
}
.dsm-presets__card:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-presets__card[data-pending="true"] {
  cursor: progress;
}
.dsm-presets__row[data-busy="true"] .dsm-presets__card:not([data-pending="true"]) {
  opacity: 0.62;
}
.dsm-presets__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.dsm-presets__name {
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-presets__check {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-on-color, #fff);
}
.dsm-presets__check svg {
  display: block;
}
.dsm-presets__spinner {
  flex: none;
  width: 12px;
  height: 12px;
  border: 2px solid color-mix(
    in srgb,
    var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 25%,
    transparent
  );
  border-top-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  border-radius: 50%;
  animation: dsm-presets-spin .7s linear infinite;
}
@keyframes dsm-presets-spin {
  to {
    transform: rotate(360deg);
  }
}
.dsm-presets__desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  overflow: hidden;
  margin: 0;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11.5px;
  font-weight: 400;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.dsm-presets__card[data-selected="true"] .dsm-presets__desc {
  color: var(--dsw-alias-label-secondary);
}
.dsm-presets__error {
  margin: 2px 4px 0;
  padding: 6px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 1.55;
}
@media (pointer: coarse) {
  .dsm-presets__card {
    min-width: 158px;
    padding: 11px 12px;
  }
  .dsm-presets__desc {
    font-size: 12px;
    line-height: 18px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsm-presets__card {
    transition: none;
  }
}
`
