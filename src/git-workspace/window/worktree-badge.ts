/**
 * Shared "linked worktree" badge for the Git tool window and the right-column
 * Git page.
 *
 * @module dsh-session-map/git-workspace/window/worktree-badge
 */
import * as React from 'react'

/** Props for {@link WorktreeBadge}. */
export interface WorktreeBadgeProps {
  /** Repository root shown in the tooltip. */
  readonly root: string
  /** Class name for the caller's header style. */
  readonly className?: string | undefined
}

/**
 * Render the linked-worktree badge.
 * @param props - repository root and CSS class.
 * @returns the badge element.
 */
export function WorktreeBadge({ root, className }: WorktreeBadgeProps): React.ReactElement {
  return React.createElement(
    'span',
    {
      className: className ?? 'dgw-wtBadge',
      title: `当前是链接工作树（git worktree）：${root}`,
    },
    '工作树',
  )
}
