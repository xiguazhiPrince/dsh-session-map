/**
 * Host half of the `dsh-session-map` bundle.
 *
 * This module owns the route family `/plugin-git-workspace`: one prefix handler
 * applies the trust gate once, then hands the request to the clone
 * routes or to the Git tool window routes.
 *
 * Both registries stay optional and are read per request, so a thin composition
 * narrows the answer instead of half-loading this plugin.
 *
 * @module dsh-session-map/host
 */
import type { Context } from '@deepseek-ai/cordis'
import {
  createCloneHandler,
  type WorkspaceRegistryService,
  type WorkingDirectoryService,
} from './host-clone'
import { createGitWindowHandler } from './host-git'
import {
  isTrustedRequest,
  sendJson,
  type RouteRequest,
  type RouteResponse,
  type RoutePeer,
  type WebServerService,
} from './host-http'
import type { SubprocessService } from './host-process'
import { GIT_WORKSPACE_ROUTE } from './route'

export { isTrustedRequest } from './host-http'
export { GIT_WORKSPACE_ROUTE } from './route'

/** Structural view of the context's untyped service lookup. */
interface ServiceLocator {
  get(name: string): unknown
}

/**
 * Read one optional service from the global store.
 * @param ctx - the plugin's context.
 * @param name - the service name.
 * @returns the service as the caller's local interface, or `undefined`.
 */
function lookup<T>(ctx: Context, name: string): T | undefined {
  const locator = ctx as unknown as ServiceLocator
  return locator.get(name) as T | undefined
}

/**
 * Build the Session working-directory reader the Git window uses when it is
 * scoped to one Session.
 *
 * The Session projection wins over the header cwd; a Session executing on a
 * remote host yields nothing because this machine's `git` cannot read that
 * directory. Missing services or an unknown Session answer `undefined`, so the
 * Git window falls back to the Workspace directory.
 * @param ctx - plugin context carrying an optional `sessionQuery` service.
 * @returns the reader, or one that always answers `undefined`.
 */
function createSessionDirectoryResolver(ctx: Context): (sessionId: string) => Promise<string | undefined> {
  return async (sessionId) => {
    const query = lookup<{ observeSession?: (id: string) => Promise<unknown> }>(ctx, 'sessionQuery')
    if (query === undefined || typeof query.observeSession !== 'function') return undefined
    let observation: unknown
    try {
      observation = await query.observeSession(sessionId)
    } catch {
      return undefined
    }
    try {
      if (typeof observation !== 'object' || observation === null) return undefined
      const record = observation as Record<string, unknown>
      const projections = typeof record['projections'] === 'object' && record['projections'] !== null
        ? record['projections'] as Record<string, unknown>
        : undefined
      const values = projections !== undefined && typeof projections['values'] === 'object' && projections['values'] !== null
        ? projections['values'] as Record<string, unknown>
        : undefined
      // A remote execution host's directory cannot be read by this machine's git.
      if (values !== undefined && values['workingDirectoryHost'] !== undefined && values['workingDirectoryHost'] !== null) {
        return undefined
      }
      const projected = values === undefined ? undefined : values['workingDirectory']
      if (typeof projected === 'string' && projected !== '') return projected
      const header = typeof record['header'] === 'object' && record['header'] !== null
        ? record['header'] as Record<string, unknown>
        : undefined
      const cwd = header === undefined ? undefined : header['cwd']
      return typeof cwd === 'string' && cwd !== '' ? cwd : undefined
    } finally {
      const dispose = (observation as { [Symbol.dispose]?: unknown })[Symbol.dispose]
      if (typeof dispose === 'function') {
        try {
          (dispose as () => void).call(observation)
        } catch {
          // Cleanup is best effort; the directory was already copied out.
        }
      }
    }
  }
}

/**
 * Install the plugin's Host routes.
 *
 * Call this from a context that provides `webServer`, `subprocess` and
 * `workspaceRegistry`; every registration is owned by an effect.
 * @param ctx - plugin context carrying the three host services.
 */
export function installGitWorkspaceHost(ctx: Context): void {
  const webServer = lookup<WebServerService>(ctx, 'webServer')
  const subprocess = lookup<SubprocessService>(ctx, 'subprocess')
  const workspaces = lookup<WorkspaceRegistryService>(ctx, 'workspaceRegistry')
  if (webServer === undefined || subprocess === undefined || workspaces === undefined) return
  const workingDirectory = lookup<WorkingDirectoryService>(ctx, 'workingDirectory')

  const clone = createCloneHandler({
    subprocess,
    workspaces,
    workingDirectory,
  })
  const gitWindow = createGitWindowHandler({
    subprocess,
    workspaces,
    sessionDirectory: createSessionDirectoryResolver(ctx),
  })

  const handler = async (request: RouteRequest, response: RouteResponse, peer?: RoutePeer): Promise<void> => {
    try {
      // The handler runs after DSH's authenticated route gate; a request from
      // an admitted peer may use any authority the deployment trusts.
      if (!isTrustedRequest(request, peer)) {
        sendJson(response, 403, { ok: false, error: { code: 'forbidden', message: 'untrusted host' } })
        return
      }
      const url = new URL(request.url ?? '/', 'http://localhost')
      const method = (request.method ?? 'GET').toUpperCase()
      if (await clone(request, response, url, method)) return
      if (await gitWindow(request, response, url, method)) return
      sendJson(response, 404, {
        ok: false,
        error: { code: 'not-found', message: `unknown endpoint: ${method} ${url.pathname}` },
      })
    } catch (error) {
      sendJson(response, 500, {
        ok: false,
        error: {
          code: 'internal',
          message: error instanceof Error ? error.message : String(error),
        },
      })
    }
  }

  ctx.effect(
    () => webServer.register({ kind: 'prefix', path: GIT_WORKSPACE_ROUTE, handler }),
    'git-workspace: routes',
  )
}
