/**
 * 模型卡片常驻网格的样式。
 *
 * 网格与输入框卡片、模式预设卡片同宽并居中，由输入框上方的 dock 直接
 * 渲染。每个模型一张等宽卡片，模型自己的推理等级放在同一张卡片里；
 * 数量较多时卡片自然换行，面板以外的触发器与弹层不在这份样式里。
 *
 * @module dsh-session-map/model-cards/css
 */

/** 模型卡片常驻网格样式表。 */
export const MODEL_CARDS_CSS = `
.dsm-models,
.dsm-models * {
  box-sizing: border-box;
}
.dsm-models {
  width: calc(100% - 32px);
  max-width: var(--dsh-composer-card-max-width, 912px);
  margin: 0 auto;
}
.dsm-models__notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0 0 8px;
  padding: 7px 10px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
.dsm-models__noticeText {
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsm-models__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(168px, 100%), 1fr));
  align-items: stretch;
  gap: 8px;
  min-width: 0;
}
.dsm-models__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  min-height: 84px;
  margin: 0;
  padding: 8px 10px 9px;
  border: 1px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: 14px;
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  transition: border-color .16s ease, background .16s ease, box-shadow .16s ease, opacity .16s ease;
}
.dsm-models__card--button {
  appearance: none;
  width: 100%;
  cursor: pointer;
}
@media (hover: hover) {
  .dsm-models__card--button:hover:not([data-selected="true"]):not([aria-disabled="true"]) {
    border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsm-models__card--button:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__card[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 7%, var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2)));
  box-shadow:
    0 0 0 1px var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)),
    0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 12%, transparent);
}
@media (hover: hover) {
  .dsm-models__card[data-selected="true"]:hover {
    border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
    background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 9%, var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2)));
  }
}
.dsm-models__card[aria-disabled="true"] {
  cursor: default;
  opacity: .62;
}
.dsm-models__cardTop {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 5px;
  min-width: 0;
}
.dsm-models__identity {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.dsm-models__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 5px;
  min-width: 0;
  max-width: 100%;
}
.dsm-models__provider {
  max-width: 100%;
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 14px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-models__modelLine {
  display: block;
  min-width: 0;
}
.dsm-models__modelName {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.dsm-models__badge {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  min-height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 16%, transparent);
  color: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 72%, var(--dsw-alias-label-primary));
  font-size: 10px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}
.dsm-models__checkSlot {
  display: inline-flex;
  flex: 0 0 16px;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-top: -1px;
}
.dsm-models__check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-primary-foreground, #fff);
}
.dsm-models__check svg {
  display: block;
}
.dsm-models__levels {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsm-models__levelsLabel {
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 14px;
  font-weight: 500;
}
.dsm-models__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 3px;
  min-width: 0;
}
.dsm-models__chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 2px 3px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color .14s ease, background .14s ease, color .14s ease, opacity .14s ease;
}
@media (hover: hover) {
  .dsm-models__chip:hover:not([data-selected="true"]):not([aria-disabled="true"]) {
    border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dsm-models__chip:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__chip[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 20%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dsm-models__chip[aria-disabled="true"] {
  cursor: default;
  opacity: .62;
}
.dsm-models__noLevels {
  margin-top: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  line-height: 17px;
}
.dsm-models__team {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 6px 12px;
  margin-top: 8px;
  padding: 0 2px;
  min-width: 0;
}
.dsm-models__teamLabel {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 20px;
  font-weight: 500;
}
.dsm-models__teamActions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.dsm-models__teamButton {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 2px 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color .14s ease, background .14s ease, color .14s ease, opacity .14s ease;
}
@media (hover: hover) {
  .dsm-models__teamButton:hover:not([data-selected="true"]):not([aria-disabled="true"]) {
    border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dsm-models__teamButton:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__teamButton[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 20%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dsm-models__teamButton[aria-disabled="true"] {
  cursor: default;
  opacity: .62;
}
.dsm-models__teamError {
  flex-basis: 100%;
  margin: 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.dsm-models__confirm {
  width: min(420px, calc(100vw - 32px));
  max-width: 420px;
  margin: auto;
  padding: 20px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 18px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  box-shadow: var(--dsw-elevation-prominent, 0 18px 48px rgba(0, 0, 0, .34));
  overscroll-behavior: contain;
}
.dsm-models__confirm::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgb(0 0 0 / .45);
}
.dsm-models__confirmTitle {
  margin: 0 0 10px;
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
}
.dsm-models__confirmCopy {
  margin: 0 0 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  line-height: 19px;
}
.dsm-models__confirmError {
  margin: 8px 0 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.dsm-models__confirmActions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}
.dsm-models__confirmButton {
  appearance: none;
  min-height: 32px;
  padding: 5px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  line-height: 20px;
  cursor: pointer;
}
.dsm-models__confirmButton:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsm-models__confirmButton:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__confirmButton:disabled {
  opacity: .55;
  cursor: default;
}
.dsm-models__confirmButton--primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color, #fff));
}
.dsm-models__confirmButton--primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary)));
}
@media (max-width: 520px) {
  .dsm-models__grid {
    gap: 6px;
  }
  .dsm-models__card {
    min-height: 82px;
    padding: 8px 9px 9px;
  }
}
@media (pointer: coarse) {
  .dsm-models__chip {
    min-height: 32px;
    padding: 4px 7px;
    font-size: 12px;
  }
  .dsm-models__teamButton {
    min-height: 32px;
    padding: 4px 10px;
    font-size: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsm-models__card,
  .dsm-models__chip,
  .dsm-models__teamButton {
    transition: none;
  }
}
`
