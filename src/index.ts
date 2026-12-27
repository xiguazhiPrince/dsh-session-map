/**
 * Host half of the `dsh-session-map` bundle.
 *
 * The Session map is browser-first; the host behavior this bundle owns serves
 * the Conversation → Instructions tab, its two Settings pages, and the one
 * header-only seed read the map needs to orient fork families:
 *
 * - Settings → Clone from Git: the clone routes and the Workspace registration
 *   they call, installed where the profile composes `webServer`, `subprocess`
 *   and `workspaceRegistry`.
 * - Settings → Skills: one read route over the skill and Workspace registries,
 *   installed wherever a web server exists. Both registries stay optional and
 *   are read per request, so a thin composition narrows the answer instead of
 *   half-loading this plugin.
 * - Conversation → Instructions: one read/write route family over the AGENTS.md
 *   instruction chain, installed wherever a web server exists. The Session
 *   query and working-directory services stay optional and are read per
 *   request, so a composition without them reports that plainly instead of
 *   failing at apply time.
 * - Settings → Usage statistics: one read-only route that folds every Session
 *   log under `$DSH_HOME/sessions` into daily usage, scanning in the
 *   background and caching each log's fold so later reads are incremental.
 * - Standard-mode subagent_fork: the Host watcher keeps the in-memory
 *   `preset-standard` declaration's `tool-subagent-fork` model-selectable, so
 *   the built-in default Subagent model applies to forked children too.
 * - Conversation → Session map: one read-only route over the Session headers,
 *   answering each listed Session's creation time so the canvas can tell a fork
 *   source from its children, plus the fork ledger routes the browser half
 *   reports observed `sessions.fork` calls to. The map itself keeps working
 *   without either.
 *
 * @module dsh-session-map/host
 */
import type { Context } from '@deepseek-ai/cordis'
import { installAgentInstructionsHost } from './agent-instructions/host'
import { installForkDefaultModelHost } from './fork-default-model/route'
import { ForkModelStore, forkDefaultModelPath } from './fork-default-model/settings'
import { installForkDefaultModel } from './fork-default-model/index'
import { installGitWorkspaceHost } from './git-workspace/host'
import { installMcpToolGate } from './mcp-manager/gate'
import { resolveProfileDir } from './mcp-manager/host'
import { installMcpManagerHost } from './mcp-manager/host'
import { installSessionVisibility } from './mcp-manager/session-visibility'
import { installSessionForkHost } from './session-map/host-forks'
import { installSessionLineageHost } from './session-map/host-lineage'
import { installSkillCatalogHost } from './skill-catalog/host'
import { installUsageStatsHost } from './usage-stats/host'

/** Host plugin body: expose the settings and instruction routes. */
export function apply(ctx: Context): void {
  const profileDir = resolveProfileDir()

  // The independent fork model mirrors one profile-local JSON file. The same
  // mirror feeds the Loader interception and the Settings → Subagent fork page.
  const forkModelStore = new ForkModelStore(forkDefaultModelPath(profileDir))
  forkModelStore.loadSync()
  if (forkModelStore.lastError() !== null) {
    ctx.logger('fork-default-model').warn('could not read fork-default-model.json', forkModelStore.lastError())
  }
  ctx.effect(
    () => forkModelStore.watch((error) => { ctx.logger('fork-default-model').warn('fork-default-model.json watcher failed', error) }),
    'fork-default-model: settings file watcher',
  )

  // Watches the Loader's standard-mode declaration; it only changes the
  // in-memory fork tool flag and restores it when this plugin is disposed.
  installForkDefaultModel(ctx, forkModelStore)

  // The Session-scoped hidden set is read synchronously by the gate, so load it
  // (and watch the file) before the gate installs. Without a watcher the mirror
  // still follows every edit made in the UI.
  installSessionVisibility(ctx, profileDir)

  // The MCP tool gate is independent of the web server: it exists wherever
  // agents run, so a headless composition still enforces the policy the
  // browser would have written.
  installMcpToolGate(ctx, profileDir)

  ctx.inject(['webServer', 'subprocess', 'workspaceRegistry'], (scope) => {
    installGitWorkspaceHost(scope)
  })

  // The Skills, Instructions, Session-map seed, and MCP manager routes need only
  // the web server: the registries and Session/loader services they read are
  // optional capabilities resolved on each request, so this registration stays
  // valid in a composition that mounts none.
  ctx.inject(['webServer'], (scope) => {
    installForkDefaultModelHost(scope, forkModelStore)
    installSkillCatalogHost(scope)
    installAgentInstructionsHost(scope)
    installSessionLineageHost(scope)
    installSessionForkHost(scope)
    installUsageStatsHost(scope)
    installMcpManagerHost(scope)
  })
}
