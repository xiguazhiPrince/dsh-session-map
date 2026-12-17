/**
 * Browser half of the Conversation → MCP tab.
 *
 * Renders the approved design screens (list/detail master-detail, add/edit
 * form, auth banner, empty state, diagnose transcript, import/export). Wire
 * calls live in `./runtime`, pure form/list helpers in `./draft`, wording in
 * `./copy`, and the stylesheet in `./css`; this module is only the renderer
 * and its state machine.
 *
 * @module dsh-session-map/mcp-manager/client
 */
import type { Context } from '@deepseek-ai/cordis'
import * as React from 'react'
import { errorText } from '../session-map/format'
import { mcpPaneMode } from './layout'
import { useElementWidth, useFillHeight } from '../ui/measure'
import {
  MCP_SERVER_NAME_RE,
  formatParameterSummary,
  type McpManagerState,
  type McpServerInput,
  type McpServerState,
  type McpServerView,
  type McpToolSummary,
  type McpTransport,
  type McpUnmanagedView,
  type ToolPermission,
} from './model'

import { COPY } from './copy'
import { MCP_MANAGER_CSS } from './css'
import {
  draftFromServer,
  filterCount,
  formatClock,
  inputFromDraft,
  matchesFilter,
  matchesSearch,
  previewYaml,
  serverMeta,
  stateLabel,
  type FilterKind,
  type FormDraft,
} from './draft'
import { createMcpManagerRuntime, isAbortError, type McpManagerRuntime } from './runtime'

export { createMcpManagerRuntime } from './runtime'
export type { McpActionResult, McpManagerRuntime } from './runtime'
export { MCP_MANAGER_CSS } from './css'

/** Top-level view modes inside the tab. */
type ViewMode =
  | { readonly kind: 'list' }
  | { readonly kind: 'form'; readonly editing: McpServerView | null }
  | { readonly kind: 'diagnose'; readonly server: McpServerView }
  | { readonly kind: 'import' }
  | { readonly kind: 'export'; readonly text: string }

/** Status dot element. */
function StatusDot(props: { readonly state: McpServerState; readonly large?: boolean }): React.ReactElement {
  return React.createElement('span', {
    className: props.large ? 'mcp-dot mcp-dot--lg' : 'mcp-dot',
    'data-state': props.state,
    'aria-hidden': true,
  })
}

/** Transport badge. */
function TransportBadge(props: { readonly transport: McpTransport }): React.ReactElement {
  const http = props.transport === 'http'
  return React.createElement(
    'span',
    { className: http ? 'mcp-badge mcp-badge--http' : 'mcp-badge mcp-badge--stdio' },
    http ? 'HTTP' : 'stdio',
  )
}

/** Enable toggle switch. */
function EnableSwitch(props: {
  readonly enabled: boolean
  readonly disabled?: boolean
  readonly onChange: (enabled: boolean) => void
}): React.ReactElement {
  return React.createElement('button', {
    type: 'button',
    className: 'mcp-switch',
    'data-on': props.enabled ? 'true' : 'false',
    'aria-pressed': props.enabled,
    'aria-label': COPY.enabled,
    disabled: props.disabled,
    onClick: (event: React.MouseEvent) => {
      event.stopPropagation()
      props.onChange(!props.enabled)
    },
  })
}

/** One field row in the detail card. */
function FieldRow(props: {
  readonly label: string
  readonly value: string
  readonly soft?: boolean
  readonly last?: boolean
}): React.ReactElement {
  return React.createElement(
    'div',
    {
      className: [
        'mcp-field',
        props.soft ? 'mcp-field--soft' : '',
        props.last ? 'mcp-field--last' : '',
      ].filter(Boolean).join(' '),
    },
    React.createElement('span', { className: 'mcp-fieldLabel' }, props.label),
    React.createElement('span', { className: 'mcp-fieldValue', title: props.value }, props.value),
  )
}

/** List row card. */
function ServerRow(props: {
  readonly server: McpServerView
  readonly active: boolean
  readonly busy: boolean
  readonly onSelect: () => void
  readonly onToggle: (enabled: boolean) => void
}): React.ReactElement {
  const { server, active, busy, onSelect, onToggle } = props
  return React.createElement(
    // A role=button container instead of a real <button>: the enable switch is
    // its own button, and nesting one button inside another is invalid HTML
    // that breaks keyboard focus and screen-reader activation.
    'div',
    {
      className: server.enabled ? 'mcp-row' : 'mcp-row mcp-row--off',
      'data-active': active ? 'true' : 'false',
      role: 'button',
      tabIndex: 0,
      onClick: onSelect,
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onSelect()
      },
    },
    React.createElement(
      'div',
      { className: 'mcp-rowTop' },
      React.createElement(
        'div',
        { className: 'mcp-rowId' },
        React.createElement(StatusDot, { state: server.state }),
        React.createElement('span', { className: 'mcp-rowName' }, server.name),
        React.createElement(TransportBadge, { transport: server.transport }),
      ),
      React.createElement(EnableSwitch, {
        enabled: server.enabled,
        disabled: busy,
        onChange: onToggle,
      }),
    ),
    React.createElement('div', { className: 'mcp-rowMeta' }, serverMeta(server)),
  )
}

/**
 * Bottom reserve for the measured page height, in px. The session composer and
 * the page's own bottom padding sit below the tab; without this the last rows
 * of the detail pane end up under the composer.
 */
const PAGE_BOTTOM_GAP = 56

/**
 * Floor for the measured page height, in px. Below it the page outgrows the
 * window and the document scrolls, which is how a very short window still
 * reaches the pane instead of showing only the page header.
 */
const PAGE_MIN_HEIGHT = 320

/** Display order of the three answers, weakest permission last. */
const PERMISSIONS: readonly ToolPermission[] = ['allow', 'ask', 'deny']

/** Localized label for one permission. */
function permissionLabel(permission: ToolPermission): string {
  if (permission === 'allow') return COPY.permAllow
  if (permission === 'ask') return COPY.permAsk
  return COPY.permDeny
}

/**
 * Three-state control for one tool.
 *
 * Deliberately NOT a checkbox: the middle answer is a different kind of thing
 * (it runs, but only after a human says so), and a switch would hide that.
 */
function PermissionControl(props: {
  readonly value: ToolPermission
  readonly disabled: boolean
  readonly onChange: (next: ToolPermission) => void
}): React.ReactElement {
  return React.createElement(
    'div',
    { className: 'mcp-perm', role: 'group' },
    ...PERMISSIONS.map(permission => React.createElement(
      'button',
      {
        key: permission,
        type: 'button',
        className: 'mcp-permSeg',
        'data-permission': permission,
        'data-active': permission === props.value ? 'true' : 'false',
        disabled: props.disabled,
        onClick: () => {
          if (permission !== props.value) props.onChange(permission)
        },
      },
      permissionLabel(permission),
    )),
  )
}

/** Localized explanation of what a server's fallback does to future tools. */
function defaultBody(fallback: ToolPermission): string {
  if (fallback === 'deny') return COPY.permDefaultDenyBody
  if (fallback === 'ask') return COPY.permDefaultAskBody
  return COPY.permDefaultAllowBody
}

/** Detail pane for the selected server. */
function ServerDetail(props: {
  readonly server: McpServerView | null
  readonly oauthBusy: boolean
  readonly refreshBusy: boolean
  readonly actionBusy: boolean
  readonly permBusy: boolean
  readonly authUrl: string | null
  readonly onEdit: () => void
  readonly onDiagnose: () => void
  readonly onDelete: () => void
  readonly onLogin: () => void
  readonly onRefreshToken: () => void
  readonly onReconnect: () => void
  readonly onToolPermission: (tool: string, permission: ToolPermission) => void
  readonly onAllToolPermissions: (permission: ToolPermission) => void
}): React.ReactElement {
  const {
    server,
    oauthBusy,
    refreshBusy,
    actionBusy,
    permBusy,
    authUrl,
    onEdit,
    onDiagnose,
    onDelete,
    onLogin,
    onRefreshToken,
    onReconnect,
    onToolPermission,
    onAllToolPermissions,
  } = props
  const [toolQuery, setToolQuery] = React.useState('')
  const [expandedTools, setExpandedTools] = React.useState<ReadonlySet<string>>(() => new Set())

  React.useEffect(() => {
    setToolQuery('')
    setExpandedTools(new Set())
  }, [server?.id])

  if (server === null) {
    return React.createElement(
      'div',
      { className: 'mcp-detailEmpty' },
      COPY.noSelection,
    )
  }

  const needsAuth = server.state === 'auth' || server.oauth
  const toolList = server.toolList ?? []
  /** Absent until the gate manages this server; present once any answer was set. */
  const policy = server.policy
  const toolsKnownButUnlisted = toolList.length === 0 && server.tools > 0
  const query = toolQuery.trim().toLowerCase()
  const filteredTools = query === ''
    ? toolList
    : toolList.filter((tool) => {
        const haystack = `${tool.name}\n${tool.description}\n${formatParameterSummary(tool.parameters)}`.toLowerCase()
        return haystack.includes(query)
      })

  const fields: React.ReactElement[] = []
  fields.push(React.createElement(FieldRow, {
    key: 'transport',
    label: COPY.fieldTransport,
    value: server.transport === 'http' ? 'streamable-http' : 'stdio',
    soft: true,
  }))
  if (server.transport === 'http') {
    fields.push(React.createElement(FieldRow, {
      key: 'url',
      label: COPY.fieldUrl,
      value: server.url || '—',
    }))
    const authHeader = server.headers.Authorization ?? server.headers.authorization
    fields.push(React.createElement(FieldRow, {
      key: 'headers',
      label: 'Authorization',
      value: authHeader ?? COPY.unauthorizedHint,
      soft: true,
      last: true,
    }))
  } else {
    fields.push(React.createElement(FieldRow, {
      key: 'command',
      label: COPY.fieldCommand,
      value: [server.command, ...server.args].filter(Boolean).join(' ') || '—',
    }))
    const envEntries = Object.entries(server.env)
    fields.push(React.createElement(FieldRow, {
      key: 'env',
      label: COPY.fieldEnv,
      value: envEntries.length === 0
        ? '—'
        : envEntries.map(([key, value]) => `${key} = ${value}`).join(' · '),
      soft: true,
    }))
    if (server.cwd !== '') {
      fields.push(React.createElement(FieldRow, {
        key: 'cwd',
        label: COPY.fieldCwd,
        value: server.cwd,
      }))
    }
    fields.push(React.createElement(FieldRow, {
      key: 'timeout',
      label: COPY.fieldTimeout,
      value: `${server.timeoutMs.toLocaleString('en-US')} ms · 自动重连${server.reconnectEnabled ? COPY.reconnectOn : COPY.reconnectOff}`,
      last: true,
    }))
  }

  return React.createElement(
    'div',
    { className: 'mcp-detail' },
    needsAuth
      ? React.createElement(
        'div',
        { className: 'mcp-authBanner', role: 'status' },
        React.createElement(
          'div',
          { className: 'mcp-authText' },
          React.createElement('div', { className: 'mcp-authTitle' }, COPY.authTitle),
          React.createElement('div', { className: 'mcp-authBody' }, COPY.authBody),
          authUrl === null
            ? null
            : React.createElement('div', { className: 'mcp-authHint' }, COPY.loginOpenHint),
        ),
        React.createElement(
          'div',
          { className: 'mcp-authActions' },
          authUrl === null
            ? null
            : React.createElement(
              'a',
              {
                className: 'mcp-btn mcp-btn--authLink',
                href: authUrl,
                target: '_blank',
                rel: 'noopener noreferrer',
              },
              COPY.loginOpen,
            ),
          server.oauthRefreshable
            ? React.createElement(
              'button',
              {
                type: 'button',
                className: 'mcp-btn',
                disabled: refreshBusy || oauthBusy || actionBusy,
                onClick: onRefreshToken,
              },
              refreshBusy ? COPY.refreshingToken : COPY.refreshToken,
            )
            : null,
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'mcp-btn mcp-btn--auth',
              disabled: oauthBusy || actionBusy,
              onClick: onLogin,
            },
            oauthBusy ? COPY.loggingIn : COPY.login,
          ),
        ),
      )
      : null,
    React.createElement(
      'div',
      { className: 'mcp-detailHead' },
      React.createElement(
        'div',
        { className: 'mcp-detailTitle' },
        React.createElement(
          'div',
          { className: 'mcp-detailNameRow' },
          React.createElement(StatusDot, { state: server.state, large: true }),
          React.createElement('h2', { className: 'mcp-detailName' }, server.name),
          React.createElement(
            'span',
            { className: 'mcp-statusPill', 'data-state': server.state },
            stateLabel(server.state),
          ),
        ),
        React.createElement(
          'div',
          { className: 'mcp-detailSub' },
          `${COPY.namespacePrefix}${server.name}${COPY.toolsHintSuffix} · ${COPY.configIdPrefix}${server.id} · ${COPY.nsPrefix}${server.name}`,
        ),
      ),
      React.createElement(
        'div',
        { className: 'mcp-detailActions' },
        server.enabled && (server.state === 'down' || server.state === 'idle')
          ? React.createElement(
            'button',
            {
              type: 'button',
              className: 'mcp-btn mcp-btn--primary',
              disabled: actionBusy,
              onClick: onReconnect,
            },
            COPY.reconnect,
          )
          : null,
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', disabled: actionBusy, onClick: onEdit },
          COPY.edit,
        ),
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', disabled: actionBusy, onClick: onDiagnose },
          COPY.diagnose,
        ),
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn mcp-btn--danger', disabled: actionBusy, onClick: onDelete },
          COPY.delete,
        ),
      ),
    ),
    React.createElement('div', { className: 'mcp-fields' }, ...fields),
    server.expressionCount > 0
      ? React.createElement(
        'div',
        { className: 'mcp-exprNote' },
        `${COPY.expressionPrefix}${server.expressionCount}${COPY.expressionSuffix}`,
      )
      : null,
    policy === undefined
      ? null
      : React.createElement(
        'div',
        { className: 'mcp-default' },
        React.createElement(
          'div',
          { className: 'mcp-defaultText' },
          React.createElement(
            'span',
            { className: 'mcp-defaultTitle' },
            `${COPY.permDefaultTitlePrefix}${permissionLabel(policy.fallback)}`,
          ),
          React.createElement('span', { className: 'mcp-defaultBody' }, defaultBody(policy.fallback)),
        ),
        React.createElement(
          'span',
          { className: 'mcp-defaultPill', 'data-fallback': policy.fallback },
          `${COPY.permDefaultPrefix}${permissionLabel(policy.fallback)}`,
        ),
      ),
    React.createElement(
      'div',
      { className: 'mcp-tools' },
      React.createElement(
        'div',
        { className: 'mcp-toolsHead' },
        React.createElement(
          'span',
          { className: 'mcp-toolsTitle' },
          `${policy === undefined ? COPY.toolsTitle : COPY.permTitle} ${toolList.length > 0 ? toolList.length : server.tools}`,
        ),
        policy === undefined
          ? React.createElement(
            'span',
            { className: 'mcp-toolsHint' },
            toolList.length > 0 && query !== ''
              ? `${COPY.toolsMatchPrefix}${filteredTools.length}${COPY.toolsMatchMid}${toolList.length}${COPY.toolsMatchSuffix}`
              : `${COPY.toolsHintPrefix}${server.name}${COPY.toolsHintSuffix}`,
          )
          : React.createElement(
            'div',
            { className: 'mcp-toolsBulk' },
            ...PERMISSIONS.map(permission => React.createElement(
              'button',
              {
                key: permission,
                type: 'button',
                className: `mcp-bulk mcp-bulk--${permission}`,
                disabled: actionBusy || permBusy,
                onClick: () => onAllToolPermissions(permission),
              },
              permission === 'allow'
                ? COPY.permBulkAllow
                : permission === 'ask' ? COPY.permBulkAsk : COPY.permBulkDeny,
            )),
          ),
      ),
      policy === undefined
        ? null
        : React.createElement(
          'span',
          { className: 'mcp-toolsHint' },
          `${COPY.permAllowPrefix}${policy.allow}${COPY.permCountsMid}${COPY.permAskPrefix}${policy.ask}`
          + `${COPY.permCountsMid}${COPY.permDenyPrefix}${policy.deny}`
          + `${COPY.permCountsMid}${COPY.permUnnamedPrefix}${policy.unnamed}`,
        ),
      toolList.length === 0
        ? React.createElement(
          'div',
          { className: 'mcp-toolsEmpty' },
          React.createElement(
            'div',
            { className: 'mcp-toolsEmptyTitle' },
            toolsKnownButUnlisted
              ? `${COPY.toolsCountOnlyTitlePrefix}${server.tools}${COPY.toolsCountOnlyTitleSuffix}`
              : COPY.toolsUnavailableTitle,
          ),
          React.createElement(
            'div',
            { className: 'mcp-toolsEmptyBody' },
            needsAuth
              ? `完成登录并刷新后，这里会列出 mcp__${server.name}__* 工具`
              : toolsKnownButUnlisted
                ? `${COPY.toolsCountOnlyBody}（mcp__${server.name}__*）`
                : server.state === 'down'
                  ? COPY.toolsDownBody
                  : COPY.toolsUnavailableBody,
          ),
        )
        : React.createElement(
          React.Fragment,
          null,
          React.createElement('input', {
            className: 'mcp-toolSearch',
            type: 'search',
            value: toolQuery,
            placeholder: COPY.toolsSearchPlaceholder,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => setToolQuery(event.target.value),
          }),
          filteredTools.length === 0
            ? React.createElement('div', { className: 'mcp-toolsNoMatch' }, COPY.toolsNoMatch)
            : React.createElement(
              'div',
              { className: 'mcp-toolList' },
              ...filteredTools.map((tool: McpToolSummary, index) => {
                const paramSummary = formatParameterSummary(tool.parameters)
                const expanded = expandedTools.has(tool.name)
                const canExpand = tool.parameters !== undefined
                return React.createElement(
                  'div',
                  {
                    key: tool.name,
                    className: index % 2 === 1 ? 'mcp-tool mcp-tool--soft' : 'mcp-tool',
                  },
                  React.createElement(
                    'div',
                    { className: 'mcp-toolTop' },
                    React.createElement('div', { className: 'mcp-toolName' }, tool.name),
                    tool.permission === undefined
                      ? null
                      : React.createElement(PermissionControl, {
                        value: tool.permission,
                        disabled: actionBusy || permBusy,
                        onChange: (next: ToolPermission) => onToolPermission(tool.name, next),
                      }),
                  ),
                  tool.description === ''
                    ? null
                    : React.createElement('div', { className: 'mcp-toolDesc' }, tool.description),
                  React.createElement(
                    'div',
                    { className: 'mcp-toolParams' },
                    React.createElement(
                      'span',
                      { className: 'mcp-toolParamsSummary' },
                      paramSummary === '' ? COPY.toolsParamsEmpty : paramSummary,
                    ),
                    canExpand
                      ? React.createElement(
                        'button',
                        {
                          type: 'button',
                          className: 'mcp-toolParamsToggle',
                          onClick: () => {
                            setExpandedTools((current) => {
                              const next = new Set(current)
                              if (next.has(tool.name)) next.delete(tool.name)
                              else next.add(tool.name)
                              return next
                            })
                          },
                        },
                        expanded ? COPY.toolsParamsCollapse : COPY.toolsParamsExpand,
                      )
                      : null,
                  ),
                  expanded && canExpand
                    ? React.createElement(
                      'pre',
                      { className: 'mcp-toolSchema' },
                      JSON.stringify(tool.parameters, null, 2),
                    )
                    : null,
                )
              }),
            ),
        ),
    ),
  )
}

/** Add / edit form page. */
function FormPage(props: {
  readonly draft: FormDraft
  readonly onChange: (next: FormDraft) => void
  readonly editing: boolean
  readonly saving: boolean
  readonly failure: string | null
  readonly onCancel: () => void
  readonly onSave: () => void
}): React.ReactElement {
  const { draft, onChange, editing, saving, failure, onCancel, onSave } = props
  const set = <K extends keyof FormDraft>(key: K, value: FormDraft[K]): void => {
    onChange({ ...draft, [key]: value })
  }
  const http = draft.transport === 'http'
  return React.createElement(
    'div',
    { className: 'mcp-page mcp-page--form' },
    React.createElement('style', null, MCP_MANAGER_CSS),
    React.createElement(
      'div',
      { className: 'mcp-formHead' },
      React.createElement(
        'div',
        { className: 'mcp-head' },
        React.createElement('h1', { className: 'mcp-title' }, editing ? COPY.formEditTitle : COPY.formAddTitle),
        React.createElement('p', { className: 'mcp-desc' }, COPY.formDesc),
      ),
      React.createElement(
        'div',
        { className: 'mcp-toolbar' },
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', onClick: onCancel, disabled: saving },
          COPY.cancel,
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-btn mcp-btn--primary',
            onClick: onSave,
            disabled: saving || !MCP_SERVER_NAME_RE.test(draft.name.trim()),
          },
          saving ? COPY.saving : COPY.save,
        ),
      ),
    ),
    failure === null
      ? null
      : React.createElement(
        'div',
        { className: 'mcp-status mcp-status--error', role: 'alert' },
        React.createElement('div', { className: 'mcp-statusTitle' }, failure),
      ),
    React.createElement(
      'div',
      { className: 'mcp-formBody' },
      React.createElement(
        'div',
        { className: 'mcp-formCard' },
        React.createElement(
          'label',
          { className: 'mcp-label' },
          COPY.labelName,
          React.createElement('input', {
            className: 'mcp-input',
            value: draft.name,
            spellCheck: false,
            disabled: editing,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              set('name', event.currentTarget.value)
            },
          }),
          React.createElement('span', { className: 'mcp-hint' }, COPY.hintName),
        ),
        React.createElement(
          'div',
          { className: 'mcp-label' },
          COPY.labelTransport,
          React.createElement(
            'div',
            { className: 'mcp-seg' },
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'mcp-segBtn',
                'data-active': !http ? 'true' : 'false',
                onClick: () => { set('transport', 'stdio') },
              },
              COPY.transportStdio,
            ),
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'mcp-segBtn',
                'data-active': http ? 'true' : 'false',
                onClick: () => { set('transport', 'http') },
              },
              COPY.transportHttp,
            ),
          ),
        ),
        http
          ? React.createElement(
            React.Fragment,
            null,
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelUrl,
              React.createElement('input', {
                className: 'mcp-input',
                value: draft.url,
                spellCheck: false,
                placeholder: 'https://…',
                onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                  set('url', event.currentTarget.value)
                },
              }),
            ),
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelHeaders,
              React.createElement('textarea', {
                className: 'mcp-textarea',
                value: draft.headersText,
                spellCheck: false,
                rows: 4,
                onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
                  set('headersText', event.currentTarget.value)
                },
              }),
              React.createElement('span', { className: 'mcp-hint' }, COPY.secretHint),
            ),
          )
          : React.createElement(
            React.Fragment,
            null,
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelCommand,
              React.createElement('input', {
                className: 'mcp-input',
                value: draft.command,
                spellCheck: false,
                onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                  set('command', event.currentTarget.value)
                },
              }),
            ),
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelArgs,
              React.createElement('textarea', {
                className: 'mcp-textarea',
                value: draft.argsText,
                spellCheck: false,
                rows: 4,
                onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
                  set('argsText', event.currentTarget.value)
                },
              }),
            ),
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelEnv,
              React.createElement('textarea', {
                className: 'mcp-textarea',
                value: draft.envText,
                spellCheck: false,
                rows: 3,
                onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
                  set('envText', event.currentTarget.value)
                },
              }),
              React.createElement('span', { className: 'mcp-hint' }, COPY.hintEnv),
              React.createElement('span', { className: 'mcp-hint' }, COPY.secretHint),
            ),
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelCwd,
              React.createElement('input', {
                className: 'mcp-input',
                value: draft.cwd,
                spellCheck: false,
                onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                  set('cwd', event.currentTarget.value)
                },
              }),
            ),
          ),
        React.createElement(
          'div',
          { className: 'mcp-advanced' },
          React.createElement('div', { className: 'mcp-advancedTitle' }, COPY.advanced),
          React.createElement(
            'div',
            { className: 'mcp-advancedRow' },
            React.createElement(
              'label',
              { className: 'mcp-label' },
              COPY.labelTimeout,
              React.createElement('input', {
                className: 'mcp-input',
                value: draft.timeoutMs,
                inputMode: 'numeric',
                onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                  set('timeoutMs', event.currentTarget.value)
                },
              }),
            ),
            React.createElement(
              'div',
              { className: 'mcp-label' },
              COPY.labelReconnect,
              React.createElement(
                'div',
                { className: 'mcp-reconnectRow' },
                React.createElement(
                  'span',
                  null,
                  draft.reconnectEnabled ? '开启' : '关闭',
                ),
                React.createElement(EnableSwitch, {
                  enabled: draft.reconnectEnabled,
                  onChange: (enabled) => { set('reconnectEnabled', enabled) },
                }),
              ),
            ),
          ),
          React.createElement(
            'label',
            { className: 'mcp-check' },
            React.createElement('input', {
              type: 'checkbox',
              checked: draft.enabled,
              onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                set('enabled', event.currentTarget.checked)
              },
            }),
            COPY.enabled,
          ),
        ),
      ),
      React.createElement(
        'aside',
        { className: 'mcp-formSide' },
        React.createElement(
          'div',
          { className: 'mcp-previewCard' },
          React.createElement('div', { className: 'mcp-previewTitle' }, COPY.previewTitle),
          React.createElement('pre', { className: 'mcp-previewCode' }, previewYaml(draft)),
        ),
        React.createElement(
          'div',
          { className: 'mcp-noteCard' },
          React.createElement('div', { className: 'mcp-noteTitle' }, COPY.formNoteTitle),
          React.createElement('div', { className: 'mcp-noteBody' }, COPY.formNoteBody),
        ),
      ),
    ),
  )
}

/** Diagnose transcript page. */
function DiagnosePage(props: {
  readonly server: McpServerView
  readonly text: string
  readonly loading: boolean
  readonly failure: string | null
  readonly onBack: () => void
  readonly onRerun: () => void
  readonly onCopy: () => void
}): React.ReactElement {
  const { server, text, loading, failure, onBack, onRerun, onCopy } = props
  return React.createElement(
    'div',
    { className: 'mcp-page mcp-page--diag' },
    React.createElement('style', null, MCP_MANAGER_CSS),
    React.createElement(
      'div',
      { className: 'mcp-formHead' },
      React.createElement(
        'div',
        { className: 'mcp-head' },
        React.createElement(
          'div',
          { className: 'mcp-crumb' },
          React.createElement(
            'button',
            { type: 'button', className: 'mcp-back', onClick: onBack },
            COPY.diagnoseBack + server.name,
          ),
          React.createElement('span', { className: 'mcp-crumbSep' }, '/'),
          React.createElement('h1', { className: 'mcp-title' }, COPY.diagnoseTitle),
        ),
        React.createElement('p', { className: 'mcp-desc' }, COPY.diagnoseDesc),
      ),
      React.createElement(
        'div',
        { className: 'mcp-toolbar' },
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', onClick: onCopy, disabled: text === '' },
          COPY.copyLog,
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-btn mcp-btn--primary',
            onClick: onRerun,
            disabled: loading,
          },
          loading ? COPY.diagnosing : COPY.rerun,
        ),
      ),
    ),
    failure === null
      ? null
      : React.createElement(
        'div',
        { className: 'mcp-status mcp-status--error', role: 'alert' },
        React.createElement('div', { className: 'mcp-statusTitle' }, failure),
      ),
    React.createElement(
      'div',
      { className: 'mcp-diagBody' },
      React.createElement(
        'div',
        { className: 'mcp-diagMain' },
        React.createElement(
          'div',
          { className: 'mcp-log' },
          React.createElement(
            'div',
            { className: 'mcp-logHead' },
            React.createElement(
              'span',
              null,
              `transcript · ${server.transport === 'http' ? 'HTTP' : 'stdio'}`,
            ),
            React.createElement(
              'span',
              null,
              loading ? COPY.diagnosing : (text === '' ? '—' : `${text.split('\n').length} 行`),
            ),
          ),
          React.createElement(
            'pre',
            { className: 'mcp-logBody' },
            loading && text === '' ? COPY.diagnosing : (text === '' ? '（无输出）' : text),
          ),
        ),
      ),
      React.createElement(
        'aside',
        { className: 'mcp-diagSide' },
        React.createElement(
          'div',
          { className: 'mcp-noteCard' },
          React.createElement('div', { className: 'mcp-noteTitle' }, COPY.diagnoseTarget),
          React.createElement(FieldRow, { label: 'serverName', value: server.name, soft: true }),
          React.createElement(FieldRow, {
            label: COPY.fieldTransport,
            value: server.transport === 'http' ? 'streamable-http' : 'stdio',
          }),
          React.createElement(FieldRow, {
            label: server.transport === 'http' ? COPY.fieldUrl : COPY.fieldCommand,
            value: server.transport === 'http'
              ? server.url
              : [server.command, ...server.args].filter(Boolean).join(' '),
            last: true,
          }),
        ),
        React.createElement(
          'div',
          { className: 'mcp-noteCard' },
          React.createElement('div', { className: 'mcp-noteTitle' }, COPY.diagnoseNoteTitle),
          React.createElement('div', { className: 'mcp-noteBody' }, COPY.diagnoseNoteBody),
        ),
      ),
    ),
  )
}

/** Import paste page. */
function ImportPage(props: {
  readonly text: string
  readonly onChange: (text: string) => void
  readonly busy: boolean
  readonly failure: string | null
  readonly onCancel: () => void
  readonly onImport: () => void
}): React.ReactElement {
  return React.createElement(
    'div',
    { className: 'mcp-page mcp-page--form' },
    React.createElement('style', null, MCP_MANAGER_CSS),
    React.createElement(
      'div',
      { className: 'mcp-formHead' },
      React.createElement(
        'div',
        { className: 'mcp-head' },
        React.createElement('h1', { className: 'mcp-title' }, COPY.importTitle),
        React.createElement('p', { className: 'mcp-desc' }, COPY.importDesc),
      ),
      React.createElement(
        'div',
        { className: 'mcp-toolbar' },
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', onClick: props.onCancel, disabled: props.busy },
          COPY.cancel,
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-btn mcp-btn--primary',
            onClick: props.onImport,
            disabled: props.busy || props.text.trim() === '',
          },
          props.busy ? COPY.importing : COPY.importRun,
        ),
      ),
    ),
    props.failure === null
      ? null
      : React.createElement(
        'div',
        { className: 'mcp-status mcp-status--error', role: 'alert' },
        React.createElement('div', { className: 'mcp-statusTitle' }, props.failure),
      ),
    React.createElement('textarea', {
      className: 'mcp-textarea mcp-textarea--import',
      value: props.text,
      spellCheck: false,
      placeholder: COPY.importPlaceholder,
      onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        props.onChange(event.currentTarget.value)
      },
    }),
  )
}

/** Export preview page. */
function ExportPage(props: {
  readonly text: string
  readonly onBack: () => void
  readonly onCopy: () => void
  readonly onDownload: () => void
}): React.ReactElement {
  return React.createElement(
    'div',
    { className: 'mcp-page mcp-page--form' },
    React.createElement('style', null, MCP_MANAGER_CSS),
    React.createElement(
      'div',
      { className: 'mcp-formHead' },
      React.createElement(
        'div',
        { className: 'mcp-head' },
        React.createElement('h1', { className: 'mcp-title' }, COPY.exportTitle),
        React.createElement('p', { className: 'mcp-desc' }, 'Claude / Codex 兼容的 mcpServers JSON。'),
      ),
      React.createElement(
        'div',
        { className: 'mcp-toolbar' },
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', onClick: props.onBack },
          COPY.cancel,
        ),
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', onClick: props.onCopy },
          COPY.exportCopy,
        ),
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn mcp-btn--primary', onClick: props.onDownload },
          COPY.exportDownload,
        ),
      ),
    ),
    React.createElement('pre', { className: 'mcp-logBody mcp-exportBody' }, props.text),
  )
}

/** Empty state when the profile has no servers. */
function EmptyState(props: {
  readonly onAdd: () => void
  readonly onImport: () => void
}): React.ReactElement {
  return React.createElement(
    'div',
    { className: 'mcp-empty' },
    React.createElement(
      'div',
      { className: 'mcp-emptyCard' },
      React.createElement('div', { className: 'mcp-emptyIcon' }, 'MCP'),
      React.createElement('div', { className: 'mcp-emptyTitle' }, COPY.emptyTitle),
      React.createElement('div', { className: 'mcp-emptyBody' }, COPY.emptyBody),
      React.createElement(
        'div',
        { className: 'mcp-emptyActions' },
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn mcp-btn--primary', onClick: props.onAdd },
          COPY.emptyCtaAdd,
        ),
        React.createElement(
          'button',
          { type: 'button', className: 'mcp-btn', onClick: props.onImport },
          COPY.emptyCtaImport,
        ),
      ),
    ),
  )
}

/**
 * Unmanaged-rows banner: the dashed discovery card, and the solid confirm
 * card that replaces it in place after「收编 N 台」.
 */
function UnmanagedBanner(props: {
  readonly unmanaged: readonly McpUnmanagedView[]
  readonly busy: boolean
  readonly patchFile: string
  readonly onAdopt: () => void
}): React.ReactElement {
  const { unmanaged, busy, patchFile, onAdopt } = props
  const [confirming, setConfirming] = React.useState(false)
  const adoptable = unmanaged.filter((row) => row.conflict === undefined)

  if (confirming && adoptable.length > 0) {
    return React.createElement(
      'div',
      { className: 'mcp-adpt' },
      React.createElement('div', { className: 'mcp-adptCrumb' }, COPY.adoptConfirmCrumb),
      React.createElement(
        'div',
        { className: 'mcp-adptTitle' },
        `${COPY.adoptConfirmTitlePrefix}${adoptable.length}${COPY.adoptConfirmTitleSuffix}`,
      ),
      React.createElement('div', { className: 'mcp-adptBody' }, COPY.adoptBody),
      ...adoptable.map((row) => React.createElement(
        'div',
        { key: `${row.id}|${row.name}`, className: 'mcp-adptEntry' },
        React.createElement(
          'div',
          { className: 'mcp-adptEntryTop' },
          React.createElement('span', { className: 'mcp-adptEntryName' }, row.name),
          React.createElement(TransportBadge, { transport: row.transport }),
          React.createElement('span', { className: 'mcp-adptEntryId', title: row.id }, row.id),
        ),
        React.createElement(
          'div',
          { className: 'mcp-adptEndpoint' },
          row.endpoint === '' ? '(未配置地址)' : row.endpoint,
        ),
      )),
      React.createElement(
        'div',
        { className: 'mcp-adptPath' },
        React.createElement('span', null, COPY.adoptWriteLabel),
        React.createElement('span', { className: 'mcp-adptPathFile' }, patchFile),
      ),
      React.createElement(
        'div',
        { className: 'mcp-adptActions' },
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-btn',
            disabled: busy,
            onClick: () => { setConfirming(false) },
          },
          COPY.cancel,
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-btn mcp-btn--primary',
            disabled: busy,
            onClick: onAdopt,
          },
          busy ? COPY.adopting : COPY.adoptGo,
        ),
      ),
    )
  }

  return React.createElement(
    'div',
    { className: 'mcp-unmanaged' },
    React.createElement(
      'div',
      { className: 'mcp-unHead' },
      React.createElement(
        'div',
        { className: 'mcp-unHeadText' },
        React.createElement(
          'div',
          { className: 'mcp-unTitle' },
          `${COPY.unmanagedTitlePrefix}${unmanaged.length}${COPY.unmanagedTitleSuffix}`,
        ),
        React.createElement('div', { className: 'mcp-unBody' }, COPY.unmanagedBody),
      ),
      React.createElement('span', { className: 'mcp-unCount' }, String(unmanaged.length)),
    ),
    ...unmanaged.map((row) => React.createElement(
      'div',
      { key: `${row.id}|${row.name}`, className: 'mcp-unRow' },
      React.createElement(
        'div',
        { className: 'mcp-unRowTop' },
        React.createElement('span', { className: 'mcp-dot', 'aria-hidden': true }),
        React.createElement('span', { className: 'mcp-unName' }, row.name),
        React.createElement(TransportBadge, { transport: row.transport }),
        React.createElement('span', { className: 'mcp-unId', title: row.id }, row.id),
      ),
      row.conflict === undefined
        ? null
        : React.createElement('div', { className: 'mcp-unConflict' }, row.conflict),
    )),
    adoptable.length === 0
      ? null
      : React.createElement(
        'div',
        { className: 'mcp-unActions' },
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'mcp-btn mcp-btn--primary',
            disabled: busy,
            onClick: () => { setConfirming(true) },
          },
          `${COPY.adoptRun} ${adoptable.length} 台`,
        ),
      ),
  )
}

/** Master-detail list page. */
export function ListPage(props: {
  readonly state: McpManagerState
  readonly selectedName: string | null
  readonly search: string
  readonly filter: FilterKind
  readonly refreshing: boolean
  readonly updatedAt: string | null
  readonly staleFailure: string | null
  readonly actionFailure: string | null
  readonly actionWarning: string | null
  readonly actionBusy: boolean
  readonly oauthBusy: boolean
  readonly refreshBusy: boolean
  readonly authUrl: string | null
  readonly adoptNotice: string | null
  /** Whether the profile-default switch is being saved. */
  readonly defaultBusy: boolean
  readonly onSetDefault: (enabled: boolean) => void
  readonly onSearch: (value: string) => void
  readonly onFilter: (filter: FilterKind) => void
  readonly onRefresh: () => void
  readonly onSelect: (name: string) => void
  readonly onToggle: (server: McpServerView, enabled: boolean) => void
  readonly onAdopt: () => void
  readonly onAdd: () => void
  readonly onImport: () => void
  readonly onExport: () => void
  readonly onEdit: () => void
  readonly onDiagnose: () => void
  readonly onDelete: () => void
  readonly onLogin: () => void
  readonly onRefreshToken: () => void
  readonly onReconnect: (server: McpServerView) => void
  readonly permBusy: boolean
  readonly onToolPermission: (server: McpServerView, tool: string, permission: ToolPermission) => void
  readonly onAllToolPermission: (server: McpServerView, permission: ToolPermission) => void
  /**
   * 窄档里详情页顶部的「返回列表」；宽档不渲染它。
   */
  readonly onBack?: (() => void) | undefined
  /**
   * 页面宽度的指定值，只给测试与排版审计用；宿主不会传它。
   */
  readonly width?: number
}): React.ReactElement {
  const {
    state,
    selectedName,
    search,
    filter,
    refreshing,
    updatedAt,
    staleFailure,
    actionFailure,
    actionWarning,
    actionBusy,
    oauthBusy,
    refreshBusy,
    authUrl,
    adoptNotice,
    defaultBusy,
    onSetDefault,
    onSearch,
    onFilter,
    onRefresh,
    onSelect,
    onToggle,
    onAdopt,
    onAdd,
    onImport,
    onExport,
    onEdit,
    onDiagnose,
    onDelete,
    onLogin,
    onRefreshToken,
    onReconnect,
    permBusy,
    onToolPermission,
    onAllToolPermission,
  } = props

  const filtered = state.servers.filter(
    server => matchesFilter(server, filter) && matchesSearch(server, search),
  )
  const selected = filtered.find(server => server.name === selectedName)
    ?? state.servers.find(server => server.name === selectedName)
    ?? null
  const updated = formatClock(updatedAt ?? state.updatedAt)
  const showEmpty = state.servers.length === 0 && search === '' && filter === 'all'

  const chips: Array<{ readonly id: FilterKind; readonly label: string }> = [
    { id: 'all', label: COPY.filterAll },
    { id: 'online', label: COPY.filterOnline },
    { id: 'auth', label: COPY.filterAuth },
    { id: 'off', label: COPY.filterOff },
  ]

  /**
   * The tab hands this page no height, so a flex ratio has nothing to divide:
   * measuring from the page's own top edge to the bottom of the nearest scroll
   * container is the only exact height available. Filling that height makes the
   * detail pane the one scroll region of the right column — head, fields and
   * tool list travel together — and the page itself never scrolls.
   *
   * 窄档只显示一栏，页面跟着外层的会话列滚动，不再自己占满一屏，以免出现嵌套滚动。
   */
  // 页面宽度决定主从两栏还是整页二选一，不跟视口走。
  const measured = useElementWidth(props.width)
  const mode = mcpPaneMode(measured.width)
  const pageRef = measured.ref
  const fillHeight = useFillHeight(measured.ref)
  const [pageHeight, setPageHeight] = React.useState<number | null>(null)

  React.useEffect(() => {
    const fit = (): void => {
      const element = pageRef.current
      if (element === null || typeof window === 'undefined') return
      const top = element.getBoundingClientRect().top
      setPageHeight(Math.max(PAGE_MIN_HEIGHT, Math.floor(window.innerHeight - top - PAGE_BOTTOM_GAP)))
    }
    fit()
    if (typeof window === 'undefined') return undefined
    window.addEventListener('resize', fit)
    return () => { window.removeEventListener('resize', fit) }
  }, [pageRef])

  const available = fillHeight ?? pageHeight
  const height = mode === 'push' || available === null ? null : Math.max(PAGE_MIN_HEIGHT, available)
  const detailNode = React.createElement(ServerDetail, {
    server: selected,
    oauthBusy,
    refreshBusy,
    actionBusy,
    permBusy,
    authUrl,
    onEdit,
    onDiagnose,
    onDelete,
    onLogin,
    onRefreshToken,
    onReconnect: () => {
      if (selected !== null) onReconnect(selected)
    },
    onToolPermission: (tool: string, permission: ToolPermission) => {
      if (selected !== null) onToolPermission(selected, tool, permission)
    },
    onAllToolPermissions: (permission: ToolPermission) => {
      if (selected !== null) onAllToolPermission(selected, permission)
    },
  })

  return React.createElement(
    'div',
    {
      className: 'mcp-page' + (mode === 'push' ? ' mcp-page--push' : ''),
      ref: pageRef,
      'data-panes': mode,
      style: height === null ? undefined : { height: `${String(height)}px` },
    },
    React.createElement('style', null, MCP_MANAGER_CSS),
    React.createElement(
      'div',
      { className: 'mcp-shell' },
      React.createElement(
        'div',
        { className: 'mcp-header' },
        React.createElement(
          'div',
          { className: 'mcp-head' },
          React.createElement('h1', { className: 'mcp-title' }, COPY.title),
          React.createElement('p', { className: 'mcp-desc' }, COPY.description),
        ),
      ),
      state.gate?.active === true && state.gate.reason === undefined
        ? null
        : React.createElement(
          'div',
          { className: 'mcp-status mcp-status--warn', role: 'status' },
          React.createElement(
            'div',
            { className: 'mcp-statusTitle' },
            `${COPY.gateWarnTitle}${state.gate?.reason ?? '权限门未安装'}`,
          ),
        ),
      staleFailure === null
        ? null
        : React.createElement(
          'div',
          { className: 'mcp-status mcp-status--warn', role: 'status' },
          React.createElement('div', { className: 'mcp-statusTitle' }, COPY.staleFailure),
          React.createElement('div', { className: 'mcp-statusPath' }, staleFailure),
        ),
      state.unmanaged.length === 0
        ? null
        : React.createElement(UnmanagedBanner, {
          unmanaged: state.unmanaged,
          busy: actionBusy,
          patchFile: state.patchFile,
          onAdopt,
        }),
      actionFailure === null
        ? null
        : React.createElement(
          'div',
          { className: 'mcp-status mcp-status--error', role: 'alert' },
          React.createElement('div', { className: 'mcp-statusTitle' }, actionFailure),
        ),
      actionWarning === null
        ? null
        : React.createElement(
          'div',
          { className: 'mcp-status mcp-status--warn', role: 'status' },
          React.createElement(
            'div',
            { className: 'mcp-statusTitle' },
            `${COPY.warningTitle}${actionWarning}`,
          ),
        ),
      showEmpty
        ? React.createElement(EmptyState, { onAdd, onImport })
        : React.createElement(
          'div',
          { className: 'mcp-split' + (mode === 'push' ? ' mcp-split--push' : '') },
          // 窄档列表与详情二选一：选中服务器后列表让位给详情，由详情顶部的返回退回。
          mode === 'push' && selected !== null
            ? null
            : React.createElement(
              'div',
            { className: 'mcp-master' },
            React.createElement(
              'div',
              { className: 'mcp-masterTools' },
              React.createElement(
                'div',
                { className: 'mcp-toolbar' },
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'mcp-btn mcp-btn--primary',
                    onClick: onAdd,
                    disabled: actionBusy,
                  },
                  COPY.add,
                ),
                React.createElement(
                  'button',
                  { type: 'button', className: 'mcp-btn', onClick: onImport, disabled: actionBusy },
                  COPY.import,
                ),
                React.createElement(
                  'button',
                  { type: 'button', className: 'mcp-btn', onClick: onExport, disabled: actionBusy },
                  COPY.export,
                ),
                updated === null
                  ? null
                  : React.createElement(
                    'span',
                    { className: 'mcp-updated' },
                    COPY.updatedPrefix + updated,
                  ),
              ),
              React.createElement(
                'div',
                { className: 'mcp-toolbarRow' },
                React.createElement('input', {
                  className: 'mcp-search',
                  value: search,
                  placeholder: COPY.searchPlaceholder,
                  onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                    onSearch(event.currentTarget.value)
                  },
                }),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'mcp-btn',
                    onClick: onRefresh,
                    disabled: refreshing,
                  },
                  refreshing ? COPY.refreshing : COPY.refresh,
                ),
              ),
              React.createElement(
                'div',
                { className: 'mcp-chips' },
                ...chips.map(chip => React.createElement(
                  'button',
                  {
                    key: chip.id,
                    type: 'button',
                    className: 'mcp-chip',
                    'data-active': filter === chip.id ? 'true' : 'false',
                    onClick: () => { onFilter(chip.id) },
                  },
                  `${chip.label} ${filterCount(state.servers, chip.id)}`,
                )),
              ),
              React.createElement(
                'div',
                { className: 'mcp-defaultRow' },
                React.createElement(
                  'div',
                  { className: 'mcp-defaultText' },
                  React.createElement('span', { className: 'mcp-defaultLabel' }, COPY.defaultLabel),
                  React.createElement(
                    'span',
                    { className: 'mcp-defaultHint' },
                    state.defaultEnabled ? COPY.defaultOn : COPY.defaultOff,
                  ),
                ),
                React.createElement('button', {
                  type: 'button',
                  className: 'mcp-switch',
                  'data-on': state.defaultEnabled ? 'true' : 'false',
                  'aria-pressed': state.defaultEnabled,
                  'aria-label': COPY.defaultLabel,
                  title: state.defaultEnabled ? COPY.defaultOn : COPY.defaultOff,
                  disabled: defaultBusy,
                  onClick: (): void => { onSetDefault(!state.defaultEnabled) },
                }),
              ),
            ),
            adoptNotice === null
              ? null
              : React.createElement(
                'div',
                { className: 'mcp-stripOk', role: 'status' },
                React.createElement('span', {
                  className: 'mcp-dot',
                  'data-state': 'online',
                  'aria-hidden': true,
                }),
                adoptNotice,
              ),
            filtered.length === 0
              ? React.createElement('div', { className: 'mcp-noMatch' }, COPY.noMatch)
              : filtered.map(server => React.createElement(ServerRow, {
                key: server.id,
                server,
                active: selected?.name === server.name,
                busy: actionBusy,
                onSelect: () => { onSelect(server.name) },
                onToggle: (enabled) => { onToggle(server, enabled) },
              })),
          ),
          mode === 'push'
            ? selected === null
              ? null
              : React.createElement(
                'aside',
                { className: 'mcp-detailPane mcp-detailPane--push' },
                React.createElement(
                  'div',
                  { className: 'mcp-detailCrumb' },
                  React.createElement('button', {
                    type: 'button',
                    className: 'mcp-back',
                    onClick: () => { props.onBack?.() },
                  }, '← 返回列表'),
                ),
                detailNode,
              )
            : React.createElement(
              'aside',
              { className: 'mcp-detailPane' },
              detailNode,
            ),
        ),
    ),
  )
}

/**
 * Build the Conversation tab body.
 *
 * Controllers: list refresh, mutate/diagnose, and OAuth poll each own an
 * AbortController. Unmount aborts all three.
 * @param runtime - Host capabilities.
 */
export function createMcpManagerTab(
  runtime: McpManagerRuntime,
): (props: { readonly sessionId: string }) => React.ReactElement {
  function McpManagerTab(_props: { readonly sessionId: string }): React.ReactElement {
    const [state, setState] = React.useState<McpManagerState | null>(null)
    const [failure, setFailure] = React.useState<string | null>(null)
    const [staleFailure, setStaleFailure] = React.useState<string | null>(null)
    const [actionFailure, setActionFailure] = React.useState<string | null>(null)
    const [actionWarning, setActionWarning] = React.useState<string | null>(null)
    const [refreshing, setRefreshing] = React.useState(false)
    const [updatedAt, setUpdatedAt] = React.useState<string | null>(null)
    const [selectedName, setSelectedName] = React.useState<string | null>(null)
    const [search, setSearch] = React.useState('')
    const [filter, setFilter] = React.useState<FilterKind>('all')
    const [view, setView] = React.useState<ViewMode>({ kind: 'list' })
    const [draft, setDraft] = React.useState<FormDraft>(draftFromServer(null))
    const [draftDirty, setDraftDirty] = React.useState(false)
    const [importText, setImportText] = React.useState('')
    const [diagText, setDiagText] = React.useState('')
    const [diagLoading, setDiagLoading] = React.useState(false)
    const [diagFailure, setDiagFailure] = React.useState<string | null>(null)
    const [formFailure, setFormFailure] = React.useState<string | null>(null)
    const [saving, setSaving] = React.useState(false)
    const [actionBusy, setActionBusy] = React.useState(false)
    const [oauthBusy, setOauthBusy] = React.useState(false)
    const [refreshBusy, setRefreshBusy] = React.useState(false)
    /** Login link for the server that started the flow, not whichever is selected. */
    const [authLink, setAuthLink] = React.useState<{ readonly name: string; readonly url: string } | null>(null)
    const [permBusy, setPermBusy] = React.useState(false)
    const [adoptNotice, setAdoptNotice] = React.useState<string | null>(null)
    const [defaultBusy, setDefaultBusy] = React.useState(false)

    const listInFlight = React.useRef<AbortController | null>(null)
    const actionInFlight = React.useRef<AbortController | null>(null)
    const oauthInFlight = React.useRef<AbortController | null>(null)
    const permInFlight = React.useRef<AbortController | null>(null)
    const defaultInFlight = React.useRef<AbortController | null>(null)
    const hasData = React.useRef(false)

    const readState = React.useCallback(async (
      quiet: boolean,
      fresh = false,
    ): Promise<McpManagerState | null> => {
      listInFlight.current?.abort()
      const controller = new AbortController()
      listInFlight.current = controller
      setRefreshing(!quiet)
      try {
        const next = await runtime.loadState(controller.signal, fresh)
        if (controller.signal.aborted) return null
        hasData.current = true
        setState(next)
        setFailure(null)
        setStaleFailure(null)
        setUpdatedAt(next.updatedAt || new Date().toISOString())
        setSelectedName((current) => {
          if (current !== null && next.servers.some(server => server.name === current)) return current
          return next.servers[0]?.name ?? null
        })
        return next
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) return null
        const message = `MCP 读取失败：${errorText(error)}`
        if (hasData.current) setStaleFailure(message)
        else setFailure(message)
        return null
      } finally {
        if (listInFlight.current === controller) {
          listInFlight.current = null
          if (!quiet) setRefreshing(false)
        }
      }
    }, [runtime])

    React.useEffect(() => {
      hasData.current = false
      setState(null)
      setFailure(null)
      setStaleFailure(null)
      setActionFailure(null)
      setActionWarning(null)
      setAuthLink(null)
      setAdoptNotice(null)
      setUpdatedAt(null)
      setView({ kind: 'list' })
      void readState(false)
      return () => {
        listInFlight.current?.abort()
        actionInFlight.current?.abort()
        oauthInFlight.current?.abort()
        permInFlight.current?.abort()
        defaultInFlight.current?.abort()
      }
    }, [readState])

    // The approval card writes mcp-tool-policy.json behind this view. Re-read
    // quietly so the tool's row switches to 放行 without a manual refresh.
    React.useEffect(() => {
      const timers: Array<ReturnType<typeof setTimeout>> = []
      const onPolicyChanged = (): void => {
        // The answer route returns as soon as the broker settles; the gate
        // writes the policy just after that. Re-read immediately and twice
        // more so the row updates even when the write lands a tick later.
        void readState(true, true)
        timers.push(setTimeout(() => { void readState(true, true) }, 300))
        timers.push(setTimeout(() => { void readState(true, true) }, 900))
      }
      window.addEventListener('dsh-mcp-policy-changed', onPolicyChanged)
      return () => {
        window.removeEventListener('dsh-mcp-policy-changed', onPolicyChanged)
        for (const timer of timers) clearTimeout(timer)
      }
    }, [readState])

    /**
     * Save the profile-wide default for new Sessions.
     *
     * The Host answers the saved value, so the switch follows the file even if
     * another window changed it first.
     */
    function setDefault(enabled: boolean): void {
      defaultInFlight.current?.abort()
      const controller = new AbortController()
      defaultInFlight.current = controller
      setDefaultBusy(true)
      setActionFailure(null)
      void runtime.setSessionDefault(enabled, controller.signal).then(
        next => {
          if (controller.signal.aborted) return
          setState(current => current === null ? current : { ...current, defaultEnabled: next })
          // An open Session without its own entry changes meaning with this
          // switch; tell the composer chip to re-read its state.
          window.dispatchEvent(new CustomEvent('dsh-mcp-default-changed'))
        },
        (error: unknown) => {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(`保存默认设置失败：${errorText(error)}`)
        },
      ).finally(() => {
        if (defaultInFlight.current === controller) {
          defaultInFlight.current = null
          setDefaultBusy(false)
        }
      })
    }

    /**
     * Write one answer, or one server's whole set, and adopt the state the
     * Host returns: the write and the gate's new view come back together, so a
     * permission can never render without being enforced.
     */
    function submitPermission(
      server: McpServerView,
      tool: string | null,
      permission: ToolPermission,
    ): void {
      const controller = new AbortController()
      permInFlight.current?.abort()
      permInFlight.current = controller
      setPermBusy(true)
      setActionFailure(null)
      void (async (): Promise<void> => {
        try {
          const next = tool === null
            ? await runtime.setAllToolPermissions(server.name, permission, controller.signal)
            : await runtime.setToolPermission(server.name, tool, permission, controller.signal)
          if (controller.signal.aborted) return
          setState(next)
          setUpdatedAt(next.updatedAt || new Date().toISOString())
          // A permission edit can make an existing temporary allowance
          // irrelevant (放行/禁止); the composer strip re-reads its list.
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dsh-mcp-policy-changed'))
          }
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (permInFlight.current === controller) {
            permInFlight.current = null
            setPermBusy(false)
          }
        }
      })()
    }

    function setToolPermission(
      server: McpServerView,
      tool: string,
      permission: ToolPermission,
    ): void {
      submitPermission(server, tool, permission)
    }

    function setAllToolPermissions(server: McpServerView, permission: ToolPermission): void {
      if (permission === 'deny' && typeof window !== 'undefined') {
        const count = server.toolList?.length ?? server.tools
        if (!window.confirm(`${COPY.permBulkDeny} ${String(count)} 个工具？此操作会覆盖这些工具现在的设置。`)) return
      }
      submitPermission(server, null, permission)
    }

    function openForm(editing: McpServerView | null): void {
      setDraft(draftFromServer(editing))
      setDraftDirty(false)
      setFormFailure(null)
      setView({ kind: 'form', editing })
    }

    function changeDraft(next: FormDraft): void {
      setDraft(next)
      setDraftDirty(true)
    }

    function leaveForm(): void {
      if (draftDirty && typeof window !== 'undefined' && !window.confirm(COPY.confirmDiscard)) return
      setView({ kind: 'list' })
      setFormFailure(null)
      setDraftDirty(false)
    }

    function saveForm(): void {
      if (saving) return
      let input: McpServerInput
      try {
        input = inputFromDraft(draft)
      } catch (error) {
        setFormFailure(errorText(error))
        return
      }
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setSaving(true)
      setFormFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.saveServer(input, controller.signal)
          if (controller.signal.aborted) return
          setActionWarning(result.warning?.message ?? null)
          setDraftDirty(false)
          setView({ kind: 'list' })
          setSelectedName(input.name)
          await readState(true)
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setFormFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setSaving(false)
          }
        }
      })()
    }

    function toggle(server: McpServerView, enabled: boolean): void {
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setActionBusy(true)
      setActionFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.toggleServer(server.name, enabled, controller.signal)
          if (controller.signal.aborted) return
          setActionWarning(result.warning?.message ?? null)
          await readState(true)
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setActionBusy(false)
          }
        }
      })()
    }

    function removeSelected(): void {
      const server = state?.servers.find(item => item.name === selectedName)
      if (server === undefined || actionBusy) return
      if (
        typeof window !== 'undefined'
        && !window.confirm(`${COPY.confirmDelete}${server.name}${COPY.confirmDeleteSuffix}`)
      ) return
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setActionBusy(true)
      setActionFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.removeServer(server.name, controller.signal)
          if (controller.signal.aborted) return
          setActionWarning(result.warning?.message ?? null)
          setAuthLink(null)
          setSelectedName(null)
          await readState(true)
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setActionBusy(false)
          }
        }
      })()
    }

    function reconnect(server: McpServerView): void {
      if (actionBusy) return
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setActionBusy(true)
      setActionFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const next = await runtime.reconnect(server.name, controller.signal)
          if (controller.signal.aborted) return
          hasData.current = true
          setState(next)
          setFailure(null)
          setStaleFailure(null)
          setUpdatedAt(next.updatedAt || new Date().toISOString())
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setActionBusy(false)
          }
        }
      })()
    }

    function adopt(): void {
      if (actionBusy) return
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setActionBusy(true)
      setActionFailure(null)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.adoptUnmanaged(undefined, controller.signal)
          if (controller.signal.aborted) return
          const adoptedText = result.adopted.length > 0
            ? `${COPY.adoptDonePrefix}${result.adopted.length}${COPY.adoptDoneNamesMid}${result.adopted.join('、')}${COPY.adoptDoneSuffix}`
            : ''
          const skippedText = result.skipped.length > 0
            ? `${result.adopted.length > 0 ? COPY.adoptSkippedMid : ''}${result.skipped.map((item) => `${item.name} ${item.reason}`).join('、')}${COPY.adoptSkippedSuffix}`
            : ''
          setAdoptNotice(
            adoptedText === '' && skippedText === ''
              ? COPY.adoptNoneFound
              : `${adoptedText}${skippedText}`,
          )
          await readState(true)
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setActionBusy(false)
          }
        }
      })()
    }

    function runDiagnose(server: McpServerView): void {
      setView({ kind: 'diagnose', server })
      setDiagText('')
      setDiagFailure(null)
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setDiagLoading(true)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.diagnose(server.name, controller.signal)
          if (controller.signal.aborted) return
          setDiagText(result.text)
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setDiagFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setDiagLoading(false)
          }
        }
      })()
    }

    function startLogin(): void {
      const server = state?.servers.find(item => item.name === selectedName)
      if (server === undefined || oauthBusy) return
      const controller = new AbortController()
      oauthInFlight.current?.abort()
      oauthInFlight.current = controller
      setOauthBusy(true)
      setActionFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const start = await runtime.oauthStart(server.name, controller.signal)
          if (controller.signal.aborted) return
          // One window, opened by the human clicking the link in the banner.
          // The Host used to open a second one, and an async window.open here
          // would be blocked by the browser anyway.
          setAuthLink({ name: server.name, url: start.authorizationUrl })
          for (;;) {
            if (controller.signal.aborted) return
            await new Promise<void>((resolve) => {
              const timer = setTimeout(resolve, 1500)
              controller.signal.addEventListener('abort', () => {
                clearTimeout(timer)
                resolve()
              }, { once: true })
            })
            if (controller.signal.aborted) return
            const poll = await runtime.oauthPoll(start.flowId, controller.signal)
            if (controller.signal.aborted) return
            if (poll.status === 'pending') continue
            if (poll.status === 'error') {
              setActionFailure(poll.message ?? 'OAuth 失败')
              setAuthLink(null)
              break
            }
            setAuthLink(null)
            await readState(true)
            break
          }
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
          setAuthLink(null)
        } finally {
          if (oauthInFlight.current === controller) {
            oauthInFlight.current = null
            setOauthBusy(false)
          }
        }
      })()
    }

    /** Replace an expired token with the stored refresh token. */
    function refreshOAuth(): void {
      const server = state?.servers.find(item => item.name === selectedName)
      if (server === undefined || refreshBusy) return
      const controller = new AbortController()
      oauthInFlight.current?.abort()
      oauthInFlight.current = controller
      setRefreshBusy(true)
      setActionFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const next = await runtime.oauthRefresh(server.name, controller.signal)
          if (controller.signal.aborted) return
          hasData.current = true
          setState(next)
          setFailure(null)
          setStaleFailure(null)
          setAuthLink(null)
          setUpdatedAt(next.updatedAt || new Date().toISOString())
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (oauthInFlight.current === controller) {
            oauthInFlight.current = null
            setRefreshBusy(false)
          }
        }
      })()
    }

    function runImport(): void {
      if (saving) return
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setSaving(true)
      setFormFailure(null)
      setActionWarning(null)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.importText(importText, controller.signal)
          if (controller.signal.aborted) return
          setActionWarning(result.warning?.message ?? null)
          setImportText('')
          setView({ kind: 'list' })
          await readState(true)
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setFormFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setSaving(false)
          }
        }
      })()
    }

    function runExport(): void {
      const controller = new AbortController()
      actionInFlight.current?.abort()
      actionInFlight.current = controller
      setActionBusy(true)
      setActionFailure(null)
      void (async (): Promise<void> => {
        try {
          const result = await runtime.exportText(controller.signal)
          if (controller.signal.aborted) return
          setView({ kind: 'export', text: result.text })
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return
          setActionFailure(errorText(error))
        } finally {
          if (actionInFlight.current === controller) {
            actionInFlight.current = null
            setActionBusy(false)
          }
        }
      })()
    }

    async function copyText(text: string): Promise<void> {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
        }
      } catch {
        // Clipboard can be denied; silent — the text is still on screen.
      }
    }

    function downloadText(text: string): void {
      if (typeof document === 'undefined') return
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'mcpServers.json'
      anchor.click()
      URL.revokeObjectURL(url)
    }

    if (state === null) {
      return React.createElement(
        'div',
        { className: 'mcp-page' },
        React.createElement('style', null, MCP_MANAGER_CSS),
        React.createElement(
          'div',
          { className: 'mcp-shell' },
          React.createElement(
            'div',
            { className: 'mcp-header' },
            React.createElement(
              'div',
              { className: 'mcp-head' },
              React.createElement('h1', { className: 'mcp-title' }, COPY.title),
              React.createElement('p', { className: 'mcp-desc' }, COPY.description),
            ),
          ),
          failure === null
            ? React.createElement('div', { className: 'mcp-loading', role: 'status' }, COPY.loading)
            : React.createElement(
              'div',
              { className: 'mcp-status mcp-status--error', role: 'alert' },
              React.createElement('div', { className: 'mcp-statusTitle' }, failure),
              React.createElement(
                'div',
                { className: 'mcp-statusActions' },
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'mcp-btn',
                    onClick: () => { void readState(false) },
                  },
                  COPY.retry,
                ),
              ),
            ),
        ),
      )
    }

    if (view.kind === 'form') {
      return React.createElement(FormPage, {
        draft,
        onChange: changeDraft,
        editing: view.editing !== null,
        saving,
        failure: formFailure,
        onCancel: leaveForm,
        onSave: saveForm,
      })
    }

    if (view.kind === 'diagnose') {
      return React.createElement(DiagnosePage, {
        server: view.server,
        text: diagText,
        loading: diagLoading,
        failure: diagFailure,
        onBack: () => { setView({ kind: 'list' }) },
        onRerun: () => { runDiagnose(view.server) },
        onCopy: () => { void copyText(diagText) },
      })
    }

    if (view.kind === 'import') {
      return React.createElement(ImportPage, {
        text: importText,
        onChange: setImportText,
        busy: saving,
        failure: formFailure,
        onCancel: () => {
          setView({ kind: 'list' })
          setFormFailure(null)
        },
        onImport: runImport,
      })
    }

    if (view.kind === 'export') {
      return React.createElement(ExportPage, {
        text: view.text,
        onBack: () => { setView({ kind: 'list' }) },
        onCopy: () => { void copyText(view.text) },
        onDownload: () => { downloadText(view.text) },
      })
    }

    const selected = state.servers.find(server => server.name === selectedName) ?? null

    return React.createElement(ListPage, {
      state,
      selectedName,
      search,
      filter,
      refreshing,
      updatedAt,
      staleFailure,
      actionFailure,
      actionWarning,
      actionBusy,
      oauthBusy,
      refreshBusy,
      authUrl: authLink !== null && authLink.name === selectedName ? authLink.url : null,
      permBusy,
      adoptNotice,
      defaultBusy,
      onSetDefault: setDefault,
      onSearch: setSearch,
      onFilter: setFilter,
      onRefresh: () => {
        setAdoptNotice(null)
        // A manual refresh re-probes: it must not answer "still down" from the
        // 45s probe cache, which is what made the old button look inert.
        void readState(false, true)
      },
      onSelect: setSelectedName,
      onToggle: toggle,
      onAdopt: adopt,
      onReconnect: reconnect,
      onToolPermission: setToolPermission,
      onAllToolPermission: setAllToolPermissions,
      onAdd: () => { openForm(null) },
      onImport: () => {
        setImportText('')
        setFormFailure(null)
        setView({ kind: 'import' })
      },
      onExport: runExport,
      onEdit: () => {
        if (selected !== null) openForm(selected)
      },
      onDiagnose: () => {
        if (selected !== null) runDiagnose(selected)
      },
      onDelete: removeSelected,
      onLogin: startLogin,
      onRefreshToken: refreshOAuth,
      onBack: () => { setSelectedName(null) },
    })
  }

  return McpManagerTab
}
