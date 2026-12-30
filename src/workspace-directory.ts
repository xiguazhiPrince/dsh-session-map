/**
 * DSH 0.4+ Workspace directory lookup shared by this plugin's Host features.
 *
 * A Workspace no longer stores its own `path`: it names one owned default
 * environment through `defaultEnvironmentId`, and the registry's
 * `environments` store resolves that environment's main directory. The
 * structural shapes here stay intentionally narrow so a thin composition
 * without the environment store reports "no directory" instead of failing.
 *
 * @module dsh-session-map/workspace-directory
 */

/** The registry-owned environment lookup that resolves a Workspace directory. */
export interface WorkspaceEnvironments {
  /**
   * Read one environment's main directory.
   * @param id - environment id named by a Workspace's `defaultEnvironmentId`.
   * @returns the absolute main directory.
   */
  mainDirectory(id: string): string
}

/** The registry scope that may carry the environments lookup. */
export interface WorkspaceDirectoryOwner {
  readonly environments?: WorkspaceEnvironments | undefined
}

/** One durable Workspace entity, as far as its directory goes. */
export interface WorkspaceEnvironmentRecord {
  readonly defaultEnvironmentId?: unknown
}

/**
 * Resolve one Workspace's main directory through its default environment.
 * @param registry - the Workspace registry that owns the environment store.
 * @param workspace - the Workspace entity read from `get` or `list`.
 * @returns the absolute directory, or `undefined` when the record or store is unusable.
 */
export function workspaceMainDirectory(
  registry: WorkspaceDirectoryOwner | undefined,
  workspace: WorkspaceEnvironmentRecord | undefined,
): string | undefined {
  const environments = registry?.environments
  if (environments === undefined || typeof environments.mainDirectory !== 'function') return undefined
  const environmentId = workspace?.defaultEnvironmentId
  if (typeof environmentId !== 'string' || environmentId === '') return undefined
  try {
    const directory = environments.mainDirectory(environmentId)
    return typeof directory === 'string' && directory !== '' ? directory : undefined
  } catch {
    return undefined
  }
}
